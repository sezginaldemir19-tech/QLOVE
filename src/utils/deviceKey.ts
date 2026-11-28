// A random secret that stays on this device and proves to the server that this device owns
// the player's profile id (ids are visible to opponents, so they can't be the proof).
const STORAGE_KEY = 'qlove_device_secret_v1';

let memoryFallback: string | null = null;

function newSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getDeviceSecret(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && /^[a-f0-9]{64}$/.test(existing)) return existing;
    const fresh = newSecret();
    localStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    // Private mode / storage blocked: keep it for this session only
    memoryFallback ??= newSecret();
    return memoryFallback;
  }
}
