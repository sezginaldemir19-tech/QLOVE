// Free, key-less geo services built on OpenStreetMap:
//  - City search:    Nominatim  (https://nominatim.org/release-docs/latest/api/Search/)
//  - Meetup spots:   Nominatim special phrases ([cafe], [park]…) in a box around the city
// It is community-run, so we identify ourselves, cache aggressively and keep
// requests to ~1 per second as its usage policy asks.

import { normalizeCityKey } from '../src/shared/questionBank.ts';

const USER_AGENT ='QLove/0.1 (city quiz game; self-hosted)';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const NOMINATIM_MIN_INTERVAL_MS = 1100;

export interface CitySearchResult {
  id: string;
  name: string; // matchmaking area: province (il) in Türkiye, the city abroad
  label: string; // human readable context (district, country)
  lat: number;
  lng: number;
  countryCode: string; // ISO alpha-2, e.g. TR, DE
}

export interface MeetupSpot {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  uri?: string;
}

export type SpotCategory = 'cafe' | 'restaurant' | 'park' | 'museum';

const cache = new Map<string, { at: number; value: unknown }>();

function getCached<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;
  return undefined;
}

function setCached(key: string, value: unknown) {
  if (cache.size > 500) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

// Serialize Nominatim calls so we never exceed its 1 req/s policy.
let nominatimChain: Promise<unknown> = Promise.resolve();
let lastNominatimAt = 0;
function throttledNominatim<T>(fn: () => Promise<T>): Promise<T> {
  const run = nominatimChain.then(async () => {
    const wait = lastNominatimAt + NOMINATIM_MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastNominatimAt = Date.now();
    return fn();
  });
  nominatimChain = run.catch(() => undefined);
  return run;
}

type NominatimItem = {
  place_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
  address?: Record<string, string>;
};

type PlaceCandidate = {
  id: string;
  lat: number;
  lng: number;
  // Matchmaking area: the province (il) in Türkiye, the city itself elsewhere.
  area: string;
  place: string; // matched place name (district, town, neighbourhood…)
  district: string; // ilçe / borough, when known
  country: string;
  countryCode: string; // ISO alpha-2, upper case
  type: string;
  importance: number; // 0..1 (Nominatim only; Photon gives none)
};

// Country names in Turkish regardless of which service answered ("Almanya", not "Deutschland").
const countryNamesTr = new Intl.DisplayNames(['tr'], { type: 'region' });
function countryNameTr(code: string, fallback: string): string {
  try {
    return (code && countryNamesTr.of(code)) || fallback;
  } catch {
    return fallback;
  }
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

// In Türkiye players are grouped by province (il) — "Bodrum" plays with all of Muğla.
// Abroad, provinces/states are far too large (Île-de-France, Bavaria…), so the city is the area.
function pickArea(
  countryCode: string,
  parts: { province?: string; state?: string; city?: string; town?: string; village?: string; name?: string }
): string {
  const v = (s?: string) => (s ?? '').trim();
  if (countryCode === 'TR') return v(parts.province) || v(parts.state) || v(parts.city) || v(parts.name);
  return v(parts.city) || v(parts.town) || v(parts.village) || v(parts.name) || v(parts.state);
}

// Photon (komoot) does prefix/as-you-type matching, which Nominatim cannot.
async function photonCandidates(q: string, near?: GeoPoint): Promise<PlaceCandidate[]> {
  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', q);
  url.searchParams.set('limit', '15');
  if (near) {
    url.searchParams.set('lat', String(near.lat));
    url.searchParams.set('lon', String(near.lng));
  }
  for (const layer of ['state', 'city', 'county', 'district']) url.searchParams.append('layer', layer);
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  const json = (await res.json()) as {
    features?: {
      geometry?: { coordinates?: [number, number] };
      properties?: Record<string, string | number | undefined>;
    }[];
  };
  const out: PlaceCandidate[] = [];
  for (const f of json.features ?? []) {
    const p = f.properties ?? {};
    const [lng, lat] = f.geometry?.coordinates ?? [NaN, NaN];
    const type = String(p.type ?? '');
    const name = String(p.name ?? '').trim();
    const countryCode = String(p.countrycode ?? '').toUpperCase();
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !name || !countryCode) continue;
    // Outside Türkiye a "state" (Bavaria, California…) is not a city to play in.
    if (type === 'state' && countryCode !== 'TR') continue;
    const area = pickArea(countryCode, {
      province: type === 'state' ? name : String(p.state ?? ''),
      city: type === 'city' ? name : String(p.city ?? ''),
      name,
    });
    if (!area) continue;
    out.push({
      id: `ph-${p.osm_type ?? ''}${p.osm_id ?? `${lat},${lng}`}`,
      lat,
      lng,
      area,
      place: name,
      district: String(p.county ?? p.city ?? '').trim(),
      country: countryNameTr(countryCode, String(p.country ?? '').trim()),
      countryCode,
      type,
      importance: 0,
    });
  }
  return out;
}

function nominatimToCandidate(
  it: NominatimItem & { addresstype?: string; importance?: number }
): PlaceCandidate | null {
  const lat = Number(it.lat);
  const lng = Number(it.lon);
  const a = it.address ?? {};
  const countryCode = (a.country_code ?? '').toUpperCase();
  const area = pickArea(countryCode, {
    province: a.province,
    state: a.state,
    city: a.city,
    town: a.town,
    village: a.village,
    name: it.name,
  });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || area.length < 2 || !countryCode) return null;
  return {
    id: `osm-${it.place_id ?? `${lat},${lng}`}`,
    lat,
    lng,
    area,
    place: (it.name || '').trim(),
    district: (a.town || a.city_district || a.borough || a.suburb || a.county || '').trim(),
    country: countryNameTr(countryCode, (a.country ?? '').trim()),
    countryCode,
    type: it.addresstype ?? '',
    importance: typeof it.importance === 'number' ? it.importance : 0,
  };
}

async function nominatimCandidates(q: string): Promise<PlaceCandidate[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '15');
  url.searchParams.set('featureType', 'settlement');
  url.searchParams.set('accept-language', 'tr');
  const items = await throttledNominatim(async () => {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return (await res.json()) as (NominatimItem & { addresstype?: string })[];
  });
  return items.map((it) => nominatimToCandidate(it)).filter((c): c is PlaceCandidate => c !== null);
}

function toResult(c: PlaceCandidate, isAreaItself: boolean): CitySearchResult {
  const district = c.district && c.district !== c.place && c.district !== c.area ? c.district : '';
  const local = isAreaItself
    ? c.countryCode === 'TR'
      ? 'il merkezi'
      : 'şehir merkezi'
    : [c.place, district].filter(Boolean).join(', ');
  // Abroad, show the country so "Paris · Fransa" and "Paris · ABD" are distinguishable.
  const label = c.countryCode === 'TR' || !c.country ? local : `${local} · ${c.country}`;
  return {
    id: c.id,
    name: c.area.slice(0, 60),
    label: label.slice(0, 80),
    lat: c.lat,
    lng: c.lng,
    countryCode: c.countryCode,
  };
}

const DEFAULT_SEARCH_ORIGIN: GeoPoint = { lat: 41.0082, lng: 28.9784 }; // İstanbul

export async function searchCities(query: string, near?: GeoPoint): Promise<CitySearchResult[]> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const origin = near ?? DEFAULT_SEARCH_ORIGIN;
  // Bias ~100 km buckets so nearby players share cache entries.
  const cacheKey = `city::${q.toLocaleLowerCase('tr')}::${origin.lat.toFixed(0)},${origin.lng.toFixed(0)}`;
  const cached = getCached<CitySearchResult[]>(cacheKey);
  if (cached) return cached;

  // Photon answers half-typed names ("Izm", "Berl"); Nominatim is better on full district
  // names ("Kadıköy" → İstanbul). Ask both and merge; either one failing is fine.
  const [photon, nominatim] = await Promise.allSettled([
    photonCandidates(q, origin),
    nominatimCandidates(q),
  ]);
  const candidates = [
    ...(photon.status === 'fulfilled' ? photon.value : []),
    ...(nominatim.status === 'fulfilled' ? nominatim.value : []),
  ];
  if (photon.status === 'rejected' && nominatim.status === 'rejected') {
    throw new Error('City search providers unavailable');
  }

  const wanted = normalizeCityKey(q);
  const best = new Map<string, CitySearchResult & { rank: number }>();
  for (const c of candidates) {
    const placeKey = normalizeCityKey(c.place);
    const areaKey = normalizeCityKey(c.area);
    if (!areaKey) continue;
    // Both services also return fuzzy matches (e.g. "Bodrum" → a village near Anamur).
    // Keep only places whose own name or area actually starts with what was typed.
    const matchesPlace = placeKey.startsWith(wanted);
    const matchesArea = areaKey.startsWith(wanted);
    if (!matchesPlace && !matchesArea) continue;

    const isAreaItself = placeKey === areaKey || ['state', 'province'].includes(c.type);
    const result = toResult(c, isAreaItself);
    const dedupeKey = isAreaItself
      ? `${c.countryCode}|${areaKey}`
      : `${c.countryCode}|${areaKey}|${placeKey}`;

    // Lower is better. The main signal is distance from where the player is (or last chose),
    // so "Izm" from Türkiye means İzmir, while "Paris" from Berlin means Paris, France.
    // Then: the city/province itself beats its districts, well-known places (Nominatim
    // importance) beat villages, and an exact name beats a prefix.
    const km = distanceKm(origin.lat, origin.lng, c.lat, c.lng);
    const rank =
      Math.min(km / 300, 10) +
      (isAreaItself && matchesArea ? 0 : 3) +
      (['village', 'hamlet', 'neighbourhood', 'quarter'].includes(c.type) ? 2 : 0) +
      (placeKey === wanted ? 0 : 1) -
      c.importance * 4 +
      // A province's "state" point sits at its geographic centroid (often in the
      // countryside); prefer the city-centre point of the same place for the map.
      (c.type === 'state' ? 0.5 : 0);

    const previous = best.get(dedupeKey);
    if (previous && previous.rank <= rank) continue;
    best.set(dedupeKey, { ...result, rank });
  }

  const results = [...best.values()]
    .sort((x, y) => x.rank - y.rank)
    .slice(0, 6)
    .map(({ rank: _rank, ...r }) => r);
  setCached(cacheKey, results);
  return results;
}

// "Which city am I in?" from device coordinates (used to preselect the player's city).
export async function reverseGeocodeCity(lat: number, lng: number): Promise<CitySearchResult | null> {
  const cacheKey = `rev::${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = getCached<CitySearchResult | null>(cacheKey);
  if (cached !== undefined) return cached;

  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(lat));
  url.searchParams.set('lon', String(lng));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('zoom', '10'); // city level
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('accept-language', 'tr');
  const item = await throttledNominatim(async () => {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Nominatim reverse ${res.status}`);
    return (await res.json()) as NominatimItem & { addresstype?: string; error?: string };
  });
  if (!item || item.error) return null;

  const c = nominatimToCandidate(item);
  if (!c) return null;
  // Keep the device's own position for the map; the area decides who you play with.
  const result = toResult({ ...c, lat, lng }, normalizeCityKey(c.place) === normalizeCityKey(c.area));
  setCached(cacheKey, result);
  return result;
}

// Nominatim "special phrases" ([cafe], [park], …) restricted to a box around the city
// centre return real, named places quickly. (Public Overpass servers proved too slow
// and unreliable to depend on.)
const CATEGORY_PHRASES: Record<SpotCategory, string[]> = {
  cafe: ['[cafe]'],
  restaurant: ['[restaurant]'],
  park: ['[park]'],
  museum: ['[museum]', '[gallery]'],
};

type NominatimPlace = NominatimItem & {
  osm_type?: string;
  osm_id?: number;
  importance?: number;
  extratags?: Record<string, string> | null;
};

function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

// OSM has no ratings; well-mapped places (website, hours, wikidata…) tend to be the
// better-known ones, so rank by that and prefer places closer to the centre.
function prominence(p: NominatimPlace): number {
  const tags = p.extratags ?? {};
  let score = Object.keys(tags).length + (p.importance ?? 0) * 20;
  if (tags.wikidata || tags.wikipedia) score += 10;
  if (tags.website || tags['contact:website']) score += 4;
  if (tags.opening_hours) score += 2;
  return score;
}

async function nominatimPlaces(phrase: string, lat: number, lng: number): Promise<NominatimPlace[]> {
  const d = 0.06; // ~6 km box around the centre
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', phrase);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '40');
  url.searchParams.set('viewbox', `${lng - d},${lat + d},${lng + d},${lat - d}`);
  url.searchParams.set('bounded', '1');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('extratags', '1');
  url.searchParams.set('accept-language', 'tr');
  return throttledNominatim(async () => {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`Nominatim ${res.status}`);
    return (await res.json()) as NominatimPlace[];
  });
}

export async function suggestMeetupSpots(
  cityName: string,
  lat: number,
  lng: number,
  category: SpotCategory
): Promise<MeetupSpot[]> {
  const cacheKey = `spots::${category}::${lat.toFixed(3)},${lng.toFixed(3)}`;
  let pool = getCached<MeetupSpot[]>(cacheKey);

  if (!pool) {
    const raw: NominatimPlace[] = [];
    for (const phrase of CATEGORY_PHRASES[category]) {
      raw.push(...(await nominatimPlaces(phrase, lat, lng)));
    }

    const seen = new Set<string>();
    pool = raw
      .map((p): (MeetupSpot & { score: number }) | null => {
        const pLat = Number(p.lat);
        const pLng = Number(p.lon);
        const name = (p.name ?? '').trim();
        if (name.length < 2 || !Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
        const id = `${p.osm_type ?? 'osm'}-${p.osm_id ?? `${pLat},${pLng}`}`;
        if (seen.has(id) || seen.has(name.toLocaleLowerCase('tr'))) return null;
        seen.add(id);
        seen.add(name.toLocaleLowerCase('tr'));
        const a = p.address ?? {};
        const km = distanceKm(lat, lng, pLat, pLng);
        const street = [a.road, a.house_number].filter(Boolean).join(' ');
        const area = a.suburb || a.quarter || a.neighbourhood || a.town || a.city_district || '';
        const address =
          [street, area].filter(Boolean).join(', ') || `${cityName} · merkeze ${km.toFixed(1)} km`;
        return {
          id,
          name: name.slice(0, 80),
          address: address.slice(0, 120),
          lat: pLat,
          lng: pLng,
          // Free deep link (no API key): opens the place in the user's maps app.
          uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${cityName}`)}`,
          score: prominence(p) - km * 1.5,
        };
      })
      .filter((s): s is MeetupSpot & { score: number } => s !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map(({ score: _score, ...spot }) => spot);

    setCached(cacheKey, pool);
  }

  // Rotate through the top places so "Başka Mekan Öner" gives fresh picks.
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}
