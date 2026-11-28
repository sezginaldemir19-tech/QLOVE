// QLove's own cast of heroes and lovable villains (original designs — no existing comic
// characters). Each one is drawn as an SVG bust from these parameters (see heroAvatarSvg).
export type HeroSide = 'hero' | 'villain';

export interface HeroDef {
  id: string;
  name: string;
  tagline: string;
  side: HeroSide;
  skin: string;
  suit: string;
  accent: string;
  cape?: string;
  hair?: {
    style: 'spiky' | 'slick' | 'mohawk' | 'long' | 'flame' | 'ponytail' | 'bob' | 'wavy' | 'buns';
    color: string;
  };
  headgear?: 'cowl' | 'helmet' | 'hood' | 'crown' | 'tiara';
  headgearColor?: string;
  mask?: 'domino' | 'none';
  maskColor?: string;
  eyes: 'glow' | 'plain';
  eyeColor?: string;
  mouth: 'smile' | 'smirk' | 'grin' | 'neutral';
  brows: 'calm' | 'sly' | 'none';
  emblem: 'star' | 'bolt' | 'moon' | 'shield' | 'flame' | 'leaf' | 'wave' | 'diamond' | 'gear' | 'spark';
  extra?: 'monocle' | 'scar' | 'freckles';
  lashes?: boolean;
  lipColor?: string;
}

export const HEROES: HeroDef[] = [
  // ---- Heroes ----
  {
    id: 'gecebekcisi', name: 'Gece Bekçisi', tagline: 'Şehrin çatılarından sessizce izler', side: 'hero',
    skin: '#E8B48A', suit: '#1F2A44', accent: '#9FB4D8', cape: '#111827',
    headgear: 'cowl', headgearColor: '#1F2A44', eyes: 'glow', eyeColor: '#E6F1FF',
    mouth: 'neutral', brows: 'none', emblem: 'moon',
  },
  {
    id: 'simsek', name: 'Şimşek', tagline: 'Cevabı herkesten önce bilir', side: 'hero',
    skin: '#F1C7A1', suit: '#0F766E', accent: '#F59E0B', hair: { style: 'spiky', color: '#3B2416' },
    mask: 'domino', maskColor: '#F59E0B', eyes: 'glow', eyeColor: '#FFFFFF',
    mouth: 'smile', brows: 'calm', emblem: 'bolt',
  },
  {
    id: 'kozmik', name: 'Kozmik', tagline: 'Yıldızların arasında yolunu bulur', side: 'hero',
    skin: '#C98E66', suit: '#5B21B6', accent: '#FDE68A', cape: '#312E81',
    hair: { style: 'long', color: '#E5E7EB' }, mask: 'none', eyes: 'glow', eyeColor: '#C4B5FD',
    mouth: 'smile', brows: 'calm', emblem: 'star',
  },
  {
    id: 'demirkalkan', name: 'Demir Kalkan', tagline: 'Arkadaşlarını her zaman korur', side: 'hero',
    skin: '#D9A37C', suit: '#1E40AF', accent: '#E5E7EB',
    headgear: 'helmet', headgearColor: '#64748B', eyes: 'glow', eyeColor: '#7DD3FC',
    mouth: 'smile', brows: 'none', emblem: 'shield',
  },
  {
    id: 'anka', name: 'Anka', tagline: 'Her yenilgiden daha güçlü doğar', side: 'hero',
    skin: '#EDBB94', suit: '#B91C1C', accent: '#FBBF24', cape: '#7F1D1D',
    hair: { style: 'flame', color: '#F97316' }, mask: 'none', eyes: 'plain',
    mouth: 'smile', brows: 'calm', emblem: 'flame',
  },
  {
    id: 'ormanmuhafizi', name: 'Orman Muhafızı', tagline: 'Doğanın sesini duyar', side: 'hero',
    skin: '#8D5A3B', suit: '#166534', accent: '#BEF264', hair: { style: 'slick', color: '#1C1917' },
    mask: 'domino', maskColor: '#3F2A1E', eyes: 'glow', eyeColor: '#ECFCCB',
    mouth: 'smile', brows: 'calm', emblem: 'leaf',
  },
  {
    id: 'dalga', name: 'Dalga', tagline: 'Sakin ama durdurulamaz', side: 'hero',
    skin: '#F3D2B5', suit: '#0369A1', accent: '#67E8F9', hair: { style: 'long', color: '#0E7490' },
    mask: 'none', eyes: 'plain', mouth: 'smile', brows: 'calm', emblem: 'wave', extra: 'freckles',
  },
  {
    id: 'yildizkiz', name: 'Yıldız Kız', tagline: 'Gülüşüyle ortamı aydınlatır', side: 'hero',
    skin: '#F5CBA7', suit: '#DB2777', accent: '#FDF2F8', cape: '#9D174D',
    hair: { style: 'ponytail', color: '#7C2D12' }, mask: 'domino', maskColor: '#FDF2F8',
    eyes: 'glow', eyeColor: '#831843', mouth: 'smile', brows: 'calm', emblem: 'star', lashes: true,
  },
  {
    id: 'masalprensesi', name: 'Masal Prensesi', tagline: 'Kalbi temiz, cesareti büyük', side: 'hero',
    skin: '#F6D5C3', suit: '#7C3AED', accent: '#FDE68A', cape: '#4C1D95',
    hair: { style: 'wavy', color: '#5B2C1A' }, headgear: 'tiara', headgearColor: '#FCD34D',
    mask: 'none', eyes: 'plain', mouth: 'smile', brows: 'calm', emblem: 'star',
    lashes: true, lipColor: '#BE185D',
  },
  {
    id: 'ayisigi', name: 'Ay Işığı', tagline: 'Karanlıkta yolunu herkese gösterir', side: 'hero',
    skin: '#C68B65', suit: '#1E3A8A', accent: '#E0E7FF', cape: '#172554',
    hair: { style: 'bob', color: '#E5E7EB' }, mask: 'none', eyes: 'glow', eyeColor: '#E0E7FF',
    mouth: 'smile', brows: 'calm', emblem: 'moon', lashes: true, lipColor: '#9D174D',
  },
  {
    id: 'ruzgar', name: 'Rüzgâr', tagline: 'Özgür, hızlı ve hep yolda', side: 'hero',
    skin: '#8D5A3B', suit: '#0F766E', accent: '#FDE68A', hair: { style: 'ponytail', color: '#111827' },
    mask: 'domino', maskColor: '#FDE68A', eyes: 'glow', eyeColor: '#FFFFFF',
    mouth: 'smile', brows: 'calm', emblem: 'wave', lashes: true,
  },
  // ---- Lovable villains ----
  {
    id: 'sakaci', name: 'Şakacı', tagline: 'Kaosu sever, en çok da kendi şakalarına güler', side: 'villain',
    skin: '#F0C9A8', suit: '#EA580C', accent: '#14B8A6', hair: { style: 'mohawk', color: '#D946EF' },
    mask: 'domino', maskColor: '#14B8A6', eyes: 'glow', eyeColor: '#FEF08A',
    mouth: 'grin', brows: 'sly', emblem: 'diamond',
  },
  {
    id: 'doktorduman', name: 'Doktor Duman', tagline: 'Her planın bir B planı vardır', side: 'villain',
    skin: '#C4A484', suit: '#374151', accent: '#84CC16', cape: '#1F2937',
    headgear: 'hood', headgearColor: '#1F2937', eyes: 'glow', eyeColor: '#A3E635',
    mouth: 'smirk', brows: 'sly', emblem: 'spark',
  },
  {
    id: 'buzgolgesi', name: 'Buz Gölgesi', tagline: 'Soğuk görünür, sıcak bir kalbi vardır', side: 'villain',
    skin: '#E7D3C7', suit: '#1E3A8A', accent: '#BAE6FD', cape: '#0C4A6E',
    hair: { style: 'long', color: '#F8FAFC' }, headgear: 'crown', headgearColor: '#BAE6FD',
    mask: 'none', eyes: 'glow', eyeColor: '#7DD3FC', mouth: 'smirk', brows: 'sly', emblem: 'diamond',
    lashes: true, lipColor: '#1E3A8A',
  },
  {
    id: 'kivilcim', name: 'Kıvılcım', tagline: 'Kaosun en tatlı hâli; şakası hiç bitmez', side: 'villain',
    skin: '#F3D3C0', suit: '#6D28D9', accent: '#34D399', hair: { style: 'buns', color: '#F472B6' },
    mask: 'domino', maskColor: '#34D399', eyes: 'glow', eyeColor: '#FFFFFF',
    mouth: 'grin', brows: 'sly', emblem: 'diamond', lashes: true,
  },
  {
    id: 'guldiken', name: 'Gül Diken', tagline: 'Güzel ama dikenli', side: 'villain',
    skin: '#E8B896', suit: '#881337', accent: '#FB7185', cape: '#4C0519',
    hair: { style: 'bob', color: '#7F1D1D' }, mask: 'none', eyes: 'plain',
    mouth: 'smirk', brows: 'sly', emblem: 'flame', lashes: true, lipColor: '#9F1239',
  },
  {
    id: 'karatilki', name: 'Kara Tilki', tagline: 'Kurnaz, hızlı ve hep bir adım önde', side: 'villain',
    skin: '#E2B08B', suit: '#18181B', accent: '#F97316', hair: { style: 'slick', color: '#C2410C' },
    mask: 'domino', maskColor: '#09090B', eyes: 'glow', eyeColor: '#FDBA74',
    mouth: 'smirk', brows: 'sly', emblem: 'spark',
  },
  {
    id: 'saatustasi', name: 'Saat Ustası', tagline: 'Zamanı asla kaçırmaz', side: 'villain',
    skin: '#D6A57E', suit: '#78350F', accent: '#FCD34D', hair: { style: 'slick', color: '#57534E' },
    mask: 'none', eyes: 'plain', mouth: 'smirk', brows: 'sly', emblem: 'gear', extra: 'monocle',
  },
  {
    id: 'kumfirtinasi', name: 'Kum Fırtınası', tagline: 'Geldiği yerde iz bırakır', side: 'villain',
    skin: '#A97452', suit: '#A16207', accent: '#FEF3C7', cape: '#713F12',
    headgear: 'helmet', headgearColor: '#CA8A04', eyes: 'glow', eyeColor: '#FEF3C7',
    mouth: 'neutral', brows: 'none', emblem: 'wave',
  },
  {
    id: 'golge', name: 'Gölge', tagline: 'Karanlıkta en iyi şakaları o yapar', side: 'villain',
    skin: '#9CA3AF', suit: '#0B0B10', accent: '#EF4444', cape: '#000000',
    headgear: 'cowl', headgearColor: '#0B0B10', eyes: 'glow', eyeColor: '#F87171',
    mouth: 'grin', brows: 'none', emblem: 'moon',
  },
  {
    id: 'yilanci', name: 'Yılancı', tagline: 'Tatlı dilli ama dikkatli ol', side: 'villain',
    skin: '#E9C1A0', suit: '#14532D', accent: '#FACC15', hair: { style: 'slick', color: '#065F46' },
    mask: 'none', eyes: 'glow', eyeColor: '#FDE047', mouth: 'smirk', brows: 'sly', emblem: 'wave', extra: 'scar',
  },
];

export function getHero(id: string): HeroDef | undefined {
  return HEROES.find((h) => h.id === id);
}
