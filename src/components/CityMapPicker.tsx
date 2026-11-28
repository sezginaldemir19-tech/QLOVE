import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, Search, Sparkles } from 'lucide-react';
import { normalizeCityKey } from '../shared/questionBank';
import type { CityLocation } from '../shared/types';

// Free, key-less map stack: standard OpenStreetMap tiles (darkened with a CSS filter, see
// .qlove-dark-map in index.css), city search + meetup spots proxied through our own server
// (/api/geo/search, /api/places/suggest). OSM attribution is required by its licence.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> katkıcıları';

export const PRESET_CITIES: CityLocation[] = [
  { name: 'İstanbul', normalizedKey: 'istanbul', lat: 41.0082, lng: 28.9784 },
  { name: 'Ankara', normalizedKey: 'ankara', lat: 39.9334, lng: 32.8597 },
  { name: 'İzmir', normalizedKey: 'izmir', lat: 38.4237, lng: 27.1428 },
  { name: 'Bursa', normalizedKey: 'bursa', lat: 40.1885, lng: 29.061 },
  { name: 'Antalya', normalizedKey: 'antalya', lat: 36.8969, lng: 30.7133 },
  { name: 'Eskişehir', normalizedKey: 'eskisehir', lat: 39.7767, lng: 30.5206 },
];

interface CitySuggestion {
  id: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
  countryCode?: string;
}

// Finds the player's city from the device location (browser asks for permission first).
function useLocateCity(onFound: (s: CitySuggestion) => void) {
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setLocateError('Tarayıcın konum özelliğini desteklemiyor; şehrini aşağıdan arayabilirsin.');
      return;
    }
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`/api/geo/reverse?lat=${latitude}&lng=${longitude}`);
          const data = (await res.json()) as { result?: CitySuggestion | null };
          if (data.result) onFound(data.result);
          else setLocateError('Konumundan şehir bulunamadı; şehrini aşağıdan arayabilirsin.');
        } catch {
          setLocateError('Konumundan şehir bulunamadı; şehrini aşağıdan arayabilirsin.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setLocateError(
          err.code === err.PERMISSION_DENIED
            ? 'Konum izni verilmedi; şehrini aşağıdan arayabilirsin.'
            : 'Konum alınamadı; şehrini aşağıdan arayabilirsin.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
    );
  }, [onFound]);

  return { locate, locating, locateError };
}

function useCitySuggestions(inputString: string, near: { lat: number; lng: number }) {
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const trimmed = inputString.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    // Generous debounce: the free OSM geocoder asks for at most ~1 request per second.
    const timer = setTimeout(() => {
      setIsLoading(true);
      // Results are ranked by distance from the player's current city.
      fetch(
        `/api/geo/search?q=${encodeURIComponent(trimmed)}&lat=${near.lat.toFixed(2)}&lng=${near.lng.toFixed(2)}`
      )
        .then((res) => (res.ok ? res.json() : { results: [] }))
        .then((data: { results?: CitySuggestion[] }) => {
          if (cancelled) return;
          setSuggestions(Array.isArray(data.results) ? data.results : []);
          setIsLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setSuggestions([]);
          setIsLoading(false);
        });
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputString]);

  const reset = useCallback(() => setSuggestions([]), []);
  return { suggestions, isLoading, reset };
}

function MapCameraSync({
  city,
  spots,
  activeSpot,
}: {
  city: CityLocation;
  spots?: { lat: number; lng: number }[];
  activeSpot?: { lat: number; lng: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (activeSpot) {
      map.flyTo([activeSpot.lat, activeSpot.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
      return;
    }
    if (spots && spots.length > 1) {
      map.fitBounds(
        spots.map((s) => [s.lat, s.lng] as [number, number]),
        { padding: [36, 36], maxZoom: 15 }
      );
      return;
    }
    map.setView([city.lat, city.lng], map.getZoom());
  }, [map, city.lat, city.lng, spots, activeSpot]);

  return null;
}

const DarkMap: React.FC<{
  center: { lat: number; lng: number };
  zoom: number;
  children: React.ReactNode;
}> = ({ center, zoom, children }) => (
  <MapContainer
    center={[center.lat, center.lng]}
    zoom={zoom}
    scrollWheelZoom={false}
    zoomControl={false}
    className="qlove-dark-map"
    style={{ width: '100%', height: '100%', background: '#0F1115' }}
  >
    <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
    {children}
  </MapContainer>
);

interface CityMapPickerProps {
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  /** Ask for the device location once on mount (first-time setup). */
  autoLocate?: boolean;
  /** Smaller map for the profile setup screen. */
  compact?: boolean;
}

export const CityMapPicker: React.FC<CityMapPickerProps> = ({
  selectedCity,
  onSelectCity,
  autoLocate = false,
  compact = false,
}) => {
  const [query, setQuery] = useState('');
  const { suggestions, isLoading, reset } = useCitySuggestions(query, selectedCity);
  const [locatedLabel, setLocatedLabel] = useState<string | null>(null);

  const handleLocated = useCallback(
    (found: CitySuggestion) => {
      onSelectCity({
        name: found.name,
        normalizedKey: normalizeCityKey(found.name),
        placeId: found.id,
        lat: found.lat,
        lng: found.lng,
      });
      setLocatedLabel(found.label);
    },
    [onSelectCity]
  );
  const { locate, locating, locateError } = useLocateCity(handleLocated);

  const autoLocatedRef = useRef(false);
  useEffect(() => {
    if (!autoLocate || autoLocatedRef.current) return;
    autoLocatedRef.current = true;
    locate();
  }, [autoLocate, locate]);

  const handlePickSuggestion = useCallback(
    (suggestion: CitySuggestion) => {
      const cleanName = (suggestion.name || selectedCity.name).trim();
      onSelectCity({
        name: cleanName,
        normalizedKey: normalizeCityKey(cleanName),
        placeId: suggestion.id,
        lat: suggestion.lat,
        lng: suggestion.lng,
      });
      setLocatedLabel(null);
      setQuery('');
      reset();
    },
    [onSelectCity, reset, selectedCity.name]
  );

  return (
    <div className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-slate-200 inline-flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-[#2EC4B6]" aria-hidden="true" />
          <span>Şehrin</span>
        </span>
        <span className="text-xs text-slate-400">
          Eşleşmeler aynı şehirdeki oyuncularla yapılır
        </span>
      </div>

      {/* City search (OpenStreetMap / Nominatim via server) */}
      <div className="relative">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Şehir ara (seçili: ${selectedCity.name})...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0F1115] border border-white/12 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#2EC4B6] transition-colors"
          />
        </div>

        {(suggestions.length > 0 || isLoading) && (
          <ul className="absolute z-20 left-0 right-0 mt-1.5 bg-[#14171E] border border-white/15 rounded-xl overflow-hidden shadow-xl max-h-52 overflow-y-auto">
            {isLoading && suggestions.length === 0 ? (
              <li className="px-4 py-2.5 text-xs text-slate-400">Şehir aranıyor...</li>
            ) : (
              suggestions.map((sug) => (
                <li key={sug.id}>
                  <button
                    type="button"
                    onClick={() => handlePickSuggestion(sug)}
                    className="w-full text-left px-4 py-2.5 text-xs sm:text-sm text-slate-200 hover:bg-[#2EC4B6]/15 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#2EC4B6] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      <span className="font-semibold">{sug.name}</span>
                      <span className="text-slate-400"> · {sug.label}</span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Use my location + Quick Major City Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={locating}
          onClick={locate}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#2EC4B6]/50 bg-[#2EC4B6]/10 text-[#2EC4B6] hover:bg-[#2EC4B6]/20 transition-colors cursor-pointer disabled:opacity-60"
        >
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{locating ? 'Konum bulunuyor...' : 'Konumumu kullan'}</span>
        </button>
        {PRESET_CITIES.map((city) => {
          const active = city.normalizedKey === selectedCity.normalizedKey;
          return (
            <button
              key={city.normalizedKey}
              type="button"
              onClick={() => {
                setQuery('');
                onSelectCity(city);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2EC4B6]/16 border-[#2EC4B6] text-white'
                  : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>

      {locatedLabel && !locateError && (
        <p className="text-xs text-[#2EC4B6]">
          Konumun: {locatedLabel} · {selectedCity.name} oyuncularıyla eşleşeceksin
        </p>
      )}
      {locateError && <p className="text-xs text-amber-300">{locateError}</p>}

      {/* Interactive OpenStreetMap (isolate keeps Leaflet's z-indexes below dropdowns) */}
      <div
        className={`isolate rounded-xl overflow-hidden border border-white/10 bg-[#0F1115] relative ${
          compact ? 'h-28' : 'h-44'
        }`}
      >
        <DarkMap center={selectedCity} zoom={10}>
          <MapCameraSync city={selectedCity} />
          <CircleMarker
            center={[selectedCity.lat, selectedCity.lng]}
            radius={9}
            pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: '#F46036', fillOpacity: 1 }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              {selectedCity.name}
            </Tooltip>
          </CircleMarker>
        </DarkMap>
      </div>
    </div>
  );
};

type SpotCategoryId = 'cafe' | 'restaurant' | 'park' | 'museum';

const SPOT_CATEGORIES: { id: SpotCategoryId; label: string }[] = [
  { id: 'cafe', label: 'Kahve' },
  { id: 'restaurant', label: 'Bistro & Yemek' },
  { id: 'park', label: 'Park & Yürüyüş' },
  { id: 'museum', label: 'Kültür & Sanat' },
];

interface CityMeetupMapProps {
  city: CityLocation;
  opponentName: string;
  enableSpotSearch?: boolean;
  autoSearch?: boolean;
}

interface DiscoveredPlaceSpot {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number;
  uri?: string;
}

export const CityMeetupMap: React.FC<CityMeetupMapProps> = ({
  city,
  opponentName,
  enableSpotSearch = true,
  autoSearch = false,
}) => {
  const [category, setCategory] = useState<SpotCategoryId>('cafe');
  const [spots, setSpots] = useState<DiscoveredPlaceSpot[]>([]);
  const [searching, setSearching] = useState(false);
  const [spotError, setSpotError] = useState<string | null>(null);
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const autoTriggeredKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setSpots([]);
    setActiveSpotId(null);
    setSpotError(null);
    autoTriggeredKeyRef.current = null;
  }, [city.normalizedKey]);

  const handleFindSpots = useCallback(
    async (targetCatId: SpotCategoryId = category) => {
      setCategory(targetCatId);
      setSearching(true);
      setSpotError(null);

      try {
        const res = await fetch('/api/places/suggest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cityName: city.name,
            lat: city.lat,
            lng: city.lng,
            category: targetCatId,
          }),
        });
        const payload = (await res.json()) as { places?: DiscoveredPlaceSpot[]; error?: string };
        const found = Array.isArray(payload.places) ? payload.places.slice(0, 3) : [];

        setSpots(found);
        setActiveSpotId(found[0]?.id ?? null);
        if (!res.ok) {
          setSpotError(payload.error ?? 'Mekan önerileri şu an yüklenemedi. Tekrar deneyebilirsin.');
        } else if (found.length === 0) {
          setSpotError(`${city.name} çevresinde bu kategoride mekan bulunamadı; başka bir kategori dene.`);
        }
      } catch (err) {
        console.warn('Places search error:', err);
        setSpotError('Mekan önerileri şu an yüklenemedi. Tekrar deneyebilirsin.');
      } finally {
        setSearching(false);
      }
    },
    [category, city.lat, city.lng, city.name]
  );

  useEffect(() => {
    if (!autoSearch || !enableSpotSearch) return;
    const key = `${city.normalizedKey}::${opponentName}`;
    if (autoTriggeredKeyRef.current === key) return;
    autoTriggeredKeyRef.current = key;
    void handleFindSpots('cafe');
  }, [autoSearch, enableSpotSearch, city.normalizedKey, opponentName, handleFindSpots]);

  const activeSpot = spots.find((s) => s.id === activeSpotId) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-300 inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
          <span>
            Buluşma Şehri: <strong className="text-white">{city.name}</strong> · {opponentName}
          </span>
        </div>

        {enableSpotSearch && (
          <button
            type="button"
            disabled={searching}
            onClick={() => void handleFindSpots(category)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2EC4B6]/15 hover:bg-[#2EC4B6]/25 text-[#2EC4B6] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{searching ? 'Mekan Aranıyor...' : 'Başka Mekan Öner'}</span>
          </button>
        )}
      </div>

      {enableSpotSearch && (
        <div className="flex flex-wrap items-center gap-1.5">
          {SPOT_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={searching}
                onClick={() => void handleFindSpots(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                  active
                    ? 'bg-[#F46036]/16 border-[#F46036] text-white'
                    : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="isolate rounded-xl overflow-hidden border border-white/10 bg-[#0F1115] h-48 relative">
        <DarkMap center={city} zoom={11}>
          <MapCameraSync city={city} spots={spots} activeSpot={activeSpot} />
          {spots.length === 0 ? (
            <CircleMarker
              center={[city.lat, city.lng]}
              radius={9}
              pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: '#2EC4B6', fillOpacity: 1 }}
            >
              <Tooltip direction="top" offset={[0, -8]}>
                {city.name}
              </Tooltip>
            </CircleMarker>
          ) : (
            spots.map((spot) => {
              const isSelected = spot.id === activeSpotId;
              return (
                <CircleMarker
                  key={`${spot.id}-${isSelected ? 'on' : 'off'}`}
                  center={[spot.lat, spot.lng]}
                  radius={isSelected ? 10 : 7}
                  pathOptions={{
                    color: '#FFFFFF',
                    weight: 2,
                    fillColor: isSelected ? '#F46036' : '#2EC4B6',
                    fillOpacity: 1,
                  }}
                  eventHandlers={{ click: () => setActiveSpotId(spot.id) }}
                >
                  <Popup>
                    <div className="text-xs max-w-[200px]">
                      <div className="font-bold">{spot.name}</div>
                      <div className="text-slate-600 mt-0.5">{spot.address}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })
          )}
        </DarkMap>
      </div>

      {spotError && <p className="text-xs text-amber-300">{spotError}</p>}

      {searching && spots.length === 0 && (
        <p className="text-xs text-slate-400">
          {city.name} için buluşma mekanı önerileri yükleniyor...
        </p>
      )}

      {spots.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {spots.map((spot) => (
            <div
              key={spot.id}
              onClick={() => setActiveSpotId(spot.id)}
              className={`p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                spot.id === activeSpotId
                  ? 'bg-[#F46036]/12 border-[#F46036] text-white'
                  : 'bg-[#0F1115] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="font-semibold truncate">{spot.name}</div>
              <div className="text-slate-400 truncate mt-0.5">{spot.address}</div>
              {spot.uri && (
                <a
                  href={spot.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-block mt-1.5 text-[#2EC4B6] hover:underline font-medium"
                >
                  Haritada Aç
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
