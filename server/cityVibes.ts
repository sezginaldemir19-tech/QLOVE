// Per-city "vibe" for the lobby hero card: a cinematic photo + a short city-specific line.
//  - Photo: Wikipedia page summary image (free, no API key), resized via Wikimedia thumbs.
//  - Line:  hand-written for well-known cities; Gemini writes one for the rest (cached);
//           a warm generic line if Gemini is unavailable.
import { ThinkingLevel } from '@google/genai';
import { normalizeCityKey } from '../src/shared/questionBank.ts';
import { getGenAIClient } from './groundedQuestions.ts';

const USER_AGENT = 'QLove/0.1 (city quiz game; self-hosted)';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 1 day
// Wikimedia only serves standard thumbnail widths (e.g. 960, 1280, 1920); others return 400.
const TARGET_WIDTH = 1280;

export interface CityImage {
  url: string;
  kind: 'landmark' | 'night' | 'street';
  creditUrl: string; // page to credit (photographer/licence live there)
  credit: string; // e.g. "Ahmet Y. · CC BY-SA 4.0" or "Wikipedia"
  title: string; // what the photo shows, from its file name (e.g. "Nostalgic tram Antalya")
  line?: string; // short line written for *this* photo, shown under the city name
}

export interface CityVibe {
  city: string;
  tagline: string;
  // First image (kept for older clients)
  imageUrl: string | null;
  imageCreditUrl: string | null;
  // Several looks at the city, alternated: landmark, night, street, night, street…
  images: CityImage[];
}

// ---- More photos from Wikimedia Commons: the city at night and from its streets ----
const NIGHT_WORDS = /\b(night|gece|nacht|nuit|noche|notte|nakti|evening|akşam|aksam|dusk|alacakaranlık)\b/i;
// Photos that don't show "the city" in a recognisable way: plane windows, satellite shots,
// maps, logos, museum objects, old engravings, hotels/clubs, stadium crowds…
const BAD_PHOTO = new RegExp(
  [
    'flying', 'airplane', 'aeroplane', 'aircraft', 'plane', 'wing', 'from the air', 'iss0', 'view of earth', 'satellite',
    'festival', 'concert', 'konser', 'portrait', 'portre', 'logo', 'map', 'harita', 'location', 'relief', 'districts',
    'flag', 'bayrak', 'painting', 'tablo', 'engraving', 'gravür', 'poster', 'diagram', 'coin', 'sikke',
    'stadium', 'stadyum', 'stadı', 'match', 'maç', 'tribün', 'interior', 'museum', 'müze', 'statue', 'heykel',
    'hotel', 'hilton', 'club', 'kulüb', 'sign', 'tabela', 'plate', 'century', 'yüzyıl', 'yy', 'ottoman era',
    'funeral', 'cenaze', 'protest', 'miting', 'accident', 'kaza', 'serveti', 'standart',
    // old/archival pictures (sepia photos, postcards, prints)
    'stereo', 'lithograph', 'litograf', 'antique', 'vintage', 'postcard', 'kartpostal', 'drawing', 'çizim',
    'sketch', 'cph', 'glass negative', 'daguerreotype', 'woodcut', 'etching', 'illustration',
    // a year before 1970 in the file name ("New York 1896", "Bursa 1920")
    '\\b1[5-8]\\d\\d\\b', '\\b19[0-6]\\d\\b',
  ].join('|'),
  'i'
);

function asciiName(name: string): string {
  return name
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

// Wikimedia asks API clients to send requests one at a time; parallel bursts get HTTP 429.
let commonsChain: Promise<unknown> = Promise.resolve();
function throttledCommons<T>(fn: () => Promise<T>): Promise<T> {
  const run = commonsChain.then(async () => {
    const result = await fn();
    await new Promise((r) => setTimeout(r, 400));
    return result;
  });
  commonsChain = run.catch(() => undefined);
  return run;
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

type CommonsFile = {
  title: string;
  width: number;
  height: number;
  thumb: string;
  page: string;
  artist: string;
  license: string;
  takenYear: number | null; // from the photo's "date taken", when known
};

// One Commons API call (serialised + one retry on 429), returning files with size/thumb/credit.
async function commonsQuery(params: Record<string, string>): Promise<CommonsFile[]> {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  const all: Record<string, string> = {
    action: 'query',
    format: 'json',
    prop: 'imageinfo',
    iiprop: 'url|size|extmetadata',
    iiurlwidth: String(TARGET_WIDTH),
    iiextmetadatafilter: 'LicenseShortName|Artist|DateTimeOriginal',
    ...params,
  };
  for (const [k, v] of Object.entries(all)) url.searchParams.set(k, v);
  const res = await throttledCommons(async () => {
    const first = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (first.status !== 429) return first;
    // Rate limited: back off once, then try again.
    await new Promise((r) => setTimeout(r, 3000));
    return fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
  });
  if (!res.ok) throw new Error(`Commons ${res.status}`);
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title: string;
          index?: number;
          imageinfo?: {
            width?: number;
            height?: number;
            thumburl?: string;
            descriptionurl?: string;
            extmetadata?: Record<string, { value?: string }>;
          }[];
        }
      >;
    };
  };
  return Object.values(json.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0)) // keep search ranking
    .flatMap((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii?.thumburl || !ii.width || !ii.height) return [];
      return [
        {
          title: p.title.replace(/^File:/, ''),
          width: ii.width,
          height: ii.height,
          thumb: ii.thumburl.split('?')[0],
          page: ii.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
          artist: stripHtml(ii.extmetadata?.Artist?.value ?? '').slice(0, 40),
          license: stripHtml(ii.extmetadata?.LicenseShortName?.value ?? ''),
          takenYear: firstYear(stripHtml(ii.extmetadata?.DateTimeOriginal?.value ?? '')),
        },
      ];
    });
}

function firstYear(s: string): number | null {
  const m = /\b(1[5-9]\d\d|20\d\d)\b/.exec(s);
  return m ? Number(m[1]) : null;
}

function commonsSearch(query: string): Promise<CommonsFile[]> {
  return commonsQuery({
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '25',
    gsrsearch: `${query} filetype:bitmap`,
  });
}

// Photos shown at the top of the city's Wikipedia article (the infobox montage): editor-picked,
// instantly recognisable landmarks — Galata Tower, Maiden's Tower, Sümela, Times Square…
async function articleLandmarkTitles(city: string): Promise<string[]> {
  const titles: string[] = [];
  for (const [lang, page] of [
    ['tr', city],
    ['en', asciiName(city)],
  ] as const) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(page)}`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as {
        items?: { title?: string; type?: string; caption?: { text?: string } }[];
      };
      // Only the first images: later ones are history sections (engravings, maps, coins…)
      for (const item of (json.items ?? []).slice(0, 10)) {
        const t = item.title ?? '';
        if (item.type !== 'image' || !/\.(jpe?g)$/i.test(t)) continue;
        const text = `${t} ${item.caption?.text ?? ''}`;
        if (BAD_PHOTO.test(text)) continue;
        const name = t.replace(/^(File|Dosya):/, '');
        if (!titles.includes(name)) titles.push(name);
      }
    } catch {
      // try the other language
    }
  }
  return titles.slice(0, 12);
}

function goodShape(f: CommonsFile): boolean {
  const ratio = f.width / f.height;
  // Landscape, big enough, not an ultra-wide panorama (crops badly)
  if (f.width < 1000 || ratio < 1.2 || ratio > 2.2) return false;
  // Modern photos only: archival sepia shots and prints don't show today's city
  return f.takenYear === null || f.takenYear >= 1975;
}

function toCityImage(f: CommonsFile, kind: CityImage['kind']): CityImage {
  const credit = [f.artist, f.license].filter(Boolean).join(' · ') || 'Wikimedia Commons';
  return { url: f.thumb, kind, creditUrl: f.page, credit, title: photoTitle(f.title) };
}

// "Antalya_nostalgic_tram_2019_(3).jpg" → "Antalya nostalgic tram"
function photoTitle(fileName: string): string {
  return decodeURIComponent(fileName)
    .replace(/^(File|Dosya):/i, '')
    .replace(/\.(jpe?g|png|tiff?)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\(\d+\)|\b\d+px\b|\b(img|dsc|imgp?)\s?\d+\b|\b\d{6,}\b|\bpanoramio\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

// Neutral lines that fit any photo of that kind (used when Gemini is unavailable).
function fallbackPhotoLine(city: string, kind: CityImage['kind'], index: number): string {
  const lines: Record<CityImage['kind'], string[]> = {
    landmark: [
      `${city} manzarası: tanıdık bir köşe, yepyeni bir tanışma.`,
      'Şehrin simgelerinden biri, hikâyenin ilk sahnesi.',
    ],
    night: [`${city} geceleri bambaşka bir şehre dönüşür.`, 'Işıklar yandığında sohbetler de uzar.'],
    street: [
      `${city} sokaklarında yeni bir ihtimal seni bekliyor.`,
      'Kalabalığın içinde aynı frekansta biri olabilir.',
    ],
  };
  const list = lines[kind];
  return list[index % list.length];
}

// One Gemini call per city: a short line for each photo that matches what the photo shows.
async function generatePhotoLines(city: string, images: CityImage[]): Promise<string[] | null> {
  const ai = getGenAIClient();
  if (!ai || images.length === 0) return null;
  const list = images
    .map((im, i) => `${i + 1}. [${im.kind === 'night' ? 'gece' : im.kind === 'street' ? 'sokak' : 'manzara'}] ${im.title}`)
    .join('\n');
  const prompt = `Bir tanışma/sohbet oyununda "${city}" şehrinin fotoğrafları, şehrin adının altında tek satırlık bir sözle gösteriliyor.
Aşağıda her fotoğrafın dosya adından çıkarılmış konusu var. Her fotoğraf için O FOTOĞRAFTA GÖRÜNENE uygun, sıcak ve sinematik, özgün bir Türkçe söz yaz.
Kurallar: En fazla 80 karakter. Fotoğrafta olmayan şeyden (ör. tramvay fotoğrafında denizden) bahsetme. Konu belirsizse şehrin genel havasına değin. Şarkı sözü veya ünlü alıntı kullanma. Cümleyi tırnak içine alma ve emoji koyma; ama özel isimlerden sonra kesme işaretini (Akdeniz'e, Kordon'da) doğru yaz.
Çıktı: SADECE bir JSON dizisi, sırayla ${images.length} metin. Örn: ["...", "..."]

${list}`;
  for (const model of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: model === 'gemini-4-hydrogen' ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {},
      });
      const raw = (response.text ?? '').replace(/```json\s*|```/g, '');
      const start = raw.indexOf('[');
      const end = raw.lastIndexOf(']');
      if (start === -1 || end <= start) continue;
      const parsed = JSON.parse(raw.slice(start, end + 1)) as unknown[];
      const lines = parsed.map((x) =>
        typeof x === 'string' ? x.trim().replace(/^["“”'«»]+|["“”'«»]+$/g, '').slice(0, 110) : ''
      );
      if (lines.length >= images.length && lines.every((l) => l.length >= 10)) return lines.slice(0, images.length);
    } catch (err) {
      console.warn(`Photo line generation failed (${model}):`, err instanceof Error ? err.message.slice(0, 120) : err);
    }
  }
  return null;
}

async function fetchExtraCityImages(
  city: string
): Promise<{ landmarks: CityImage[]; night: CityImage[]; street: CityImage[]; failed: boolean }> {
  const ascii = asciiName(city);
  const cityKey = normalizeCityKey(city);
  const seen = new Set<string>();
  const out = {
    landmarks: [] as CityImage[],
    night: [] as CityImage[],
    street: [] as CityImage[],
    failed: false,
  };
  let failures = 0;

  // 1) Recognisable landmarks from the Wikipedia article
  try {
    const titles = await articleLandmarkTitles(city);
    if (titles.length > 0) {
      const files = await commonsQuery({ titles: titles.map((t) => `File:${t}`).join('|') });
      const byTitle = new Map(files.map((f) => [f.title.replace(/ /g, '_'), f]));
      for (const t of titles) {
        const f = byTitle.get(t.replace(/ /g, '_')) ?? files.find((x) => x.title === t.replace(/_/g, ' '));
        if (!f || !goodShape(f) || seen.has(f.title)) continue;
        seen.add(f.title);
        out.landmarks.push(toCityImage(f, 'landmark'));
      }
    }
  } catch {
    failures++;
  }

  // 2) Lively streets and lit-up nights, from photos actually named after the city
  const queries: { kind: 'night' | 'street'; q: string }[] = [
    { kind: 'night', q: `intitle:"${ascii}" night OR gece OR evening OR akşam` },
    {
      kind: 'street',
      q: `intitle:"${ascii}" street OR avenue OR caddesi OR bazaar OR çarşı OR square OR meydan OR tram`,
    },
  ];
  for (const { kind, q } of queries) {
    try {
      for (const f of await commonsSearch(q)) {
        if (!goodShape(f) || seen.has(f.title)) continue;
        if (!normalizeCityKey(f.title).includes(cityKey) || BAD_PHOTO.test(f.title)) continue;
        if (kind === 'night' && !NIGHT_WORDS.test(f.title)) continue;
        seen.add(f.title);
        out[kind].push(toCityImage(f, kind));
      }
    } catch {
      failures++;
    }
  }

  // Any failed step (usually Wikimedia rate limiting) → result is incomplete; retry soon.
  out.failed = failures > 0;
  out.landmarks = out.landmarks.slice(0, 5);
  out.night = out.night.slice(0, 3);
  out.street = out.street.slice(0, 3);
  return out;
}

// summary photo, street, night, landmark, street, night, landmark… so every screen differs
function interleave(
  first: CityImage | null,
  landmarks: CityImage[],
  night: CityImage[],
  street: CityImage[]
): CityImage[] {
  const list: CityImage[] = [];
  const push = (img: CityImage | undefined) => {
    if (img && !list.some((x) => x.url.split('/').pop() === img.url.split('/').pop())) list.push(img);
  };
  push(first ?? landmarks[0]);
  for (let i = 0; i < Math.max(landmarks.length, night.length, street.length); i++) {
    push(street[i]);
    push(night[i]);
    push(landmarks[i]);
  }
  return list;
}

// Original one-liners (keys are normalizeCityKey output).
const CURATED_TAGLINES: Record<string, string> = {
  istanbul: 'İki kıta, bir Boğaz ve vapurda başlayan sayısız hikâye.',
  ankara: 'Gri sanılır; ama en sıcak sohbetler Kızılay’ın kalabalığında başlar.',
  izmir: 'Kordon’da gün batımı, yanında boyoz ve hiç bitmeyen bir sohbet.',
  bursa: 'Uludağ’ın gölgesinde, yeşilin içinde ağır ağır demlenen bir şehir.',
  antalya: 'Güneşin hiç acele etmediği, denizin her sokağa göz kırptığı şehir.',
  eskisehir: 'Porsuk kıyısında genç kalmanın sırrını bilen şehir.',
  trabzon: 'Hamsinin, horonun ve bulutların içinden geçen bir yayla yolunun şehri.',
  gaziantep: 'Burada sofraya oturan herkes biraz akraba olur.',
  konya: 'Mevlânâ’nın şehrinde her tanışma bir “gel”le başlar.',
  mugla: 'Masmavi koylar, beyaz evler ve acelesi olmayan akşamlar.',
  canakkale: 'Tarihin derin, boğazın serin, sohbetin uzun olduğu yer.',
  mardin: 'Taş evlerin arasından ovaya bakan, zamana meydan okuyan bir şehir.',
  kapadokya: 'Gökyüzü balonlarla dolarken iki kişinin hikâyesi yazılır.',
  nevsehir: 'Peribacalarının arasında gün doğumunu birlikte izlemeye değer.',
  adana: 'Sıcağı da insanı da kebabı da tam kıvamında.',
  hatay: 'Medeniyetlerin aynı sofrada buluştuğu, lezzetin başkenti.',
  samsun: 'Karadeniz’e açılan ilk adım, yeni bir yolculuğun başlangıcı.',
  kayseri: 'Erciyes’in eteğinde, pastırma kokulu çarşıların şehri.',
  edirne: 'Selimiye’nin gölgesinde ciğer, sohbet ve bolca kahkaha.',
  diyarbakir: 'Surların içinde her köşe bir hikâye, her kahvaltı bir şölen.',
  sanliurfa: 'Sıra gecelerinde başlayan dostluklar ömür boyu sürer.',
  rize: 'Çay bahçelerinde yağmurun sesiyle demlenen sohbetler.',
  aydin: 'İncirin tadında, Ege’nin en tatlı acelesizliği.',
  denizli: 'Pamukkale’nin beyazı kadar berrak tanışmalar.',
  kocaeli: 'Körfezin iki yakasında hızlı yaşayan ama durmayı da bilen bir şehir.',
  sakarya: 'Sapanca’nın kıyısında hafta sonu kaçamaklarının adresi.',
  tekirdag: 'Köftesi meşhur, sahili huzurlu, insanı sıcakkanlı.',
  balikesir: 'Bir yanı Ege, bir yanı Marmara; hepsi zeytin kokulu.',
  manisa: 'Mesir macunu gibi; içinde bir sürü güzel şey saklı.',
  erzurum: 'Kar ne kadar soğuksa, çay ve muhabbet o kadar sıcak.',
  van: 'Gölün maviliğinde, dünyanın en uzun kahvaltısına davet.',
  malatya: 'Kayısının tatlılığı insanlarına da sinmiş.',
  mersin: 'Tantuni kokulu sokaklar, palmiyeli bir sahil, sıcak bir akşam.',
  sinop: 'Karadeniz’in en sakin limanında, rüzgârla gelen tanışmalar.',
  amasya: 'Yeşilırmak kıyısındaki yalı evleri kadar zarif bir şehir.',
};

const cache = new Map<string, { at: number; value: CityVibe }>();
const inflight = new Map<string, Promise<CityVibe>>();

function genericTagline(city: string): string {
  return `${city} sokaklarında yeni bir ihtimal seni bekliyor.`;
}

// Strip tracking query params and use the canonical upload host.
function cleanWikimediaUrl(raw: string): string {
  const u = new URL(raw);
  u.search = '';
  u.hostname = 'upload.wikimedia.org';
  return u.toString();
}

// Wikimedia thumbnail URLs look like .../thumb/a/ab/File.jpg/320px-File.jpg
function resizeWikimediaThumb(thumbUrl: string): string {
  return cleanWikimediaUrl(thumbUrl).replace(/\/(\d+)px-([^/]+)$/, `/${TARGET_WIDTH}px-$2`);
}

async function fetchCityImage(city: string): Promise<{ url: string; credit: string } | null> {
  for (const lang of ['tr', 'en']) {
    try {
      const res = await fetch(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(city)}`,
        { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) continue;
      const j = (await res.json()) as {
        thumbnail?: { source?: string };
        originalimage?: { source?: string; width?: number };
        content_urls?: { desktop?: { page?: string } };
      };
      const thumb = j.thumbnail?.source;
      const original = j.originalimage?.source;
      if (!thumb && !original) continue;
      const isSmall = (j.originalimage?.width ?? 0) <= TARGET_WIDTH;
      const url =
        thumb && thumb.includes('/thumb/') && !isSmall
          ? resizeWikimediaThumb(thumb)
          : cleanWikimediaUrl((original ?? thumb)!);
      return { url, credit: j.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org` };
    } catch {
      // try next language
    }
  }
  return null;
}

async function generateTagline(city: string): Promise<string | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  const prompt = `"${city}" şehri için bir tanışma/sohbet oyununun lobisinde gösterilecek TEK satırlık, özgün, sıcak ve sinematik bir Türkçe söz yaz.
Kurallar: En fazla 90 karakter. Şehrin gerçekten bilinen bir özelliğine (yemeği, doğası, tarihi, havası) dokunsun. Şarkı sözü veya ünlü alıntı KULLANMA. Tırnak, emoji veya açıklama ekleme; sadece cümleyi yaz.`;
  // The main model is sometimes overloaded (503); a lighter model is a fine fallback for one line.
  for (const model of ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: model === 'gemini-4-hydrogen' ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {},
      });
      const line = (response.text ?? '').trim().split('\n')[0].replace(/^["“”'«»]+|["“”'«»]+$/g, '').trim();
      if (line.length >= 15 && line.length <= 120) return line;
    } catch (err) {
      console.warn(`City tagline generation failed (${model}):`, err instanceof Error ? err.message.slice(0, 160) : err);
    }
  }
  return null;
}

export async function getCityVibe(rawCity: string): Promise<CityVibe> {
  const city = rawCity.trim().slice(0, 60) || 'İstanbul';
  const key = normalizeCityKey(city);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    const [image, extras, aiLine] = await Promise.all([
      fetchCityImage(city),
      fetchExtraCityImages(city).catch(() => ({ landmarks: [], night: [], street: [], failed: true })),
      CURATED_TAGLINES[key] ? Promise.resolve(null) : generateTagline(city),
    ]);
    const landmark: CityImage | null = image
      ? {
          url: image.url,
          kind: 'landmark',
          creditUrl: image.credit,
          credit: 'Wikipedia',
          title: photoTitle(image.url.split('/').pop() ?? city),
        }
      : null;
    const tagline = CURATED_TAGLINES[key] ?? aiLine ?? genericTagline(city);
    const images = interleave(landmark, extras.landmarks, extras.night, extras.street);

    // Each photo gets its own line so the words match the picture (tram ≠ sea).
    // The city's main photo keeps the hand-written line, which was written for it.
    const photoLines = await generatePhotoLines(city, images.slice(1));
    images.forEach((im, i) => {
      if (i === 0) im.line = tagline;
      else im.line = photoLines?.[i - 1] ?? fallbackPhotoLine(city, im.kind, i);
    });

    const value: CityVibe = {
      city,
      tagline,
      imageUrl: image?.url ?? null,
      imageCreditUrl: image?.credit ?? null,
      images,
    };
    // Don't cache fallbacks (generic lines / photo search failed) for long; retry in 10 min.
    const complete =
      Boolean(CURATED_TAGLINES[key] || aiLine) && !extras.failed && (photoLines !== null || images.length <= 1);
    cache.set(key, {
      at: complete ? Date.now() : Date.now() - CACHE_TTL_MS + 10 * 60 * 1000,
      value,
    });
    return value;
  })().finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}
