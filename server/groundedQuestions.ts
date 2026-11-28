import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { INTERESTS } from '../src/shared/types.ts';
import type {
  CityLocation,
  InterestId,
  QuestionMode,
  QuestionTier,
  QuizOption,
  QuizQuestion,
  SearchSource,
} from '../src/shared/types.ts';

// Profile interests plus the "Şehir Efsaneleri" theme Gemini writes one question for.
const VALID_INTERESTS = new Set<InterestId>([...INTERESTS.map((i) => i.id), 'citylore']);
const VALID_VIBES = new Set<QuizOption['vibeDimension']>([
  'analytical',
  'creative',
  'adventurous',
  'cozy',
]);

let cachedClient: GoogleGenAI | null = null;
export function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface GroundedQuestionsResult {
  questions: QuizQuestion[];
  error: string | null;
  quotaExceeded?: boolean;
}

interface CacheBucket {
  questions: QuizQuestion[];
  fetchedAt: number;
  error: string | null;
}

const groundedCache = new Map<string, CacheBucket>();
const inflightByCity = new Map<string, Promise<GroundedQuestionsResult>>();

const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes
const QUOTA_COOLDOWN_MS = 1000 * 60 * 10; // 10 minutes cooldown after 429
// Google Search grounding has its own (often smaller) quota. When it runs out we
// keep generating with plain Gemini instead of falling straight to the local bank.
let groundingCooldownUntil = 0;
// Set only when plain (non-search) generation is also out of quota.
let quotaCooldownUntil = 0;

function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const raw = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  return (
    status === 429 ||
    raw.includes('"code":429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.toLowerCase().includes('quota')
  );
}

function isTransientError(err: unknown): boolean {
  if (!err || isQuotaExceededError(err)) return false;
  const raw = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  return (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT') ||
    raw.includes('fetch failed')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildCacheKey(cityKey: string, interests: InterestId[]): string {
  const sorted = [...new Set(interests)].sort().slice(0, 4).join(',');
  return `${cityKey}::${sorted}`;
}

function getInterestLabelTr(id: InterestId): string {
  return INTERESTS.find((i) => i.id === id)?.label ?? 'Genel Kültür';
}

function extractJsonArray(rawText: string): unknown[] {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const startIdx = cleaned.indexOf('[');
  const endIdx = cleaned.lastIndexOf(']');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return [];
  }

  try {
    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sanitizeGroundedQuestion(
  raw: unknown,
  fallbackInterest: InterestId,
  sources: SearchSource[],
  index: number
): QuizQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const prompt = typeof obj.prompt === 'string' ? obj.prompt.trim() : '';
  if (prompt.length < 15 || prompt.length > 260) return null;

  const interestRaw = typeof obj.interest === 'string' ? (obj.interest as InterestId) : fallbackInterest;
  const interest: InterestId = VALID_INTERESTS.has(interestRaw) ? interestRaw : fallbackInterest;

  const modeRaw = obj.mode;
  const mode: QuestionMode =
    modeRaw === 'trivia' || modeRaw === 'taste' || modeRaw === 'scenario'
      ? modeRaw
      : 'trivia';

  const tierRaw = obj.tier;
  const tier: QuestionTier = tierRaw === 'quick' || tierRaw === 'deep' ? tierRaw : 'deep';

  const rawOptions = Array.isArray(obj.options) ? obj.options : [];
  if (rawOptions.length < 4) return null;

  const optionIds = ['a', 'b', 'c', 'd'];
  const options: QuizOption[] = [];
  for (let i = 0; i < 4; i++) {
    const o = rawOptions[i];
    if (!o || typeof o !== 'object') return null;
    const oObj = o as Record<string, unknown>;
    const text = typeof oObj.text === 'string' ? oObj.text.trim() : '';
    if (!text) return null;
    const trait =
      typeof oObj.trait === 'string' && oObj.trait.trim().length > 2
        ? oObj.trait.trim().slice(0, 48)
        : 'Meraklı ve araştırmacı';
    const vibeRaw = typeof oObj.vibeDimension === 'string' ? oObj.vibeDimension : 'analytical';
    const vibeDimension: QuizOption['vibeDimension'] = VALID_VIBES.has(
      vibeRaw as QuizOption['vibeDimension']
    )
      ? (vibeRaw as QuizOption['vibeDimension'])
      : 'analytical';

    options.push({
      id: optionIds[i],
      text: text.slice(0, 120),
      trait,
      vibeDimension,
    });
  }

  let correctOptionId: string | undefined;
  if (mode === 'trivia') {
    const rawCorrect = typeof obj.correctOptionId === 'string' ? obj.correctOptionId.toLowerCase() : 'a';
    correctOptionId = optionIds.includes(rawCorrect) ? rawCorrect : 'a';
  }

  const revealNote =
    typeof obj.revealNote === 'string' && obj.revealNote.trim().length > 5
      ? obj.revealNote.trim().slice(0, 220)
      : sources.length > 0
        ? 'Google Arama verileriyle doğrulanan güncel bir bilgi.'
        : 'Gemini tarafından bu maç için hazırlanan bir bilgi.';

  const id = `gs-${Date.now().toString(36).slice(-5)}-${index}-${Math.random()
    .toString(36)
    .slice(2, 5)}`;

  return {
    id,
    interest,
    mode,
    tier,
    prompt,
    options,
    correctOptionId,
    revealNote,
    sources: sources.length > 0 ? sources.slice(0, 2) : undefined,
  };
}

export async function generateSearchGroundedQuestions(
  city: CityLocation,
  interests: InterestId[]
): Promise<GroundedQuestionsResult> {
  const key = buildCacheKey(city.normalizedKey, interests);
  const cached = groundedCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.questions.length > 0) {
    return { questions: cached.questions, error: null };
  }

  // Also reuse fresh questions cached for the same city to conserve API quota
  for (const [bucketKey, bucket] of groundedCache.entries()) {
    if (
      bucketKey.startsWith(`${city.normalizedKey}::`) &&
      Date.now() - bucket.fetchedAt < CACHE_TTL_MS &&
      bucket.questions.length > 0
    ) {
      return { questions: bucket.questions, error: null };
    }
  }

  if (Date.now() < quotaCooldownUntil) {
    return {
      questions: [],
      error: 'Gemini API kotası geçici olarak doldu; güncel soru havuzu kullanılıyor.',
      quotaExceeded: true,
    };
  }

  const existingCityRequest = inflightByCity.get(city.normalizedKey);
  if (existingCityRequest) {
    return existingCityRequest;
  }

  const promise = (async (): Promise<GroundedQuestionsResult> => {
    const ai = getGenAIClient();
    if (!ai) {
      return {
        questions: [],
        error: 'GEMINI_API_KEY yapılandırılmadığı için canlı Google Arama soruları alınamadı.',
      };
    }

    const interestList = interests.slice(0, 4);
    const interestLabels = interestList.map((id) => `${id} (${getInterestLabelTr(id)})`).join(', ');

    const buildPrompt = (useSearch: boolean) => `Sen "QLove" adlı iki kişilik şehir tabanlı tanışma ve sohbet oyunu için soru yazarısın.
Şehir: ${city.name}
Oyuncu ilgi alanları: ${interestLabels}

${
  useSearch
    ? "Google Arama'yı (googleSearch) kullanarak güncel, gerçek"
    : 'Kesin olarak bildiğin, zamanla değişmeyen gerçek bilgilere dayanan'
} ama ASLA sıkıcı ders kitabı veya resmi mülakat havasında olmayan, tamamen hayatın içinden, samimi ve gülümseten 4 adet Türkçe soru üret.
Kurallar:
1. En az 1 soru ${city.name} şehrinin ${
  useSearch ? 'güncel yaşamı, popüler mekanları, sokak kültürü, konser/festival gündemi' : 'köklü mekanları, sokak kültürü, yerel lezzetleri, tarihi'
} veya şehirle ilgili eğlenceli bir gerçek üzerine olsun.
2. Diğer sorular seçilen ilgi alanlarından (${interestLabels}) iki insanın birbirinin huyunu, günlük alışkanlıklarını, mizahını ve zevklerini sıcak şekilde keşfedeceği sorular olsun (örneğin kafede, trafikte, hafta sonu planında, arkadaş ortamında veya güncel popüler kültürde yaşanan gerçekçi anlar).
3. "trait" alanları soğuk klinik etiketler olmasın ("Analitik gözlemci" YERİNE "Küçük detayları anında yakalayan", "Gece acıkınca mutfağı karıştıran", "Sohbette buzları hızlıca eriten" gibi samimi ifadeler kullan).
3b. Tam olarak 1 soru "Şehir Efsaneleri" olsun: "interest": "citylore", "mode": "trivia", "tier": "deep"; ${city.name} hakkında halk arasında anlatılan gerçek bir efsane, rivayet veya şehrin simgesi üzerine olsun. Uydurma efsane YAZMA; emin değilsen şehrin çok bilinen bir simgesini sor.
4. Tam olarak 1 soru "tier": "quick" (kısa, net 10 saniyelik soru), 3 soru "tier": "deep" (20 saniyelik soru) olsun.
5. "mode" değeri "trivia" (günlük hayattan şaşırtıcı bilgi, correctOptionId zorunlu "a"|"b"|"c"|"d") veya "taste" / "scenario" (samimi zevk/senaryo sorusu, correctOptionId olmadan) olabilir. En az 2 soru "trivia" olsun ve ${
  useSearch
    ? 'Google Arama ile doğrulanmış güncel gerçeklere dayansın.'
    : 'emin olmadığın, tarihi geçebilecek veya tartışmalı bilgiler İÇERMESİN (yanlış bilgi vermektense sorudan vazgeç).'
}
6. Çıktıyı SADECE geçerli bir JSON dizisi olarak ver. Her eleman şu yapıda olsun:
[
  {
    "interest": "${interestList[0]}",
    "mode": "trivia",
    "tier": "quick",
    "prompt": "Soru metni?",
    "options": [
      { "text": "Şık 1", "trait": "Küçük detayları hemen yakalayan", "vibeDimension": "analytical" },
      { "text": "Şık 2", "trait": "Ortama hemen neşe katan", "vibeDimension": "creative" },
      { "text": "Şık 3", "trait": "Anı yaşayan spontane ruh", "vibeDimension": "adventurous" },
      { "text": "Şık 4", "trait": "Keyfini ve huzuru bilen", "vibeDimension": "cozy" }
    ],
    "correctOptionId": "a",
    "revealNote": "Kısa, samimi ve gülümseten açıklama."
  }
]`;

    // 'quota' => this mode is out of quota; otherwise a final result.
    const generate = async (useSearch: boolean): Promise<GroundedQuestionsResult | 'quota'> => {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: buildPrompt(useSearch),
          config: {
            ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources: SearchSource[] = [];
        for (const ch of chunks) {
          if (ch.web?.uri) {
            sources.push({
              uri: ch.web.uri,
              title: ch.web.title || 'Google Arama Kaynağı',
            });
          }
        }

        const rawItems = extractJsonArray(response.text ?? '');
        const parsed: QuizQuestion[] = [];
        for (let i = 0; i < rawItems.length; i++) {
          const sanitized = sanitizeGroundedQuestion(
            rawItems[i],
            interestList[i % interestList.length] ?? 'cinema',
            sources,
            i
          );
          if (sanitized) parsed.push(sanitized);
        }

        if (parsed.length > 0) {
          groundedCache.set(key, {
            questions: parsed,
            fetchedAt: Date.now(),
            error: null,
          });
        }

        return { questions: parsed, error: null };
      } catch (err) {
        if (isQuotaExceededError(err)) {
          return 'quota';
        }

        if (attempt < maxAttempts && isTransientError(err)) {
          await sleep(750 * attempt);
          continue;
        }

        const msg = err instanceof Error ? err.message : 'Gemini soru üretimi başarısız oldu.';
        console.warn(`Gemini soru üretimi uyarısı (arama=${useSearch}):`, msg);
        return { questions: [], error: msg };
      }
    }

    return { questions: [], error: 'Gemini soru üretimi tamamlanamadı.' };
    };

    if (Date.now() >= groundingCooldownUntil) {
      const grounded = await generate(true);
      if (grounded !== 'quota') return grounded;
      groundingCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
      console.warn(
        'Gemini Google Arama kotası doldu; 10 dakika boyunca sorular aramasız Gemini ile üretilecek.'
      );
    }

    const plain = await generate(false);
    if (plain !== 'quota') return plain;

    quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
    console.warn('Gemini API kotası doldu; 10 dakika boyunca yerel soru havuzu kullanılacak.');
    return {
      questions: [],
      error: 'Gemini API kotası geçici olarak doldu; yerel soru havuzu kullanılıyor.',
      quotaExceeded: true,
    };
  })().finally(() => {
    inflightByCity.delete(city.normalizedKey);
  });

  inflightByCity.set(city.normalizedKey, promise);
  return promise;
}

export function consumeCachedGroundedQuestions(
  city: CityLocation,
  interests: InterestId[],
  excludeIds: Set<string>,
  maxCount = 4
): QuizQuestion[] {
  const results: QuizQuestion[] = [];
  const exactKey = buildCacheKey(city.normalizedKey, interests);
  const exactBucket = groundedCache.get(exactKey);

  const candidates: QuizQuestion[] = [];
  if (exactBucket) {
    candidates.push(...exactBucket.questions);
  }
  // Also include any city-matched cached questions for variety
  for (const [k, bucket] of groundedCache.entries()) {
    if (k.startsWith(`${city.normalizedKey}::`) && k !== exactKey) {
      candidates.push(...bucket.questions);
    }
  }

  for (const q of candidates) {
    if (excludeIds.has(q.id)) continue;
    results.push(q);
    if (results.length >= maxCount) break;
  }
  return results;
}
