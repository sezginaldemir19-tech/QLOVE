import { INTERESTS, QUESTION_THEMES } from './types.ts';
import type { CityLocation, InterestId, PlayerProfile, QuestionTier, QuizQuestion } from './types.ts';
import { CITY_LORE_QUESTIONS, FIRST_DATE_QUESTIONS } from './themedQuestions.ts';

export function normalizeCityKey(raw: string): string {
  return raw
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    // Other accented Latin letters (München, Kraków, São Paulo…) → plain letters
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export const DEFAULT_CITY: CityLocation = {
  name: 'İstanbul',
  normalizedKey: 'istanbul',
  lat: 41.0082,
  lng: 28.9784,
};

export const QUESTION_BANK: QuizQuestion[] = [
  // ==================== SINEMA & DIZI (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'cin-q1',
    interest: 'cinema',
    mode: 'trivia',
    tier: 'quick',
    prompt: '“Titanic” filminde Jack’in çizdiği meşhur Rose portresini sette aslında kim çizmiştir?',
    options: [
      { id: 'a', text: 'Yönetmen James Cameron kendi elleriyle', trait: 'Kamera arkası eğlenceli detayları iyi biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Leonardo DiCaprio’nun kendisi', trait: 'Oyuncuların yeteneklerine güveniyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Özel tutulmuş Parisli bir ressam', trait: 'Gerçekçi set prodüksiyonu bekliyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Kate Winslet’in yakın bir arkadaşı', trait: 'Samimi set hikayelerini seviyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Kamera yakın çekimde Jack’in ellerini gösterirken kalemi tutan aslında yönetmen James Cameron’dı!',
  },
  {
    id: 'cin-q2',
    interest: 'cinema',
    mode: 'scenario',
    tier: 'quick',
    prompt: 'Sinemada yan koltuğundaki kişi bütün film boyunca fısıldayarak tahmin yürütüyor. Tepkin?',
    options: [
      { id: 'a', text: 'Gülüp ben de kendi teorimi fısıldarım', trait: 'Anında oyuna dahil olan eğlenceli tip', vibeDimension: 'creative' },
      { id: 'b', text: 'Nazikçe kısa bir “şşş” bakışı atarım', trait: 'Odaklanmayı seven ama kibar biri', vibeDimension: 'analytical' },
      { id: 'c', text: 'Tahminleri tutuyor mu diye merakla dinlerim', trait: 'İnsanların tepkilerini izlemeyi seviyor', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Hiç bozmam, mısırımdan devam ederim', trait: 'Kolay kolay keyfi kaçmayan sakin biri', vibeDimension: 'cozy' },
    ],
    revealNote: 'Sinemada yanındakiyle fısıldaşmak mı, yoksa pürdikkat izlemek mi? İlk buluşma testi gibi!',
  },
  {
    id: 'cin-q3',
    interest: 'cinema',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Matrix filmindeki o meşhur “yeşil yağmur kodları” aslında neyin taranmış halidir?',
    options: [
      { id: 'a', text: 'Japon yemek ve suşi tarifleri kitabının', trait: 'Popüler kültürün komik sırlarına hakim', vibeDimension: 'creative' },
      { id: 'b', text: 'Gerçek bilgisayar virüsü kodlarının', trait: 'Teknik bir hikaye bekliyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Rastgele uydurulmuş uzaylı alfabesinin', trait: 'Bilim kurgu havasını seviyor', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Eski bir metro hattı tabelasının', trait: 'Günlük hayattan ilham bekliyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Filmin tasarımcısı, eşinin Japon yemek kitabındaki karakterleri ters çevirip taramış—bildiğin suşi tarifi!',
  },
  {
    id: 'cin-d1',
    interest: 'cinema',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Pazar akşamı battaniyeyi çektin ama 20 dakikadır “ne izlesek?” diye kaydırıyorsun. Sonu ne olur?',
    options: [
      { id: 'a', text: 'En sevdiğim eski diziyi 5. kez baştan açarım', trait: 'Bildik konforunda huzur bulan sıcak biri', vibeDimension: 'cozy' },
      { id: 'b', text: 'Afişi en garip duran filme gözümü kapatıp basarım', trait: 'Sürprizlere açık cesur kaşif', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Yorumları ve puanı okuyup garanti iyi film seçerim', trait: 'Zamanını boşa harcamayan seçici', vibeDimension: 'analytical' },
      { id: 'd', text: 'Seçene kadar atıştırmalıklar biter, uyuyakalırım', trait: 'Tatlı ve gerçekçi günlük hayat insanı', vibeDimension: 'creative' },
    ],
    revealNote: 'Netflix/ekran başında 20 dakika kararsızlık modern hayatın evrensel sınavı.',
  },
  {
    id: 'cin-d2',
    interest: 'cinema',
    mode: 'trivia',
    tier: 'deep',
    prompt: '“Hababam Sınıfı”nda Kemal Sunal’ın canlandırdığı İnek Şaban ilk senaryoda aslında nasıl bir roldü?',
    options: [
      { id: 'a', text: 'Küçük bir yan roldü, komedisi tutunca sahneleri büyütüldü', trait: 'Yeşilçam’ın sıcak hikayelerini biliyor', vibeDimension: 'cozy' },
      { id: 'b', text: 'İlk günden itibaren tek başrol olarak yazılmıştı', trait: 'Efsaneyi başrol diye hatırlıyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Aslında okulun yeni beden öğretmeni olacaktı', trait: 'Farklı karakter senaryoları hayal ediyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Sadece son 10 dakikada ortaya çıkan bir karakterdi', trait: 'Sürpriz final kurgularını seviyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Ertem Eğilmez sette Kemal Sunal’ın doğaçlama enerjisini görünce Şaban’ı filmin kalbine taşıdı.',
  },
  {
    id: 'cin-d3',
    interest: 'cinema',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Tam bağlandığın bir dizide en sevdiğin karakteri hiç beklenmedik şekilde diziden çıkardılar. İlk tepkin?',
    options: [
      { id: 'a', text: 'Sinirlenip diziyi bir hafta boykot ederim', trait: 'Bağ kurduğunda sonuna kadar sahiplenen', vibeDimension: 'cozy' },
      { id: 'b', text: '“Vay be, cesur senaryo!” deyip izlemeye devam ederim', trait: 'Sürprizlerden ve ters köşeden beslenen', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Hemen internette diğer insanların tepkilerini okurum', trait: 'Gündemi ve muhabbeti paylaşmayı seven', vibeDimension: 'creative' },
      { id: 'd', text: 'Hikayede bunun ipuçları önceden var mıydı diye düşünürüm', trait: 'Detayları birleştirmeyi seven', vibeDimension: 'analytical' },
    ],
    revealNote: 'Sevilen karaktere veda anı, duygusal mı yoksa meraklı mı tepki verdiğini hemen ele verir.',
  },
  {
    id: 'cin-d4',
    interest: 'cinema',
    mode: 'trivia',
    tier: 'deep',
    prompt: '“Oyuncak Hikayesi” (Toy Story) çekilirken Woody karakteri ilk taslakta aslında nasıldı?',
    options: [
      { id: 'a', text: 'Bayağı kaba ve bencil biriydi, sonradan tatlılaştırıldı', trait: 'Animasyon dünyasının ilginç arka planını biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Bir kovboy değil, astronot olarak tasarlanmıştı', trait: 'Karakter değişimlerini tahmin ediyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Hiç konuşmayan sessiz bir oyuncaktı', trait: 'Pandomim anlatıları düşünüyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Gerçek bir kedi kuklası olacaktı', trait: 'Hayvan dostu fikirleri seviyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Test gösterimlerinde çocuklar Woody’yi fazla huysuz bulunca ekip baştan yazıp onu sevgi dolu bir dosta çevirdi.',
  },

  // ==================== MUZIK & KONSER (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'mus-q1',
    interest: 'music',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Queen’in efsane şarkısı “Bohemian Rhapsody” çıktığında radyolar neden önce çalmak istememişti?',
    options: [
      { id: 'a', text: 'Yaklaşık 6 dakika sürdüğü için “çok uzun” bulunmuştu', trait: 'Müzik dünyasının klasik hikayelerine aşina', vibeDimension: 'creative' },
      { id: 'b', text: 'İçinde hiç gitar sesi olmadığı için', trait: 'Enstrüman dengesine dikkat ediyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Sadece gece yarısı çalınmak istendiği için', trait: 'Gece radyosu havasını hayal ediyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Adını telaffuz etmek zor geldiği için', trait: 'Pratik günlük sebepler arıyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Yapımcılar “6 dakikalık şarkıyı kimse çalmaz” demişti; radyo DJ’i bir hafta sonu 14 kez çalınca efsane oldu!',
  },
  {
    id: 'mus-q2',
    interest: 'music',
    mode: 'taste',
    tier: 'quick',
    prompt: 'Arkadaş ortamında müzik sırası sana geçti. Tek şarkıyla ortamın havasını nasıl değiştirirsin?',
    options: [
      { id: 'a', text: 'Herkesin nakaratına bağıra bağıra eşlik edeceği bir nostalji', trait: 'Ortamı anında birleştiren sıcak enerji', vibeDimension: 'cozy' },
      { id: 'b', text: 'Yerinde durdurmayan yüksek ritimli bir parça', trait: 'Enerjiyi ve tempoyu yukarı çeken', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Kimsenin bilmediği ama “Bu neymiş ya!” dedirten bir keşif', trait: 'Zevkli müzik keşiflerini paylaşmayı seven', vibeDimension: 'creative' },
      { id: 'd', text: '“Siz seçin ya” deyip topu gülerek başkasına atarım', trait: 'Uyumlu ve ortamın akışına bırakan', vibeDimension: 'analytical' },
    ],
    revealNote: 'Araba veya ev ortamında “müziği kim açacak?” sorusunun cevabı burada gizli.',
  },
  {
    id: 'mus-q3',
    interest: 'music',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Bir şarkı kafamıza takılıp gün boyu susmadığında (“kulak kurdu”) beynimiz genelde ne yapar?',
    options: [
      { id: 'a', text: 'Yarım kalan melodiyi zihinde tamamlamaya çalışır', trait: 'Günlük hayatın tatlı psikolojisini biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Sadece çok yüksek sesli şarkıları kaydeder', trait: 'Ses şiddetiyle ilişkilendiriyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Sözleri anlamlı bulmadığı için tekrar eder', trait: 'Şarkı sözlerine kulak veriyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Yalnızca sabah uyandığımız ilk 10 dakikada olur', trait: 'Sabah rutinlerine dikkat ediyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'İki dakikalık bir şarkıyı sonuna kadar dinlemek çoğu zaman o “kafaya takılma” döngüsünü kırar!',
  },
  {
    id: 'mus-d1',
    interest: 'music',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Kulaklığın evde kaldı ve 40 dakikalık metro/otobüs yolculuğundasın. Ne yaparsın?',
    options: [
      { id: 'a', text: 'Camdan dışarı bakıp kafamda kendi klibimi çekerim', trait: 'Hayal dünyası renkli ve romantik', vibeDimension: 'creative' },
      { id: 'b', text: 'Çaktırmadan etraftaki insanların hikayelerini tahmin ederim', trait: 'Meraklı ve eğlenceli gözlemci', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Telefon notlarına veya yapılacaklara göz atarım', trait: 'Anı verimli değerlendiren pratik biri', vibeDimension: 'analytical' },
      { id: 'd', text: 'Kafamı yaslayıp biraz sessizliğin tadını çıkarırım', trait: 'Kendi içinde huzuru çabuk bulan', vibeDimension: 'cozy' },
    ],
    revealNote: 'Kulaklıksız yolculuk herkesin iç dünyasıyla baş başa kaldığı o nadir andır.',
  },
  {
    id: 'mus-d2',
    interest: 'music',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Barış Manço’nun “7’den 77’ye” programında çocuklarla sohbet ederken en çok sorduğu meşhur soru neydi?',
    options: [
      { id: 'a', text: '“Ispanak yer misin?” / Sebze ve süt soruları', trait: 'Sıcak çocukluk anılarını gülümseyerek hatırlıyor', vibeDimension: 'cozy' },
      { id: 'b', text: '“Hangi enstrümanı çalmak istersin?”', trait: 'Müziğe olan ilgisini yansıtıyor', vibeDimension: 'creative' },
      { id: 'c', text: '“Matematikten kaç aldın?”', trait: 'Okul anılarını hatırlıyor', vibeDimension: 'analytical' },
      { id: 'd', text: '“Dünyayı gezmek ister misin?”', trait: 'Gezgin ruhuyla cevap veriyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: '“Ispanak yemeyene puan yok!” diyen Barış Abi, milyonlarca çocuğa sebzeyi sevdirmişti.',
  },
  {
    id: 'mus-d3',
    interest: 'music',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Konserde en sevdiğin şarkı çalıyor ama önündeki biri 3 dakikadır telefonunu tam yüzünün önünde tutuyor...',
    options: [
      { id: 'a', text: 'Gülümseyip hafifçe yan tarafa kayarım, keyfimi bozmam', trait: 'Çözüm odaklı ve tatlı dilli', vibeDimension: 'cozy' },
      { id: 'b', text: 'Nakaratı yüksek sesle söyleyip videosuna neşe katarım', trait: 'Esprili ve durumu eğlenceye çeviren', vibeDimension: 'creative' },
      { id: 'c', text: 'Kısa süre sonra omzuna dokunup nazikçe rica ederim', trait: 'Açık iletişim kurmaktan çekinmeyen', vibeDimension: 'analytical' },
      { id: 'd', text: 'Umursamam, müziğe ve zıplamaya devam ederim', trait: 'Anın enerjisine tamamen odaklanan', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Konser kalabalığındaki küçük testler sabır ve mizah anlayışını gösterir.',
  },
  {
    id: 'mus-d4',
    interest: 'music',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Araştırmalara göre kafelerde veya mağazalarda çalan müzik temposu yavaşlayınca müşteriler genelde ne yapar?',
    options: [
      { id: 'a', text: 'Daha yavaş gezip mekanda daha uzun vakit geçirir', trait: 'Günlük mekan psikolojisini iyi yakalıyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Uykuları geldiği için hemen çıkar', trait: 'Mekan enerjisine hızlı tepki veriyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Sadece tatlı siparişini artırır', trait: 'Tatlı ve müzik eşleşmesini seviyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Daha yüksek sesle konuşmaya başlar', trait: 'Ortam akustiğine dikkat ediyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Kafeler ve restoranlar misafirlerin acele etmemesi için ritmi bilerek biraz yumuşak tutar.',
  },

  // ==================== TEKNOLOJI & OYUN (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'tec-q1',
    interest: 'tech',
    mode: 'trivia',
    tier: 'quick',
    prompt: '1991’de Cambridge Üniversitesi’nde tarihin ilk web kamerası (webcam) aslında neyi izlemek için icat edildi?',
    options: [
      { id: 'a', text: 'Ofisteki kahve makinesinin dolu olup olmadığını görmek için', trait: 'Teknolojinin en tatlı pratik hikayesini biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Kapıdaki kargocuyu kontrol etmek için', trait: 'Günlük hayat kolaylıklarını düşünüyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Dışarıda yağmur yağıp yağmadığını görmek için', trait: 'Hava durumunu pratik yoldan takip ediyor', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Üniversite kedisinin nerede uyuduğunu bulmak için', trait: 'Hayvan sevgisiyle tahmin yürütüyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Bilim insanları 3 kat aşağı inip boş kahve demliğiyle karşılaşmaktan bıkınca ilk web kamerasını kurdular!',
  },
  {
    id: 'tec-q2',
    interest: 'tech',
    mode: 'scenario',
    tier: 'quick',
    prompt: 'Telefonun şarjı %4 kaldı, powerbank yok ve eve 1 saat yolun var. İlk hamlen ne olur?',
    options: [
      { id: 'a', text: 'Her şeyi kapatıp ekranı kısarım, tam hayatta kalma modu', trait: 'Kriz anında soğukkanlı ve tedbirli', vibeDimension: 'analytical' },
      { id: 'b', text: 'Müzik son saniyeye kadar çalsın, gerisi önemli değil', trait: 'Son ana kadar keyfinden ödün vermeyen', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Yakınlarıma “şarjım bitiyor, yoldayım” mesajı atarım', trait: 'Sevdiklerini düşünen ve haber veren', vibeDimension: 'cozy' },
      { id: 'd', text: 'Zaten alışığım, %1 ile bile yarım saat idare ederim', trait: 'Rahat ve strese girmeyen', vibeDimension: 'creative' },
    ],
    revealNote: '%4 şarj sendromu, bir insanın panik eşiği hakkında her şeyi anlatır.',
  },
  {
    id: 'tec-q3',
    interest: 'tech',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Klavyede sağ altta bulunan “Caps Lock” açık kaldığında bilgisayarlar bunu önlemek için şifre ekranında ne yapar?',
    options: [
      { id: 'a', text: '“Büyük harf kilidi açık” diye minik uyarı gösterir', trait: 'Günlük dijital detaylara dikkat ediyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Harfleri otomatik küçültüp geçer', trait: 'Kullanıcı dostu kolaylık bekliyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Ekranda kırmızı ünlem sesi çalar', trait: 'Sesli uyarıları hatırlıyor', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Klavyeyi 5 saniyeliğine kilitler', trait: 'Katı güvenlik önlemleri düşünüyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Yoksa çoğumuz şifreyi yanlış girip dururduk; o minik uyarı hayat kurtarıyor!',
  },
  {
    id: 'tec-d1',
    interest: 'tech',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Grup sohbetinde hararetli bir konu konuşuluyor ama o an eline tam oturacak aşırı komik bir meme/caps düştü...',
    options: [
      { id: 'a', text: 'Konuyu hiç acımadan böler, direkt atıp ortamı güldürürüm', trait: 'Sohbetlerin neşe kaynağı ve buz kırıcısı', vibeDimension: 'creative' },
      { id: 'b', text: 'Önce iki tarafı dinler, ortam yumuşayınca atarım', trait: 'Zamanlamayı iyi bilen empatik biri', vibeDimension: 'cozy' },
      { id: 'c', text: 'Sessizce okur, sadece emoji bırakırım', trait: 'Az ve öz tepkiler veren sakin gözlemci', vibeDimension: 'analytical' },
      { id: 'd', text: 'Tartışmayı tatlı tatlı alevlendirecek bir soru daha sorarım', trait: 'Muhabbeti hareketlendirmeyi seven', vibeDimension: 'adventurous' },
    ],
    revealNote: 'WhatsApp grubundaki rolün, arkadaş çevrendeki enerjini birebir yansıtır.',
  },
  {
    id: 'tec-d2',
    interest: 'tech',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'İlk SMS (kısa mesaj) 1992 yılının Aralık ayında gönderildiğinde içinde tam olarak ne yazıyordu?',
    options: [
      { id: 'a', text: '“Merry Christmas” (Mutlu Noeller)', trait: 'Günlük teknolojinin sıcak tarihini biliyor', vibeDimension: 'cozy' },
      { id: 'b', text: '“Naber, çalışıyor mu?”', trait: 'Bizden biri gibi samimi tahmin yapıyor', vibeDimension: 'creative' },
      { id: 'c', text: '“Test 1-2-3”', trait: 'Mühendislik denemesi bekliyor', vibeDimension: 'analytical' },
      { id: 'd', text: '“Acil ara”', trait: 'Klasik mesaj kalıplarını düşünüyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Neil Papworth bilgisayardan cep telefonuna ilk SMS olarak “Merry Christmas” yazıp göndermişti.',
  },
  {
    id: 'tec-d3',
    interest: 'tech',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Arkadaşlarla kutu oyunu veya iki kişilik bir oyun oynanacak. Biri “kuralları okumadan direkt oynayalım” diyor...',
    options: [
      { id: 'a', text: 'Süper, en komik kaos böyle çıkar!', trait: 'Akışa uyan ve eğlenmeye bakan', vibeDimension: 'adventurous' },
      { id: 'b', text: 'Olmaz, önce 3 dakika temel kuralları netleştirelim', trait: 'Düzeni ve adil oyunu seven', vibeDimension: 'analytical' },
      { id: 'c', text: 'İlk el ısınma olsun, ikinci el ciddiye alırız', trait: 'Orta yolu bulan uzlaşmacı', vibeDimension: 'cozy' },
      { id: 'd', text: 'Oynarken çaktırmadan kendi taktiğimi kurarım', trait: 'Sessizce oyunu çözen pratik zeka', vibeDimension: 'creative' },
    ],
    revealNote: 'Kutu oyunu masası insanları 10 dakikada tanımanın en eğlenceli yoludur.',
  },
  {
    id: 'tec-d4',
    interest: 'tech',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Telefon kamerasıyla fotoğraf çekerken gülümsemek için söylenen “Peynir!” (Cheese) yerine, eski çağlarda ciddi durmak için ne söylenirdi?',
    options: [
      { id: 'a', text: '“Prunes” (Kuru erik — dudakları ciddi büzdüğü için)', trait: 'Fotoğraf kültürünün ilginç detaylarını biliyor', vibeDimension: 'creative' },
      { id: 'b', text: '“Tea” (Çay — dudakları kapattığı için)', trait: 'Kibar poz verme alışkanlığını düşünüyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Hiçbir şey, sadece nefes tutulurdu', trait: 'Uzun pozlama süresini hatırlıyor', vibeDimension: 'analytical' },
      { id: 'd', text: '“Silence” (Sessizlik)', trait: 'Resmi stüdyo havasını hayal ediyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: '1800’lerde gülümsemek ciddiyetsiz sayıldığı için fotoğrafçı “Kuru erik deyin!” diye uyarır, herkes dudağını büzerdi.',
  },

  // ==================== BILIM & UZAY (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'sci-q1',
    interest: 'science',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Uçaktayken normalde hiç içmeyenlerin bile “domates suyunu” çok daha lezzetli bulmasının sebebi nedir?',
    options: [
      { id: 'a', text: 'Kabin basıncı ve kuru havanın tatlı-tuzlu algısını azaltması', trait: 'Günlük hayatın ilginç bilim sırlarını biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Uçaklarda özel tuzlu domates kullanılması', trait: 'İkram mutfağına odaklanıyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Yüksekte kan şekerinin hızla düşmesi', trait: 'Vücut enerjisini düşünüyor', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Motor gürültüsünün iştah açması', trait: 'Duyular arası etkileşimi hayal ediyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Yüksekte tatlı ve tuzlu tadı %30 azalır ama domatesin “umami” tadı aynı kalır—o yüzden uçakta harika gelir!',
  },
  {
    id: 'sci-q2',
    interest: 'science',
    mode: 'taste',
    tier: 'quick',
    prompt: 'Sabah kalktın ve sadece bir günlüğüne yerçekimi yarı yarıya azalmış! İlk ne yapardın?',
    options: [
      { id: 'a', text: 'Oturma odasında dev zıplayışlarla uçmayı denerdim', trait: 'İçindeki çocuğu hiç kaybetmeyen enerjik biri', vibeDimension: 'adventurous' },
      { id: 'b', text: 'Kahvemi döktüğümde havada süzülüyor mu diye test ederdim', trait: 'Meraklı ve eğlenceli deneyci', vibeDimension: 'analytical' },
      { id: 'c', text: 'Dışarı çıkıp herkesin şaşkın yüzünü izlerdim', trait: 'İnsanları ve anı paylaşmayı seven', vibeDimension: 'creative' },
      { id: 'd', text: '“Bugün işe/okula gitmek yok” deyip keyfime bakardım', trait: 'Fırsatları konfora çevirmeyi bilen', vibeDimension: 'cozy' },
    ],
    revealNote: 'Hayal gücü soruları günlük stresi nasıl attığımızı bile gösterir.',
  },
  {
    id: 'sci-q3',
    interest: 'science',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Karşındaki biri esnediğinde bizim de anında esnememizin arkasında en çok ne olduğu düşünülür?',
    options: [
      { id: 'a', text: 'Empati kurmamızı sağlayan “ayna nöronlar”', trait: 'İnsan davranışlarının sıcak bilimini biliyor', vibeDimension: 'cozy' },
      { id: 'b', text: 'Odadaki oksijenin o saniye bitmesi', trait: 'Hava kalitesine dikkat ediyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Sadece ses dalgasının kulak zarını uyarması', trait: 'Fiziksel ses etkisini düşünüyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Aynı anda yemek yemiş olmak', trait: 'Günlük rutinlere bağlıyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Araştırmalara göre yakın hissettiğimiz birinin esnemesi bize çok daha hızlı bulaşıyor!',
  },
  {
    id: 'sci-d1',
    interest: 'science',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'İnsan burnu yaklaşık kaç farklı kokuyu birbirinden ayırt edebilir?',
    options: [
      { id: 'a', text: '1 trilyondan fazla kokuyu', trait: 'İnsan duyularının şaşırtıcı gücünü biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'En fazla 100 temel kokuyu', trait: 'Temel koku ailelerini düşünüyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Yaklaşık 5 bin kokuyu', trait: 'Günlük koku hafızasını ölçüyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Sadece tatlı ve keskin olan 500 kokuyu', trait: 'Tat-koku ayrımına odaklanıyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Eskiden 10 bin sanılırdı ama yeni araştırmalar burnumuzun 1 trilyondan fazla kokuyu seçebildiğini gösterdi.',
  },
  {
    id: 'sci-d2',
    interest: 'science',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Gece 02:30, uyku tutmadı ve kendini tuhaf bir şey araştırırken buldun. Hangisi olurdu?',
    options: [
      { id: 'a', text: '“İnsanlar neden rüyasında düşüyormuş gibi hisseder?”', trait: 'İnsan psikolojisine ve kendine meraklı', vibeDimension: 'cozy' },
      { id: 'b', text: '“Dünyadaki tüm karıncalar toplansa ne kadar yer kaplar?”', trait: 'Komik ve sıra dışı soruların peşinde', vibeDimension: 'creative' },
      { id: 'c', text: 'Uzaydan çekilmiş yeni gezegen ve galaksi fotoğrafları', trait: 'Büyük manzaralara hayranlık duyan', vibeDimension: 'analytical' },
      { id: 'd', text: '“Eski bir eşya veya mekanizma aslında nasıl çalışıyor?”', trait: 'El becerisi ve merakı yüksek', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Gece 02:30 arama geçmişi, gerçek merak alanımızın filtresiz aynasıdır.',
  },
  {
    id: 'sci-d3',
    interest: 'science',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Buzdolabında unutulan gerçek bal neden neredeyse binlerce yıl bozulmadan kalabilir?',
    options: [
      { id: 'a', text: 'Neredeyse hiç su içermediği için bakteriler yaşayamaz', trait: 'Doğanın zekice sırlarını biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Arıların içine özel balmumu katmasından', trait: 'Kovan yapısını düşünüyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Sadece cam kavanozda saklandığı için', trait: 'Mutfak alışkanlıklarından tahmin ediyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'İçindeki şekerin güneşte donmasından', trait: 'Fiziksel değişimlere bakıyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Antik Mısır mezarlarında bulunan 3000 yıllık bal kavanozları bile hala yenilebilir durumdaydı!',
  },
  {
    id: 'sci-d4',
    interest: 'science',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Gece yıldızların altında oturuyorsun; yanında da tam kafana göre biri var. Sohbet nereden açılır?',
    options: [
      { id: 'a', text: '“Sence başka bir gezegende de şu an kahve içenler var mı?”', trait: 'Tatlı ve hayal gücü yüksek sohbetçi', vibeDimension: 'creative' },
      { id: 'b', text: 'Çocukluk anılarından ve garip hayallerden', trait: 'İçten ve sıcak bağ kuran', vibeDimension: 'cozy' },
      { id: 'c', text: 'İlginç bilimsel olaylar ve zamanda yolculuk teorilerinden', trait: 'Derin fikir paylaşımlarından keyif alan', vibeDimension: 'analytical' },
      { id: 'd', text: 'Birlikte yapılacak sıradaki çılgın seyahat planından', trait: 'Gelecek planlarıyla heyecanlanan', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Aynı gökyüzünün altında ne konuştuğun, kalbinin nasıl ısındığını anlatır.',
  },

  // ==================== SEYAHAT & DOGA (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'trv-q1',
    interest: 'travel',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Uçak pencerelerinin alt kısmında görülen o küçücük deliğin asıl görevi nedir?',
    options: [
      { id: 'a', text: 'Kabin ve dış ortam arasındaki basıncı dengeleyip buğuyu önlemek', trait: 'Seyahatte gözlemci ve bilgili', vibeDimension: 'analytical' },
      { id: 'b', text: 'İçeriye taze dağ havası sızdırmak', trait: 'Ferahlık ihtiyacını düşünüyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Cam temizlenirken suyun akmasını sağlamak', trait: 'Pratik bakım detaylarını hayal ediyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Acil durumda dışarıyı duymak için', trait: 'Güvenlik senaryolarını düşünüyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'O minicik delik (“bleed hole”) kabin basıncını dış cam yerine iç cam katmanına dengeler ve buzlanmayı önler.',
  },
  {
    id: 'trv-q2',
    interest: 'travel',
    mode: 'taste',
    tier: 'quick',
    prompt: 'Otobüs veya uçak saatine 45 dakika var ama arkadaşın hala “bir çay içip çıkarız ya” diyor. Sen hangisisin?',
    options: [
      { id: 'a', text: 'Kapıda 1 saat önceden bekleyen o garanti insan', trait: 'Dakik, tedbirli ve kafası rahat etsin isteyen', vibeDimension: 'analytical' },
      { id: 'b', text: '“Yetişiriz ya!” deyip son dakikada gülerek koşan', trait: 'Heyecanlı ve son dakika enerjisini seven', vibeDimension: 'adventurous' },
      { id: 'c', text: '“Çayı termosla yolda içelim” diyen pratik çözümcü', trait: 'Hem keyfi hem zamanı kurtaran pratik zeka', vibeDimension: 'creative' },
      { id: 'd', text: 'Hiç panik yapmam, kaçırırsak sonrakiyle gideriz', trait: 'Aşırı sakin ve akışa güvenen', vibeDimension: 'cozy' },
    ],
    revealNote: 'Yolculuk öncesi stres seviyesi, birlikte tatile çıkılabilirlik testinin 1 numarasıdır!',
  },
  {
    id: 'trv-q3',
    interest: 'travel',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Dünyada saat dilimi farkı yüzünden, uçakla kısa sürede geçince “aynı günü iki kez” ya da ertesi günü yaşayabildiğin yer neresidir?',
    options: [
      { id: 'a', text: 'Pasifik’teki Uluslararası Tarih Değiştirme Çizgisi', trait: 'Dünya haritası ve yolculuk bilgisi sağlam', vibeDimension: 'analytical' },
      { id: 'b', text: 'Kuzey Kutbu’nun tam ortası', trait: 'Kutup maceralarını hayal ediyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Ekvator çizgisi üzerindeki adalar', trait: 'Tropik rotaları düşünüyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Atlas Okyanusu’nun ortası', trait: 'Kıtalararası uçuşları tahmin ediyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Pasifik’ten doğuya doğru tarih çizgisini geçersen takvim bir gün geri gider—iki kez doğum günü kutlamak serbest!',
  },
  {
    id: 'trv-d1',
    interest: 'travel',
    mode: 'scenario',
    tier: 'deep',
    prompt: '3 günlük bir tatile çıkarken valizin genelde nasıl görünür?',
    options: [
      { id: 'a', text: '“Ya yağmur yağarsa, ya düğün çıkarsa” diye yarım dolap', trait: 'Her ihtimale hazırlıklı ve özenli', vibeDimension: 'cozy' },
      { id: 'b', text: 'Tek bir sırt çantasıyla dünyayı gezebilecek kadar hafif', trait: 'Pratik, özgür ve yük taşımayan', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Gideceğim sabah son 15 dakikada içine atılmış kombinler', trait: 'Anlık yaşayan ve dert etmeyen', vibeDimension: 'creative' },
      { id: 'd', text: 'Listesi hazır, rulo yapılmış tertemiz düzenli valiz', trait: 'Planlı ve tertibi seven', vibeDimension: 'analytical' },
    ],
    revealNote: 'Valiz hazırlama şekli hayata yaklaşımın minik bir özetidir.',
  },
  {
    id: 'trv-d2',
    interest: 'travel',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'İstanbul’da iki yakayı birbirine bağlayan ilk Boğaziçi Köprüsü (15 Temmuz Şehitler Köprüsü) hangi yıl açılmıştır?',
    options: [
      { id: 'a', text: '1973 (Cumhuriyetin 50. yılında)', trait: 'Şehir ve ülke hafızasını çok iyi biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: '1965', trait: 'Eski İstanbul yıllarını tahmin ediyor', vibeDimension: 'cozy' },
      { id: 'c', text: '1984', trait: '80’ler şehir dönüşümünü hatırlıyor', vibeDimension: 'creative' },
      { id: 'd', text: '1991', trait: '90’lar dönemini düşünüyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: '29 Ekim 1973’te açılan köprüden ilk gün binlerce İstanbullu yürüyerek Asya’dan Avrupa’ya geçmişti!',
  },
  {
    id: 'trv-d3',
    interest: 'travel',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Arkadaşlarla doğada piknik veya kampa gidildi; çadır/masa kurulurken senin doğal görevin ne olur?',
    options: [
      { id: 'a', text: 'Direkt el atıp organizasyonu toparlayan', trait: 'Sorumluluk alan güvenilir yol arkadaşı', vibeDimension: 'analytical' },
      { id: 'b', text: 'Kahveyi, müziği ve atıştırmalıkları hazırlayan keyif sorumlusu', trait: 'Ortamı güzelleştiren sıcak ev sahibi', vibeDimension: 'cozy' },
      { id: 'c', text: 'Çubuğu yanlış takıp herkesi güldüren moral kaynağı', trait: 'Her anı kahkahaya çeviren neşe', vibeDimension: 'creative' },
      { id: 'd', text: '“Şurada süper manzara var” deyip keşfe çıkan', trait: 'Enerjisi yüksek doğa kaşifi', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Kamp kurmak iki kişinin uyumunu en tatlı şekilde ölçen takım oyunudur.',
  },
  {
    id: 'trv-d4',
    interest: 'travel',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Yurt dışında bir kafede garsona parmağınla “tamam/harika” işareti yapmak (başparmak yukarı) bazı ülkelerde ne gibi komik yanlış anlaşılmalara yol açabilir?',
    options: [
      { id: 'a', text: 'Bazı kültürlerde kaba bir el hareketi sayılabilir', trait: 'Seyahat görgü kurallarına dikkat ediyor', vibeDimension: 'analytical' },
      { id: 'b', text: '“Hesabı getir” anlamına gelir', trait: 'Restoran işaretlerine odaklanıyor', vibeDimension: 'cozy' },
      { id: 'c', text: '“Bir kahve daha” siparişi sayılır', trait: 'Kahve işaretleri bekliyor', vibeDimension: 'creative' },
      { id: 'd', text: '“Fotoğrafımı çek” demektir', trait: 'Turistik anları düşünüyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Özellikle İran, Tayland ve bazı Akdeniz bölgelerinde başparmak işareti bizdeki gibi masum karşılanmayabilir!',
  },

  // ==================== KAHVE & GASTRONOMI (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'fod-q1',
    interest: 'food',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Geleneksel olarak bir fincan Türk kahvesinin yanında neden mutlaka bir bardak su getirilir?',
    options: [
      { id: 'a', text: 'Kahveden önce içilip damak temizlensin ve kahve tadı tam alınsın diye', trait: 'Kahve kültürümüzün inceliklerini biliyor', vibeDimension: 'cozy' },
      { id: 'b', text: 'Kahve çok sıcak olursa içine katmak için', trait: 'Pratik çözümler üretiyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Sadece fincanın tepsi üzerinde kaymaması için', trait: 'Sunum dengesine bakıyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Fal bakmadan önce elleri serinletmek için', trait: 'Kahve sohbeti ritüellerini seviyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Eski bir Osmanlı adeti olarak su önce içilir; ayrıca misafir önce suya uzanırsa “açım” mesajı verdiği de söylenirmiş!',
  },
  {
    id: 'fod-q2',
    interest: 'food',
    mode: 'taste',
    tier: 'quick',
    prompt: 'Bir buluşmaya 15 dakika erken geldin ve oturdun. Karşındaki yolda gecikince ne yaparsın?',
    options: [
      { id: 'a', text: '“Acele etme, keyfine bak” diye rahatlatıcı mesaj atarım', trait: 'Anlayışlı ve karşısındakini rahatlatan', vibeDimension: 'cozy' },
      { id: 'b', text: 'Menüden ikimiz için gizli bir tatlı veya kahve keşfederim', trait: 'İnce düşünceli ve sürprizci', vibeDimension: 'creative' },
      { id: 'c', text: 'Masadan sokağı izleyip etraftaki detaylara bakarım', trait: 'Kendi kendine de keyifli vakit geçirebilen', vibeDimension: 'analytical' },
      { id: 'd', text: 'Kahvemi söyler, gelene kadar yarısını keyifle içerim', trait: 'Rahat, samimi ve kasmayan', vibeDimension: 'adventurous' },
    ],
    revealNote: 'İlk buluşmada beklerken ne yaptığın, karşı tarafa nasıl bir huzur vereceğini gösterir.',
  },
  {
    id: 'fod-q3',
    interest: 'food',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Evde çikolatalı kurabiye veya karpuz yerken üstüne bir çimdik tuz atılmasının sırrı nedir?',
    options: [
      { id: 'a', text: 'Tuz, acılığı azaltıp tatlı aromayı daha belirgin patlatır', trait: 'Mutfak lezzet sırlarına hakim', vibeDimension: 'creative' },
      { id: 'b', text: 'Kurabiyenin yanmasını önler', trait: 'Pişirme tekniğini düşünüyor', vibeDimension: 'analytical' },
      { id: 'c', text: 'Sadece çıtır görüntü versin diye serpilir', trait: 'Görsel sunuma dikkat ediyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Şekerin erimesini yavaşlatır', trait: 'Tarif kimyasına odaklanıyor', vibeDimension: 'analytical' },
    ],
    correctOptionId: 'a',
    revealNote: 'Bir tutam deniz tuzu tatlıyı tuzlu yapmaz—tam tersine çikolata ve meyve tadını iki kat lezzetli hissettirir!',
  },
  {
    id: 'fod-d1',
    interest: 'food',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Menüde 40 çeşit kahve veya yemek var ve garson tam başında bekliyor. O anki halin ne?',
    options: [
      { id: 'a', text: 'Hiç riske girmem, her zamanki favorimi söylerim', trait: 'Ne sevdiğini bilen net ve sadık damak', vibeDimension: 'cozy' },
      { id: 'b', text: '“Siz bugün en çok hangisini önerirsiniz?” diye sorarım', trait: 'İletişimi güçlü ve önerilere açık', vibeDimension: 'creative' },
      { id: 'c', text: 'Adını ilk kez duyduğum en ilginç olanı denerim', trait: 'Yeni tatlara cesurca atılan kaşif', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Hızlıca içeriklere bakıp iki seçenek arasında kalırım', trait: 'Detaylara bakan ama biraz kararsız tatlı tip', vibeDimension: 'analytical' },
    ],
    revealNote: 'Garsonun yanında yaşanan 10 saniyelik tatlı panik hepimizin ortak noktası!',
  },
  {
    id: 'fod-d2',
    interest: 'food',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Sütlü kahve siparişi verirken sık gördüğümüz “Flat White” ile “Latte” arasındaki en temel fark nedir?',
    options: [
      { id: 'a', text: 'Flat White daha az sütlü ve daha yoğun kahve tadındadır', trait: 'Kahve dükkanı menüsünü gerçekten biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Flat White sadece soğuk servis edilir', trait: 'Yaz kahveleriyle karıştırıyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Latte’nin içinde kahve yoktur', trait: 'İtalyanca kelime oyununu hatırlıyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Tek farkı üzerine tarçın serpilmesidir', trait: 'Tatlı aromaları seviyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Kahve tadını sütte kaybetmek istemeyenler genelde Flat White, yumuşacık sütlü sevenler Latte seçer.',
  },
  {
    id: 'fod-d3',
    interest: 'food',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Gece 01:00’de mutfaktan sesler geliyor, açlık bastırmış. O mutfaktan ne çıkar?',
    options: [
      { id: 'a', text: 'Kaşarlı tost veya sucuklu yumurta gibi garanti klasik', trait: 'Samimi, klasik ve sıcak gece keyifçisi', vibeDimension: 'cozy' },
      { id: 'b', text: 'Dolapta ne varsa birleştirilmiş sürpriz şef tabağı', trait: 'Eldekilerden harikalar çıkaran yaratıcı', vibeDimension: 'creative' },
      { id: 'c', text: 'Yoğurt-meyve ya da hızlı pratik bir atıştırmalık', trait: 'Hafif ve dengeli kalmaya çalışan', vibeDimension: 'analytical' },
      { id: 'd', text: 'Gece yarısı dışarıdan sipariş verme cesareti!', trait: 'Canı ne çekerse ertelemeyen keyifçi', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Gece 01:00 mutfağı insanların en filtresiz, en gerçek halidir.',
  },
  {
    id: 'fod-d4',
    interest: 'food',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'İtalyanların ünlü tatlısı “Tiramisu” kelimesi Türkçe’de tam olarak ne anlama gelir?',
    options: [
      { id: 'a', text: '“Beni yukarı çek / Neşelendir”', trait: 'Yemek hikayelerinin tatlı yanını seviyor', vibeDimension: 'creative' },
      { id: 'b', text: '“Kahveli rüya”', trait: 'Romantik tatlı isimlerini seviyor', vibeDimension: 'cozy' },
      { id: 'c', text: '“Üç katlı mutluluk”', trait: 'Katmanlı tarif yapısını düşünüyor', vibeDimension: 'analytical' },
      { id: 'd', text: '“Akşamüstü molası”', trait: 'Kahve molalarını seviyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'İçindeki espresso ve kakaonun verdiği mutluluk yüzünden adına “Beni canlandır” demişler—haklılar da!',
  },

  // ==================== EDEBIYAT & FELSEFE (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'bok-q1',
    interest: 'books',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Günlük dilde “çok hafif ve uyanık uyumak” anlamında kullandığımız “tavşan uykusu” deyiminde tavşanlar gerçekten nasıl uyur?',
    options: [
      { id: 'a', text: 'Bazen gözleri yarı açık ve her sese tetikte uyurlar', trait: 'Günlük deyimlerin eğlenceli gerçeğini biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Sadece koşarken şekerleme yaparlar', trait: 'Komik doğa kurguları yapıyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Hiç uyumadan sadece gece otururlar', trait: 'Gece canlılarını düşünüyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Günde sadece 5 dakika uyurlar', trait: 'Kısa uyku süresine odaklanıyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'Tavşanlar güvende hissetmediğinde göz kapaklarını tam kapatmadan dinlenir—bizim “çıt sese uyanmak” dediğimiz şey!',
  },
  {
    id: 'bok-q2',
    interest: 'books',
    mode: 'scenario',
    tier: 'quick',
    prompt: 'Yeni tanıştığın biriyle kahve içerken sohbet 5 saniye sessizliğe düştü. İlk ne yaparsın?',
    options: [
      { id: 'a', text: 'Hemen komik veya ilginç bir soru atıp buzları eritirim', trait: 'Sohbeti kolayca ısıtan neşeli enerji', vibeDimension: 'creative' },
      { id: 'b', text: 'Hiç kasmam, sessizlikte de rahat hissediyorum', trait: 'Rahat, doğal ve güven veren', vibeDimension: 'cozy' },
      { id: 'c', text: 'Etrafta gördüğüm tatlı bir detayı gösterip gülerim', trait: 'Anı gözlemleyen ve esprili', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Az önceki konudan merak ettiğim bir detayı sorarım', trait: 'Karşısındakini gerçekten dinleyen', vibeDimension: 'analytical' },
    ],
    revealNote: '5 saniyelik sessizlik anı, iki kişinin birbirinin yanında ne kadar rahat olabileceğini gösterir.',
  },
  {
    id: 'bok-q3',
    interest: 'books',
    mode: 'trivia',
    tier: 'quick',
    prompt: '“Küçük Prens” kitabında tilkinin Küçük Prens’e verdiği en ünlü hayat sırrı hangisidir?',
    options: [
      { id: 'a', text: '“İnsan ancak yüreğiyle baktığı zaman doğruyu görebilir”', trait: 'Sıcak klasikleri kalbinde taşıyor', vibeDimension: 'cozy' },
      { id: 'b', text: '“Her yıldızın üstünde bir kural vardır”', trait: 'Düzenli kurallar bekliyor', vibeDimension: 'analytical' },
      { id: 'c', text: '“Uzağa gitmeden kimse büyüyemez”', trait: 'Yolculuk ve keşif temalarını seviyor', vibeDimension: 'adventurous' },
      { id: 'd', text: '“Gülünü sulamayı asla unutma”', trait: 'Emek ve bakım metaforuna odaklanıyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: '“Gözler gerçeği görmez, insan ancak yüreğiyle baktığında görür” cümlesi hala hepimizi yakalıyor.',
  },
  {
    id: 'bok-d1',
    interest: 'books',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Telefonunun Notlar uygulamasını açsak içinde en çok ne buluruz?',
    options: [
      { id: 'a', text: 'Gece aklıma gelen garip cümleler, film/şarkı listeleri', trait: 'Kendi küçük dünyasını biriktiren yaratıcı', vibeDimension: 'creative' },
      { id: 'b', text: 'Market listesi ve unutulmayacak işler', trait: 'Hayatını düzenli tutan pratik biri', vibeDimension: 'analytical' },
      { id: 'c', text: 'Hoşuma giden kitap alıntıları ve düşünceler', trait: 'Duygusal derinliği olan ve ince ruhlu', vibeDimension: 'cozy' },
      { id: 'd', text: 'Gezilecek yerler, kafeler ve hafta sonu fikirleri', trait: 'Hayattan keyif almaya planlı biri', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Telefon notları insanın en samimi günlük defteridir.',
  },
  {
    id: 'bok-d2',
    interest: 'books',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'George Orwell “1984” romanını bitirdiğinde kitabın adını neden “1984” koymuştu?',
    options: [
      { id: 'a', text: 'Yazdığı yıl olan 1948’in son iki rakamını ters çevirerek', trait: 'Kitapların arkasındaki tatlı hikayeleri biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Doğduğu yılın üzerine 50 ekleyerek', trait: 'Rakam oyunları kuruyor', vibeDimension: 'creative' },
      { id: 'c', text: 'Rüyasında gördüğü bir kapı numarasından', trait: 'Gizemli hikayeleri seviyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Yayıncısının seçtiği rastgele bir sayıyla', trait: 'Yayın dünyası tesadüflerini düşünüyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Kitap 1948’de bitince Orwell sadece 4 ve 8’in yerini değiştirip yakın geleceği işaret etmiş!',
  },
  {
    id: 'bok-d3',
    interest: 'books',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Karşında oturan birinin sohbet ederken yaptığı hangi hareket seni anında gülümsetir?',
    options: [
      { id: 'a', text: 'En sıradan olayı bile komik bir hikayeye çevirmesi', trait: 'Mizahı yüksek ve pozitif enerji seven', vibeDimension: 'creative' },
      { id: 'b', text: 'Sözünü kesmeden gözlerinin içine bakıp dinlemesi', trait: 'Samimiyet ve gerçek ilgi arayan', vibeDimension: 'cozy' },
      { id: 'c', text: 'Hiç aklıma gelmeyecek zekice bir soru sorması', trait: 'Zihin kıvılcımı ve sohbet derinliği seven', vibeDimension: 'analytical' },
      { id: 'd', text: 'Heyecanlanınca ellerini kollarını oynatarak anlatması', trait: 'Canlı ve içten enerjilerden etkilenen', vibeDimension: 'adventurous' },
    ],
    revealNote: 'İnsanları bağlayan şey çoğu zaman büyük laflar değil, bu küçük sohbet kıvılcımlarıdır.',
  },
  {
    id: 'bok-d4',
    interest: 'books',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Japonların kırılan bir fincanı atmak yerine altın tozuyla onarıp izlerini güzel gösterdiği sanatın adı nedir?',
    options: [
      { id: 'a', text: 'Kintsugi', trait: 'Hayata güzel anlamlar katan kavramları biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Origami', trait: 'El sanatlarına aşina', vibeDimension: 'analytical' },
      { id: 'c', text: 'Haiku', trait: 'Kısa şiirleri seviyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Sushi', trait: 'Mutfak tarafından gülümsetiyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Kintsugi “yaşanmışlık ve kırıklar saklanmaz, insanı daha özel kılar” der—ilişkiler için de güzel bir fikir.',
  },

  // ==================== SPOR & HAREKET (7 soru: 3 quick + 4 deep) ====================
  {
    id: 'spt-q1',
    interest: 'sports',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Basketbol ilk icat edildiğinde pota olarak duvara asılı şeftali sepetleri kullanılıyordu. Peki filelerin altı neden açıktır?',
    options: [
      { id: 'a', text: 'Her basketten sonra merdivenle topu çıkarmaktan bıktıkları için', trait: 'Spor tarihinin en komik gerçeğini biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Top rüzgarda uçmasın diye', trait: 'Açık saha şartlarını düşünüyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Hakem sayıyı daha kolay yazsın diye', trait: 'Skor düzenine odaklanıyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Sepetler kırılmasın diye', trait: 'Ekipman ömrünü düşünüyor', vibeDimension: 'cozy' },
    ],
    correctOptionId: 'a',
    revealNote: 'İlk yıllarda her sayıdan sonra biri merdivene çıkıp topu eliyle almak zorundaymış—sonra sepetin altını kesmişler!',
  },
  {
    id: 'spt-q2',
    interest: 'sports',
    mode: 'taste',
    tier: 'quick',
    prompt: 'Pazartesi sabahı “bugün spora başlıyorum” kararının sendeki ortalama ömrü ne kadar?',
    options: [
      { id: 'a', text: 'Başladıysam aylarca bırakmam, düzenliyimdir', trait: 'İstikrarlı ve sözünün eri', vibeDimension: 'analytical' },
      { id: 'b', text: 'İlk 2 hafta ateş gibiyim, sonra araya hayat girer', trait: 'İçten ve kendiyle barışık gerçekçi', vibeDimension: 'cozy' },
      { id: 'c', text: 'Tek başıma sıkılırım, arkadaş grubu varsa koşarak giderim', trait: 'Birlikte hareket etmekten keyif alan sosyal biri', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Spor salonu bana göre değil; sahil yürüyüşü ve dans yeter', trait: 'Kendi keyifli ritmini seçen özgür ruh', vibeDimension: 'creative' },
    ],
    revealNote: 'Hepimizin telefonunda en az bir “Pazartesi başlıyorum” notu vardır, itiraf edelim!',
  },
  {
    id: 'spt-q3',
    interest: 'sports',
    mode: 'trivia',
    tier: 'quick',
    prompt: 'Olimpiyatlarda sporcuların poz verirken madalyalarını ısırmasının arkasındaki en gerçek sebep nedir?',
    options: [
      { id: 'a', text: 'Fotoğrafçıların daha eğlenceli ve ikonik bir kare istemesi', trait: 'Günlük popüler kültür detaylarını biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Madalyanın tadının çikolata gibi olması', trait: 'Tatlı ve eğlenceli düşünüyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Kural gereği zorunlu olması', trait: 'Resmi prosedür bekliyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'Dişlerinin sağlamlığını göstermek için', trait: 'Güç gösterisi olarak yorumluyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Eskiden altının saflığını test etmek için ısırılırmış ama Olimpiyatlarda tamamen fotoğrafçıların “Hadi ısırın!” isteğiyle gelenek olmuş.',
  },
  {
    id: 'spt-d1',
    interest: 'sports',
    mode: 'taste',
    tier: 'deep',
    prompt: 'Hafta sonu kafanı dağıtmak ve enerjini atmak için hangisi sana en iyi gelirdi?',
    options: [
      { id: 'a', text: 'Kahveyi alıp sahilde uzun, keyifli bir yürüyüş', trait: 'Huzurlu, dengeli ve sohbetlik tempo seven', vibeDimension: 'cozy' },
      { id: 'b', text: 'Arkadaşlarla voleybol, tenis ya da masa tenisi kapışması', trait: 'Rekabeti eğlenceye çeviren sosyal enerji', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Kulaklığı takıp kendi tempomda koşu veya bisiklet', trait: 'Kendi alanını ve ritmini seven', vibeDimension: 'analytical' },
      { id: 'd', text: 'Tırmanış, kano veya ilk kez deneyeceğim bir aktivite', trait: 'Yeni deneyimler denemekten korkmayan', vibeDimension: 'creative' },
    ],
    revealNote: 'Hafta sonu planın, birlikte en kolay ne yapabileceğinizi fısıldar.',
  },
  {
    id: 'spt-d2',
    interest: 'sports',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Futbolda penaltı atılırken kalecilerin istatistiksel olarak kurtarma şansı yüksek olduğu halde en az yaptığı hareket hangisidir?',
    options: [
      { id: 'a', text: 'Hiçbir yere atlamadan tam ortada beklemek', trait: 'Oyun psikolojisini iyi yakalıyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Topa vurulmadan bir adım öne çıkmak', trait: 'Kural sınırlarını düşünüyor', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Sadece sol köşeyi tutmak', trait: 'Alışkanlıklara odaklanıyor', vibeDimension: 'cozy' },
      { id: 'd', text: 'Vuruş öncesi el sallayıp dikkat dağıtmak', trait: 'Eğlenceli saha taktiklerini seviyor', vibeDimension: 'creative' },
    ],
    correctOptionId: 'a',
    revealNote: 'Şutların neredeyse %30’u ortaya gider ama kaleciler “hareketsiz durmuş görünmemek için” mutlaka bir köşeye atlar!',
  },
  {
    id: 'spt-d3',
    interest: 'sports',
    mode: 'scenario',
    tier: 'deep',
    prompt: 'Arkadaşlarla oynanan eğlenceli bir maçta veya oyunda son saniyelerdesiniz. Tavrın ne olur?',
    options: [
      { id: 'a', text: 'Tatlı tatlı hırslanır, kazanmak için elimden geleni yaparım', trait: 'Heyecanlı ve oyunun hakkını veren', vibeDimension: 'adventurous' },
      { id: 'b', text: 'Kaybedersem hiç alınmam, direkt “rövanş!” derim', trait: 'Neşeli ve rekabeti oyunda bırakan', vibeDimension: 'creative' },
      { id: 'c', text: 'Skor umurumda olmaz, gülüp eğlenmemize bakarım', trait: 'Rahat ve ortamın keyfini çıkaran', vibeDimension: 'cozy' },
      { id: 'd', text: 'Çaktırmadan sakin kalıp kritik pası/hamleyi yaparım', trait: 'Baskıda bile serinkanlı kalan', vibeDimension: 'analytical' },
    ],
    revealNote: 'Oyun sırasındaki tavır, günlük hayatta zor anları nasıl göğüslediğini gösterir.',
  },
  {
    id: 'spt-d4',
    interest: 'sports',
    mode: 'trivia',
    tier: 'deep',
    prompt: 'Tenis maçlarında puanlar neden 1, 2, 3 yerine 15, 30, 40 şeklinde artar?',
    options: [
      { id: 'a', text: 'Eskiden skorun saat kadranının çeyrekleriyle tutulmasından', trait: 'Günlük nesnelerin ilginç tarihini biliyor', vibeDimension: 'creative' },
      { id: 'b', text: 'Her puanın 15 kaloriyi temsil etmesinden', trait: 'Spor matematiği uydurup gülümsetiyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Saha çizgilerinin 15 metre olmasından', trait: 'Ölçülere göre tahmin yürütüyor', vibeDimension: 'analytical' },
      { id: 'd', text: 'İlk şampiyonun forma numarasından', trait: 'Spor efsanelerini hayal ediyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Saat kadranında 15, 30, 45 diye sayarlarmış; “kırk beş” demek uzun gelince 40’a yuvarlamışlar!',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function withShuffledOptions(q: QuizQuestion): QuizQuestion {
  return {
    ...q,
    options: shuffleArray(q.options),
  };
}

interface IntersectionBlueprint {
  id: string;
  pair: [InterestId, InterestId];
  tier: QuestionTier;
  mode: QuizQuestion['mode'];
  prompt: string;
  options: QuizQuestion['options'];
  correctOptionId?: string;
  revealNote: string;
}

const INTERSECTION_BLUEPRINTS: IntersectionBlueprint[] = [
  {
    id: 'int-cin-sci',
    pair: ['cinema', 'science'],
    tier: 'deep',
    mode: 'scenario',
    prompt: 'Bir filmde en sık yapılan hangi mantık hatası seni izlerken güldürür veya dikkatini çeker?',
    options: [
      { id: 'a', text: 'Uzayda patlama olurken gümbür gümbür ses çıkması', trait: 'İzlerken küçük mantık detaylarını hemen yakalayan', vibeDimension: 'analytical' },
      { id: 'b', text: 'Karakterin hiç şarj etmeden günlerce telefon kullanması', trait: 'Günlük hayat gerçekçiliğine takılan', vibeDimension: 'cozy' },
      { id: 'c', text: 'Ben hiç takılmam, hikaye sürüklesin yeter!', trait: 'Mantığı bırakıp filmin büyüsüne kapılan', vibeDimension: 'creative' },
      { id: 'd', text: 'Yanımdakine dönüp “Hadi oradan!” diye espri yaparım', trait: 'Film izlemeyi interaktif eğlenceye çeviren', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Film izlerken mantık hatasına gülenlerden misin, yoksa tamamen akışa kapılanlardan mı?',
  },
  {
    id: 'int-cin-mus',
    pair: ['cinema', 'music'],
    tier: 'quick',
    mode: 'scenario',
    prompt: 'Hayatının şu dönemini anlatan bir film çekilse, jenerikte nasıl bir şarkı çalsın isterdin?',
    options: [
      { id: 'a', text: 'İnsanı gülümseten sıcak bir akustik veya indie parça', trait: 'Hayata yumuşak ve umutlu bakan', vibeDimension: 'cozy' },
      { id: 'b', text: 'Yüksek tempolu, “hadi başlıyoruz!” dedirten bir hit', trait: 'Enerjisi yüksek ve harekete hazır', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Biraz gizemli, dinleyende merak uyandıran bir melodi', trait: 'Derin ve kendine özgü havası olan', vibeDimension: 'creative' },
      { id: 'd', text: 'Eski yıllardan tanıdık, samimi bir klasik', trait: 'Köklere ve güzel anılara bağlı', vibeDimension: 'analytical' },
    ],
    revealNote: 'İnsanın ruh halini en hızlı anlatan şey kendi hayatının soundtrack seçimidir.',
  },
  {
    id: 'int-mus-trv',
    pair: ['music', 'travel'],
    tier: 'deep',
    mode: 'taste',
    prompt: 'İki saatlik bir hafta sonu araba/tren yolculuğuna çıkıldı. İdeal ortam nasıl olmalı?',
    options: [
      { id: 'a', text: 'Camlar yarı açık, birlikte eşlik edilen güzel bir playlist', trait: 'Paylaşılan neşeyi ve yol enerjisini seven', vibeDimension: 'adventurous' },
      { id: 'b', text: 'Fonda sakin şarkılar ve durmadan akan güzel bir sohbet', trait: 'Sohbeti ve samimiyeti her şeyin önüne koyan', vibeDimension: 'cozy' },
      { id: 'c', text: 'Yol üstü kahvecisinde durup yeni şarkılar keşfetmek', trait: 'Yolu da varış kadar keyifli yaşayan', vibeDimension: 'creative' },
      { id: 'd', text: 'Şoföre/rotaya göre sessizce manzarayı izleyip dinlenmek', trait: 'Huzurlu anlardan beslenen sakin ruh', vibeDimension: 'analytical' },
    ],
    revealNote: 'Yolculukta müzik ve sohbet dengesi tutunca saatler nasıl geçer anlaşılmaz.',
  },
  {
    id: 'int-fod-bok',
    pair: ['food', 'books'],
    tier: 'quick',
    mode: 'taste',
    prompt: 'Güzel bir kafede uzun uzun sohbet edilecek bir buluşma masasında tercihin ne olur?',
    options: [
      { id: 'a', text: 'Sıcak bir filtre kahve veya Türk kahvesi, sohbet odaklı', trait: 'Sade, samimi ve uzun sohbetleri seven', vibeDimension: 'analytical' },
      { id: 'b', text: 'Büyük bir kupa sütlü kahve ve ortaya paylaşmalık tatlı', trait: 'Sıcakkanlı ve paylaşmayı seven', vibeDimension: 'cozy' },
      { id: 'c', text: 'Buzlu kahve veya limonata, rahat ve enerjik hava', trait: 'Ferah, dinamik ve kasmayan', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Bitki çayı veya mevsime özel değişik bir içecek', trait: 'Küçük yeniliklerden mutlu olan', vibeDimension: 'creative' },
    ],
    revealNote: 'Buluşma masasının siparişi sohbetin havasını bile önceden fısıldar.',
  },
  {
    id: 'int-tec-spt',
    pair: ['tech', 'sports'],
    tier: 'deep',
    mode: 'scenario',
    prompt: 'Futbol ve teniste tartışmalı pozisyonları çözen VAR / Şahin Gözü (Hawk-Eye) teknolojisi sence oyunun tadını nasıl etkiliyor?',
    options: [
      { id: 'a', text: 'Adaleti sağlıyor ama gol sevincini biraz bekletiyor', trait: 'Hem adaleti hem heyecanı tartabilen', vibeDimension: 'analytical' },
      { id: 'b', text: 'Kesinlikle olmalı, haksızlık olunca tadım kaçıyor', trait: 'Adalet duygusu güçlü ve net', vibeDimension: 'cozy' },
      { id: 'c', text: 'Eskiden hakem hatalarıyla kahvede tartışmak daha eğlenceliydi', trait: 'Eski samimi sohbetleri ve muhabbeti seven', vibeDimension: 'creative' },
      { id: 'd', text: 'İyi ki var, yoksa final maçları çekilmezdi', trait: 'Rekabetin temiz kalmasından yana', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Teknoloji spora girince bile herkesin önceliği farklı: adalet mi, yoksa o anki coşku mu?',
  },
  {
    id: 'int-sci-trv',
    pair: ['science', 'travel'],
    tier: 'deep',
    mode: 'scenario',
    prompt: 'Bir hafta sonu telefonların çekmediği, gökyüzünün yıldızlarla dolu olduğu bir yere kaçsan ilk neyi özlerdin?',
    options: [
      { id: 'a', text: 'Hiçbir şeyi özlemezdim, kafa dinlemek şahane olurdu', trait: 'Dijital detoksta çabucak huzur bulan', vibeDimension: 'cozy' },
      { id: 'b', text: 'Çektiğim güzel fotoğrafları hemen paylaşmayı', trait: 'Güzel anları paylaşmayı seven', vibeDimension: 'creative' },
      { id: 'c', text: 'Akşam yemeğinde sevdiğim bir mekan ya da sıcak duş konforunu', trait: 'Doğayı sevse de konforunu arayan gerçekçi', vibeDimension: 'analytical' },
      { id: 'd', text: 'İlk gün sıkılır, ertesi gün etraftaki köyleri gezmeye çıkardım', trait: 'Yerinde duramayan meraklı gezgin', vibeDimension: 'adventurous' },
    ],
    revealNote: 'İnternetsiz bir hafta sonuna tepkin, günlük tempon hakkında çok şey söyler.',
  },
  {
    id: 'int-cin-bok',
    pair: ['cinema', 'books'],
    tier: 'deep',
    mode: 'scenario',
    prompt: 'Çok sevdiğin bir kitabın filmi/dizisi çıktığında ilk yaptığın şey nedir?',
    options: [
      { id: 'a', text: '“Kitaptaki sahneyi kesmişler mi?” diye dikkatle izlerim', trait: 'Sevdiği detaylara sahip çıkan dikkatli tip', vibeDimension: 'analytical' },
      { id: 'b', text: '“Farklı yorumlamışlar ama güzel olmuş” diye keyfine bakarım', trait: 'Yeniliklere açık ve pozitif bakan', vibeDimension: 'creative' },
      { id: 'c', text: 'Önce filmi izler, beğenirsem kitabına koşarım', trait: 'Pratik ve merakla hareket eden', vibeDimension: 'adventurous' },
      { id: 'd', text: 'Kafamdaki karakter bozulmasın diye bazen hiç izlemem', trait: 'Kendi hayal dünyasına özen gösteren', vibeDimension: 'cozy' },
    ],
    revealNote: 'Kitap-film kıyaslaması arkadaş ortamlarının bitmeyen keyifli tartışmasıdır.',
  },
  {
    id: 'int-tec-sci',
    pair: ['tech', 'science'],
    tier: 'quick',
    mode: 'trivia',
    prompt: 'Telefonlarımızdaki ekranların parmağımızı algılaması için aslında neye ihtiyacı vardır?',
    options: [
      { id: 'a', text: 'İnsan vücudundaki minicik doğal elektrik iletkenliğine', trait: 'Günlük teknolojinin arkasındaki sırrı biliyor', vibeDimension: 'analytical' },
      { id: 'b', text: 'Parmağın ekrana uyguladığı baskı ağırlığına', trait: 'Eski dokunmatik mantığını hatırlıyor', vibeDimension: 'cozy' },
      { id: 'c', text: 'Sadece parmak ucundaki sıcaklığa', trait: 'Vücut ısısını tahmin ediyor', vibeDimension: 'creative' },
      { id: 'd', text: 'Ekran içindeki minik kızılötesi kameralara', trait: 'Sensör teknolojisi hayal ediyor', vibeDimension: 'adventurous' },
    ],
    correctOptionId: 'a',
    revealNote: 'Bu yüzden kışın eldivenle veya kalemin arkasıyla ekrana dokunduğumuzda telefon bizi anlamaz!',
  },
  {
    id: 'int-fod-trv',
    pair: ['food', 'travel'],
    tier: 'deep',
    mode: 'taste',
    prompt: 'İlk kez gittiğin bir şehirde akşam yemeği saati geldi. Kapısından içeri gireceğin yer hangisi olur?',
    options: [
      { id: 'a', text: 'Mahalle arasında sadece yerlilerin oturduğu küçük esnaf/aile yeri', trait: 'Otantik ve samimi tatların izini süren', vibeDimension: 'cozy' },
      { id: 'b', text: 'Kuyruk olan popüler sokak lezzetlerinden birer tadımlık', trait: 'Enerjik, meraklı ve sokak ruhunu seven', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Işıkları sıcak, tatlıları vitrinden göz kırpan şık bir bistro', trait: 'Estetiğe ve lezzet uyumuna düşkün', vibeDimension: 'creative' },
      { id: 'd', text: 'Haritadan puanı ve yorumları en iyi olan garanti mekan', trait: 'İyi seçimler yapan temkinli gurme', vibeDimension: 'analytical' },
    ],
    revealNote: 'Yeni şehirde yemek seçimi tatil arkadaşlığında en kritik ortak zevktir!',
  },
  {
    id: 'int-mus-tec',
    pair: ['music', 'tech'],
    tier: 'deep',
    mode: 'scenario',
    prompt: 'Yılın sonunda herkesin paylaştığı “Spotify Wrapped / Yıl Özeti” çıktığında ilk tepkin ne olur?',
    options: [
      { id: 'a', text: '“Bunu ne ara 200 kez dinlemişim ya!” deyip gülerim', trait: 'Kendini tiye alabilen samimi biri', vibeDimension: 'creative' },
      { id: 'b', text: 'Hemen arkadaşlarımla karşılaştırıp müzik zevki konuşurum', trait: 'Ortak zevkler üzerinden bağ kurmayı seven', vibeDimension: 'cozy' },
      { id: 'c', text: 'En çok dinlediğim türlerin yüzdesine dikkatle bakarım', trait: 'Kendi alışkanlıklarını merak eden gözlemci', vibeDimension: 'analytical' },
      { id: 'd', text: 'Listeden yeni yıl için taze şarkılar çıkarırım', trait: 'Sürekli yeni şeyler keşfetmek isteyen', vibeDimension: 'adventurous' },
    ],
    revealNote: 'Yıl sonu müzik özeti bazen insanın kendisinden bile daha dürüst oluyor!',
  },
  {
    id: 'int-spt-trv',
    pair: ['sports', 'travel'],
    tier: 'quick',
    mode: 'scenario',
    prompt: 'Şehirde güzel bir pazar günü: 3 saatlik boş vaktin var. Nasıl değerlendirirsin?',
    options: [
      { id: 'a', text: 'Sevdiğim bir semtte kahve eşliğinde yürüyüşe çıkarım', trait: 'Şehrin tadını sakin yürüyüşlerle çıkaran', vibeDimension: 'cozy' },
      { id: 'b', text: 'Bisiklet kiralayıp sahil hattında rüzgara karşı sürerim', trait: 'Dinamik ve açık havayı seven', vibeDimension: 'adventurous' },
      { id: 'c', text: 'Daha önce hiç gitmediğim bir sokağı veya parkı keşfederim', trait: 'Şehrinde bile kaşif kalabilen', vibeDimension: 'creative' },
      { id: 'd', text: 'Sabah sporumu aradan çıkarıp öğlene plan yaparım', trait: 'Enerjisini planlı yöneten', vibeDimension: 'analytical' },
    ],
    revealNote: 'Pazar gününü nasıl geçirdiğin, boş zaman uyumunuzun en net göstergesi!',
  },
  {
    id: 'int-bok-sci',
    pair: ['books', 'science'],
    tier: 'deep',
    mode: 'taste',
    prompt: 'İki arkadaş buluşup 2 saat sohbet etseniz, masadan kalkarken seni hangisi en çok mutlu eder?',
    options: [
      { id: 'a', text: '“Hiç böyle düşünmemiştim!” dedirten yeni bir bakış açısı', trait: 'Ufkunu açan sohbetlerden keyif alan', vibeDimension: 'analytical' },
      { id: 'b', text: 'Karşılıklı bol kahkaha ve saçma ama tatlı şakalar', trait: 'Neşeli ve samimi kahkahayı seven', vibeDimension: 'creative' },
      { id: 'c', text: 'Anlaşıldığını hissettiren sıcak ve dertleşmeli bir akış', trait: 'Güven veren ve içten bağ kuran', vibeDimension: 'cozy' },
      { id: 'd', text: '“Hadi haftaya şunu yapalım!” diye yeni bir plan çıkması', trait: 'Sohbeti aksiyona çevirmeyi seven', vibeDimension: 'adventurous' },
    ],
    revealNote: 'İyi bir buluşmanın ölçüsü masadan kalkarken yüzündeki gülümsemedir.',
  },
];

function generateDynamicIntersectionQuestions(
  p1: PlayerProfile,
  p2: PlayerProfile,
  excludeIds: Set<string>
): { question: QuizQuestion; ownerId: 'p1' | 'p2' | 'both' }[] {
  const p1Set = new Set(p1.interests);
  const p2Set = new Set(p2.interests);
  const shared = p1.interests.filter((id) => p2Set.has(id));
  const results: { question: QuizQuestion; ownerId: 'p1' | 'p2' | 'both' }[] = [];

  // 1. Check cross-interest blueprints matching (p1 interest, p2 interest) or shared pair
  const matchingBlueprints = shuffleArray(INTERSECTION_BLUEPRINTS).filter((bp) => {
    if (excludeIds.has(bp.id)) return false;
    const [a, b] = bp.pair;
    const p1HasA = p1Set.has(a);
    const p2HasB = p2Set.has(b);
    const p1HasB = p1Set.has(b);
    const p2HasA = p2Set.has(a);
    return (p1HasA && p2HasB) || (p1HasB && p2HasA);
  });

  for (const bp of matchingBlueprints.slice(0, 3)) {
    results.push({
      question: withShuffledOptions({
        id: bp.id,
        interest: bp.pair[0],
        mode: bp.mode,
        tier: bp.tier,
        prompt: bp.prompt,
        options: bp.options,
        correctOptionId: bp.correctOptionId,
        revealNote: bp.revealNote,
      }),
      ownerId: 'both',
    });
  }

  // 2. Always synthesize a warm, relatable bridge question referencing their exact shared/bridging interests
  const primaryInterest = shared[0] ?? p1.interests[0];
  const secondaryInterest =
    p2.interests.find((i) => i !== primaryInterest) ?? p2.interests[0];
  const labelA = getInterestLabel(primaryInterest);
  const labelB = getInterestLabel(secondaryInterest);
  const dynId = `dyn-${primaryInterest}-${secondaryInterest}`;

  if (!excludeIds.has(dynId)) {
    const isSame = primaryInterest === secondaryInterest;
    const dynamicPrompt = isSame
      ? `İkiniz de ${labelA} seviyorsunuz! Birlikte ${labelA} temalı bir hafta sonu yapsanız hangisi daha sizlik olurdu?`
      : `${labelA} ve ${labelB} ikilisini bir cumartesi akşamında buluştursanız ortaya nasıl bir plan çıkardı?`;

    results.push({
      question: withShuffledOptions({
        id: dynId,
        interest: primaryInterest,
        mode: 'scenario',
        tier: 'deep',
        prompt: dynamicPrompt,
        options: [
          {
            id: 'a',
            text: isSame
              ? 'Güzel bir kahve alıp üzerine keyifle sohbet etmek'
              : `${labelA} havasında oturup ${labelB} üzerine sohbet etmek`,
            trait: 'Keyifli sohbeti ve samimiyeti seven',
            vibeDimension: 'cozy',
          },
          {
            id: 'b',
            text: isSame
              ? 'Hiç plan yapmadan spontane bir yere atlamak'
              : `${labelA} ile ${labelB} arasında sürpriz bir rota uydurmak`,
            trait: 'Doğaçlama ve tatlı sürprizlere açık',
            vibeDimension: 'creative',
          },
          {
            id: 'c',
            text: isSame
              ? 'Şehirdeki en iyi yeri araştırıp nokta atışı gitmek'
              : 'İkisini de güzelce planlayıp hakkını vermek',
            trait: 'Zevkli ve özenli planlar yapan',
            vibeDimension: 'analytical',
          },
          {
            id: 'd',
            text: isSame
              ? 'Daha önce hiç denemediğimiz hareketli bir etkinlik seçmek'
              : 'Alışılmışın dışında eğlenceli bir deneyim denemek',
            trait: 'Yerinde duramayan enerjik ruh',
            vibeDimension: 'adventurous',
          },
        ],
        revealNote: `Bu soru ${p1.nickname} ve ${p2.nickname}’in ortak seçtiği ilgi alanlarına göre sıcak bir hafta sonu hayali için üretildi.`,
      }),
      ownerId: 'both',
    });
  }

  return results;
}

export function getInterestLabel(id: InterestId): string {
  return (
    INTERESTS.find((i) => i.id === id)?.label ??
    QUESTION_THEMES.find((t) => t.id === id)?.label ??
    id
  );
}

export function selectMatchQuestions(
  p1: PlayerProfile,
  p2: PlayerProfile,
  excludeIds: Set<string>,
  totalCount = 10,
  extraGroundedQuestions: QuizQuestion[] = []
): { question: QuizQuestion; forInterestOwner: 'you' | 'opponent' | 'both' }[] {
  const p1Set = new Set(p1.interests);
  const p2Set = new Set(p2.interests);

  const shared = p1.interests.filter((id) => p2Set.has(id));
  const p1Only = p1.interests.filter((id) => !p2Set.has(id));
  const p2Only = p2.interests.filter((id) => !p1Set.has(id));

  const usedInThisMatch = new Set<string>();
  const quickPicked: { question: QuizQuestion; ownerId: 'p1' | 'p2' | 'both' }[] = [];
  const deepPicked: { question: QuizQuestion; ownerId: 'p1' | 'p2' | 'both' }[] = [];

  // 0a. Themed rounds: one "İlk Buluşma" scenario in every match, plus a "Şehir Efsaneleri"
  //     question when we have a legend for this city (Gemini may also supply one below).
  const pickThemed = (pool: QuizQuestion[]) => {
    const fresh = pool.filter((q) => !excludeIds.has(q.id) && !usedInThisMatch.has(q.id));
    const candidates = fresh.length > 0 ? fresh : pool.filter((q) => !usedInThisMatch.has(q.id));
    if (candidates.length === 0) return;
    const chosen = withShuffledOptions(candidates[Math.floor(Math.random() * candidates.length)]);
    usedInThisMatch.add(chosen.id);
    (chosen.tier === 'quick' ? quickPicked : deepPicked).push({ question: chosen, ownerId: 'both' });
  };
  pickThemed(FIRST_DATE_QUESTIONS);
  const cityKey = normalizeCityKey(p1.city.name);
  const hasGroundedLore = extraGroundedQuestions.some((q) => q.interest === 'citylore');
  if (!hasGroundedLore) {
    pickThemed(CITY_LORE_QUESTIONS.filter((q) => q.cityKey === cityKey));
  }

  // 0b. Seed live Google Search grounded questions (city + interests)
  for (const gq of extraGroundedQuestions) {
    if (usedInThisMatch.has(gq.id) || excludeIds.has(gq.id)) continue;
    const ownerId: 'p1' | 'p2' | 'both' =
      p1Set.has(gq.interest) && p2Set.has(gq.interest)
        ? 'both'
        : p1Set.has(gq.interest)
          ? 'p1'
          : p2Set.has(gq.interest)
            ? 'p2'
            : 'both';
    if (gq.tier === 'quick' && quickPicked.length < 1) {
      usedInThisMatch.add(gq.id);
      quickPicked.push({ question: withShuffledOptions(gq), ownerId });
    } else if (gq.tier === 'deep' && deepPicked.length < 3) {
      usedInThisMatch.add(gq.id);
      deepPicked.push({ question: withShuffledOptions(gq), ownerId });
    }
  }

  // 1. Seed dynamic intersection questions generated specifically for p1 & p2
  const intersectionItems = generateDynamicIntersectionQuestions(p1, p2, excludeIds);
  for (const item of intersectionItems) {
    if (usedInThisMatch.has(item.question.id)) continue;
    if (item.question.tier === 'quick' && quickPicked.length < 2) {
      usedInThisMatch.add(item.question.id);
      quickPicked.push(item);
    } else if (item.question.tier === 'deep' && deepPicked.length < 5) {
      usedInThisMatch.add(item.question.id);
      deepPicked.push(item);
    }
  }

  const pickFromBank = (
    interestPool: InterestId[],
    preferredModes: QuizQuestion['mode'][],
    desiredTier: QuestionTier,
    ownerId: 'p1' | 'p2' | 'both'
  ): boolean => {
    const filterPool = (
      poolInterests: InterestId[] | null,
      tierMatch: boolean,
      allowExcluded: boolean
    ) =>
      QUESTION_BANK.filter((q) => {
        if (usedInThisMatch.has(q.id)) return false;
        if (!allowExcluded && excludeIds.has(q.id)) return false;
        if (poolInterests && !poolInterests.includes(q.interest)) return false;
        if (tierMatch && q.tier !== desiredTier) return false;
        return true;
      });

    let candidates = filterPool(interestPool, true, false);
    if (candidates.length === 0) candidates = filterPool(interestPool, false, false);
    if (candidates.length === 0) candidates = filterPool([...p1.interests, ...p2.interests], true, false);
    if (candidates.length === 0) candidates = filterPool(null, true, false);
    if (candidates.length === 0) candidates = filterPool(null, false, false);
    if (candidates.length === 0) candidates = filterPool(null, true, true);
    if (candidates.length === 0) candidates = filterPool(null, false, true);
    if (candidates.length === 0) return false;

    const modeMatched = candidates.filter((q) => preferredModes.includes(q.mode));
    const finalPool = modeMatched.length > 0 ? modeMatched : candidates;
    const chosen = withShuffledOptions(finalPool[Math.floor(Math.random() * finalPool.length)]);
    usedInThisMatch.add(chosen.id);

    if (desiredTier === 'quick') {
      quickPicked.push({ question: chosen, ownerId });
    } else {
      deepPicked.push({ question: chosen, ownerId });
    }
    return true;
  };

  // Fill first 3 slots with 'quick' (10s) questions
  const quickPlan: Array<{ pool: InterestId[]; modes: QuizQuestion['mode'][]; owner: 'p1' | 'p2' | 'both' }> = [
    { pool: shared.length > 0 ? shared : p1.interests, modes: ['scenario', 'taste'], owner: shared.length > 0 ? 'both' : 'p1' },
    { pool: p2Only.length > 0 ? p2Only : p2.interests, modes: ['trivia'], owner: 'p2' },
    { pool: p1Only.length > 0 ? p1Only : p1.interests, modes: ['trivia'], owner: 'p1' },
  ];
  for (const step of quickPlan) {
    if (quickPicked.length >= 3) break;
    pickFromBank(step.pool, step.modes, 'quick', step.owner);
  }

  // Fill remaining 7 slots with 'deep' (20s) questions
  const deepPlan: Array<{ pool: InterestId[]; modes: QuizQuestion['mode'][]; owner: 'p1' | 'p2' | 'both' }> = [
    { pool: shared.length > 0 ? shared : p2.interests, modes: ['taste', 'scenario'], owner: shared.length > 0 ? 'both' : 'p2' },
    { pool: p2.interests, modes: ['trivia'], owner: 'p2' },
    { pool: p1.interests, modes: ['trivia'], owner: 'p1' },
    { pool: p2.interests, modes: ['taste', 'scenario'], owner: 'p2' },
    { pool: p1.interests, modes: ['taste', 'scenario'], owner: 'p1' },
    { pool: shared.length > 0 ? shared : [...p1.interests, ...p2.interests], modes: ['trivia'], owner: 'both' },
    { pool: [...p1.interests, ...p2.interests], modes: ['scenario', 'taste'], owner: 'both' },
  ];
  for (const step of deepPlan) {
    if (deepPicked.length >= totalCount - 3) break;
    pickFromBank(step.pool, step.modes, 'deep', step.owner);
  }

  // Ensure exact order: 3 quick rounds (10s), then 7 deep rounds (20s)
  const combined = [...quickPicked.slice(0, 3), ...deepPicked.slice(0, totalCount - 3)].slice(0, totalCount);

  return combined.map((item) => ({
    question: item.question,
    forInterestOwner: item.ownerId === 'p1' ? 'you' : item.ownerId === 'p2' ? 'opponent' : 'both',
  }));
}

export function buildPracticeProfiles(): PlayerProfile[] {
  return [
    {
      id: 'prac-deniz',
      nickname: 'Deniz',
      gender: 'female',
      city: DEFAULT_CITY,
      avatarColor: '#2EC4B6',
      avatar: 'hero:ayisigi',
      interests: ['science', 'cinema', 'books', 'food'],
      level: 7,
      paceStyle: 'thoughtful',
      stats: { matchCount: 6, bestHarmony: 84, avgHarmony: 76, friendCount: 3 },
    },
    {
      id: 'prac-ada',
      nickname: 'Ada',
      gender: 'female',
      city: DEFAULT_CITY,
      avatarColor: '#EC4899',
      avatar: 'hero:kivilcim',
      interests: ['cinema', 'science', 'travel', 'tech'],
      level: 8,
      paceStyle: 'fast',
      stats: { matchCount: 11, bestHarmony: 92, avgHarmony: 81, friendCount: 5 },
    },
    {
      id: 'prac-ekin',
      nickname: 'Ekin',
      gender: 'female',
      city: DEFAULT_CITY,
      avatarColor: '#EAB308',
      avatar: 'hero:masalprensesi',
      interests: ['travel', 'food', 'music', 'books'],
      level: 5,
      paceStyle: 'balanced',
      stats: { matchCount: 3, bestHarmony: 74, avgHarmony: 68, friendCount: 1 },
    },
    {
      id: 'prac-selin',
      nickname: 'Selin',
      gender: 'female',
      city: DEFAULT_CITY,
      avatarColor: '#8B5CF6',
      avatar: 'hero:guldiken',
      interests: ['music', 'cinema', 'food', 'sports'],
      level: 3,
      paceStyle: 'balanced',
      stats: { matchCount: 2, bestHarmony: 67, avgHarmony: 63, friendCount: 1 },
    },
    {
      id: 'prac-mert',
      nickname: 'Mert',
      gender: 'male',
      city: DEFAULT_CITY,
      avatarColor: '#F46036',
      avatar: 'hero:simsek',
      interests: ['tech', 'music', 'sports', 'cinema'],
      level: 5,
      paceStyle: 'fast',
      stats: { matchCount: 5, bestHarmony: 81, avgHarmony: 72, friendCount: 2 },
    },
    {
      id: 'prac-can',
      nickname: 'Can',
      gender: 'male',
      city: DEFAULT_CITY,
      avatarColor: '#3B82F6',
      avatar: 'hero:gecebekcisi',
      interests: ['science', 'books', 'tech', 'travel'],
      level: 8,
      paceStyle: 'thoughtful',
      stats: { matchCount: 12, bestHarmony: 94, avgHarmony: 83, friendCount: 6 },
    },
    {
      id: 'prac-kerem',
      nickname: 'Kerem',
      gender: 'male',
      city: DEFAULT_CITY,
      avatarColor: '#2EC4B6',
      avatar: 'hero:sakaci',
      interests: ['sports', 'tech', 'food', 'travel'],
      level: 3,
      paceStyle: 'balanced',
      stats: { matchCount: 2, bestHarmony: 69, avgHarmony: 64, friendCount: 1 },
    },
  ];
}
