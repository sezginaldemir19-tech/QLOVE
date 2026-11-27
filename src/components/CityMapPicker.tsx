/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { MapPin, Search, Sparkles } from 'lucide-react';
import { normalizeCityKey } from '../shared/questionBank';
import type { CityLocation } from '../shared/types';

export const PRESET_CITIES: CityLocation[] = [
  { name: 'İstanbul', normalizedKey: 'istanbul', lat: 41.0082, lng: 28.9784 },
  { name: 'Ankara', normalizedKey: 'ankara', lat: 39.9334, lng: 32.8597 },
  { name: 'İzmir', normalizedKey: 'izmir', lat: 38.4237, lng: 27.1428 },
  { name: 'Bursa', normalizedKey: 'bursa', lat: 40.1885, lng: 29.061 },
  { name: 'Antalya', normalizedKey: 'antalya', lat: 36.8969, lng: 30.7133 },
  { name: 'Eskişehir', normalizedKey: 'eskisehir', lat: 39.7767, lng: 30.5206 },
];

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('Quota')
  );
}

interface MapsProviderProps {
  children: React.ReactNode;
}

export const MapsProvider: React.FC<MapsProviderProps> = ({ children }) => {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const [apiKey, setApiKey] = useState<string>(envKey);
  const [checkedServer, setCheckedServer] = useState<boolean>(Boolean(envKey));

  useEffect(() => {
    if (envKey) return;
    let active = true;
    fetch('/api/maps-config')
      .then((res) => (res.ok ? res.json() : { apiKey: '' }))
      .then((data: { apiKey?: string }) => {
        if (!active) return;
        if (data.apiKey) setApiKey(data.apiKey);
        setCheckedServer(true);
      })
      .catch(() => {
        if (active) setCheckedServer(true);
      });
    return () => {
      active = false;
    };
  }, [envKey]);

  if (!apiKey) {
    // Render children cleanly even before key loads so UI never freezes
    return <>{checkedServer ? children : children}</>;
  }

  return (
    <APIProvider apiKey={apiKey} language="tr" region="TR">
      {children}
    </APIProvider>
  );
};

function useAutocompleteCitySuggestions(inputString: string) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = inputString.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      setIsLoading(true);
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        includedPrimaryTypes: ['locality', 'administrative_area_level_1'],
        sessionToken: sessionTokenRef.current ?? undefined,
      })
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res?.suggestions ?? []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setSuggestions([]);
          setIsLoading(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, inputString]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  return { placesLib, suggestions, isLoading, resetSession };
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
    if (!map) return;
    if (activeSpot) {
      map.panTo({ lat: activeSpot.lat, lng: activeSpot.lng });
      if ((map.getZoom() ?? 10) < 13) {
        map.setZoom(14);
      }
      return;
    }
    if (spots && spots.length > 1 && typeof google !== 'undefined' && google.maps?.LatLngBounds) {
      const bounds = new google.maps.LatLngBounds();
      for (const s of spots) {
        bounds.extend({ lat: s.lat, lng: s.lng });
      }
      map.fitBounds(bounds, 44);
      return;
    }
    map.panTo({ lat: city.lat, lng: city.lng });
  }, [map, city.lat, city.lng, spots, activeSpot]);

  return null;
}

interface CityMapPickerProps {
  selectedCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
}

export const CityMapPicker: React.FC<CityMapPickerProps> = ({
  selectedCity,
  onSelectCity,
}) => {
  const status = useApiLoadingStatus();
  const [query, setQuery] = useState('');
  const [mapsUnavailable, setMapsUnavailable] = useState(false);
  const { placesLib, suggestions, isLoading, resetSession } = useAutocompleteCitySuggestions(query);

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      setMapsUnavailable(true);
    } else if (status === APILoadingStatus.FAILED) {
      setMapsUnavailable(true);
    }
  }, [status]);

  const handlePickSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'addressComponents'],
        });

        const components = place.addressComponents ?? [];
        const adminArea =
          components.find((c) => c.types.includes('administrative_area_level_1'))?.longText ??
          components.find((c) => c.types.includes('locality'))?.longText ??
          place.displayName ??
          suggestion.placePrediction.text.text.split(',')[0];

        const cleanName = (adminArea || selectedCity.name).trim();
        const loc = place.location;
        if (loc) {
          onSelectCity({
            name: cleanName,
            normalizedKey: normalizeCityKey(cleanName),
            placeId: place.id,
            lat: loc.lat(),
            lng: loc.lng(),
          });
        }
        setQuery('');
        resetSession();
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    },
    [placesLib, onSelectCity, resetSession, selectedCity.name]
  );

  const canRenderMap =
    !mapsUnavailable &&
    status !== APILoadingStatus.NOT_LOADED &&
    typeof google !== 'undefined' &&
    Boolean(google.maps);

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

      {/* Places API New City Search Input */}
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
              suggestions.map((sug, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => void handlePickSuggestion(sug)}
                    className="w-full text-left px-4 py-2.5 text-xs sm:text-sm text-slate-200 hover:bg-[#2EC4B6]/15 hover:text-white flex items-center gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#2EC4B6] shrink-0" aria-hidden="true" />
                    <span className="truncate">{sug.placePrediction?.text.text}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Quick Major City Chips */}
      <div className="flex flex-wrap gap-2">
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

      {/* Interactive Google Map */}
      <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0F1115] h-44 relative">
        {canRenderMap ? (
          <GoogleMap
            defaultCenter={{ lat: selectedCity.lat, lng: selectedCity.lng }}
            defaultZoom={10}
            mapId="DEMO_MAP_ID"
            gestureHandling="cooperative"
            disableDefaultUI
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraSync city={selectedCity} />
            <AdvancedMarker
              position={{ lat: selectedCity.lat, lng: selectedCity.lng }}
              title={selectedCity.name}
            >
              <Pin background="#F46036" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
            </AdvancedMarker>
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-4">
            <MapPin className="w-6 h-6 text-[#2EC4B6] mb-1.5" aria-hidden="true" />
            <div className="text-sm font-semibold text-slate-200">{selectedCity.name}</div>
            <div className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              {selectedCity.lat.toFixed(2)}, {selectedCity.lng.toFixed(2)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

type SpotCategoryId = 'cafe' | 'restaurant' | 'park' | 'museum';

const SPOT_CATEGORIES: {
  id: SpotCategoryId;
  label: string;
  primaryType: string;
  queryText: string;
}[] = [
  { id: 'cafe', label: 'Kahve', primaryType: 'cafe', queryText: 'popüler kahve dükkanı kafe' },
  { id: 'restaurant', label: 'Bistro & Yemek', primaryType: 'restaurant', queryText: 'samimi bistro restoran' },
  { id: 'park', label: 'Park & Yürüyüş', primaryType: 'park', queryText: 'güzel park sahil yürüyüş' },
  { id: 'museum', label: 'Kültür & Sanat', primaryType: 'museum', queryText: 'müze sanat galerisi' },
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
  const status = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const [category, setCategory] = useState<SpotCategoryId>('cafe');
  const [spots, setSpots] = useState<DiscoveredPlaceSpot[]>([]);
  const [searching, setSearching] = useState(false);
  const [spotError, setSpotError] = useState<string | null>(null);
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const autoTriggeredKeyRef = useRef<string | null>(null);

  const canRenderMap =
    status !== APILoadingStatus.NOT_LOADED &&
    status !== APILoadingStatus.FAILED &&
    status !== APILoadingStatus.AUTH_FAILURE &&
    typeof google !== 'undefined' &&
    Boolean(google.maps);

  useEffect(() => {
    setSpots([]);
    setActiveSpotId(null);
    setSpotError(null);
    autoTriggeredKeyRef.current = null;
  }, [city.normalizedKey]);

  const mapPlaceResults = useCallback(
    (places: google.maps.places.Place[] | undefined): DiscoveredPlaceSpot[] => {
      const found: DiscoveredPlaceSpot[] = [];
      for (let i = 0; i < (places?.length ?? 0); i++) {
        const p = places![i];
        if (!p.location || !p.displayName) continue;
        found.push({
          id: p.id || `spot-${i}-${p.displayName}`,
          name: p.displayName,
          address: p.formattedAddress ?? city.name,
          lat: p.location.lat(),
          lng: p.location.lng(),
          rating: typeof p.rating === 'number' ? p.rating : undefined,
          uri: p.googleMapsURI ?? undefined,
        });
      }
      return found;
    },
    [city.name]
  );

  const handleFindSpots = useCallback(
    async (targetCatId: SpotCategoryId = category) => {
      const cat = SPOT_CATEGORIES.find((c) => c.id === targetCatId) ?? SPOT_CATEGORIES[0];
      setCategory(targetCatId);
      setSearching(true);
      setSpotError(null);

      try {
        let found: DiscoveredPlaceSpot[] = [];
        let quotaHit = false;

        // 1. Try Maps JS Places SDK when available
        if (placesLib?.Place) {
          try {
            const nearbyReq: google.maps.places.SearchNearbyRequest = {
              fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI', 'rating'],
              locationRestriction: {
                center: { lat: city.lat, lng: city.lng },
                radius: 10000,
              },
              includedPrimaryTypes: [cat.primaryType],
              maxResultCount: 4,
              language: 'tr',
              region: 'tr',
            };
            if (placesLib.SearchNearbyRankPreference?.POPULARITY) {
              nearbyReq.rankPreference = placesLib.SearchNearbyRankPreference.POPULARITY;
            }
            const nearbyRes = await placesLib.Place.searchNearby(nearbyReq);
            found = mapPlaceResults(nearbyRes?.places).slice(0, 3);
          } catch (nearbyErr) {
            if (isQuotaError(nearbyErr)) {
              quotaHit = true;
            }
          }

          if (found.length === 0 && !quotaHit) {
            try {
              const textRes = await placesLib.Place.searchByText({
                textQuery: `${city.name} ${cat.queryText}`,
                fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI', 'rating'],
                locationBias: { lat: city.lat, lng: city.lng },
                maxResultCount: 4,
                language: 'tr',
                region: 'tr',
              });
              found = mapPlaceResults(textRes?.places).slice(0, 3);
            } catch (textErr) {
              if (isQuotaError(textErr)) {
                quotaHit = true;
              }
            }
          }
        }

        // 2. Fallback to server-side Places API (New) proxy (/api/places/suggest)
        if (found.length === 0 && !quotaHit) {
          const res = await fetch('/api/places/suggest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              cityName: city.name,
              lat: city.lat,
              lng: city.lng,
              category: cat.id,
            }),
          });
          const payload = (await res.json()) as {
            places?: DiscoveredPlaceSpot[];
            quotaExceeded?: boolean;
            error?: string;
          };
          if (res.status === 429 || payload.quotaExceeded) {
            quotaHit = true;
          } else if (Array.isArray(payload.places)) {
            found = payload.places.slice(0, 3);
          }
        }

        if (quotaHit) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSpotError('Google Haritalar günlük arama kotasına ulaşıldı.');
          return;
        }

        setSpots(found);
        setActiveSpotId(found[0]?.id ?? null);
        if (found.length === 0) {
          setSpotError(`${city.name} çevresinde bu kategoride mekan bulunamadı; başka bir kategori dene.`);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSpotError('Google Haritalar günlük arama kotasına ulaşıldı.');
        } else {
          console.warn('Places search error:', err);
          setSpotError('Mekan önerileri şu an yüklenemedi. Tekrar deneyebilirsin.');
        }
      } finally {
        setSearching(false);
      }
    },
    [placesLib, category, city.lat, city.lng, city.name, mapPlaceResults]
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
            <span>{searching ? 'Mekan Aranıyor...' : 'Mekan Öner'}</span>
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

      <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0F1115] h-48 relative">
        {canRenderMap ? (
          <GoogleMap
            defaultCenter={{ lat: city.lat, lng: city.lng }}
            defaultZoom={11}
            mapId="DEMO_MAP_ID"
            gestureHandling="cooperative"
            disableDefaultUI
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraSync city={city} spots={spots} activeSpot={activeSpot} />
            {spots.length === 0 ? (
              <AdvancedMarker position={{ lat: city.lat, lng: city.lng }} title={city.name}>
                <Pin background="#2EC4B6" borderColor="#FFFFFF" glyphColor="#0F1115" />
              </AdvancedMarker>
            ) : (
              spots.map((spot) => {
                const isSelected = spot.id === activeSpotId;
                return (
                  <AdvancedMarker
                    key={spot.id}
                    ref={isSelected ? markerRef : undefined}
                    position={{ lat: spot.lat, lng: spot.lng }}
                    title={spot.name}
                    onClick={() => setActiveSpotId(spot.id)}
                  >
                    <Pin
                      background={isSelected ? '#F46036' : '#2EC4B6'}
                      borderColor="#FFFFFF"
                      glyphColor="#FFFFFF"
                    />
                  </AdvancedMarker>
                );
              })
            )}
            {activeSpot && marker && (
              <InfoWindow anchor={marker} onCloseClick={() => setActiveSpotId(null)}>
                <div className="text-xs text-slate-900 max-w-[200px]">
                  <div className="font-bold">{activeSpot.name}</div>
                  {activeSpot.rating && (
                    <div className="text-amber-700 font-semibold mt-0.5">
                      ★ {activeSpot.rating.toFixed(1)}
                    </div>
                  )}
                  <div className="text-slate-600 mt-0.5">{activeSpot.address}</div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
            {city.name} harita önizlemesi
          </div>
        )}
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
              <div className="flex items-start justify-between gap-1.5">
                <div className="font-semibold truncate">{spot.name}</div>
                {spot.rating && (
                  <span className="font-mono-tabular text-[11px] text-amber-300 shrink-0">
                    ★ {spot.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <div className="text-slate-400 truncate mt-0.5">{spot.address}</div>
              {spot.uri && (
                <a
                  href={spot.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-block mt-1.5 text-[#2EC4B6] hover:underline font-medium"
                >
                  Google Haritalar’da Aç
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
