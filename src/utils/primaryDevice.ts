export const PRIMARY_DEVICE_LOCK_ID = 'primary_device';
const LOCAL_DEVICE_SECRET_KEY = 'gad_primary_pc_secret_v1';

export function isDevWorkspaceHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.startsWith('ais-dev-') ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  );
}

export function getLocalDeviceSecret(): string | null {
  try {
    return localStorage.getItem(LOCAL_DEVICE_SECRET_KEY);
  } catch {
    return null;
  }
}

export function getOrCreateLocalDeviceSecret(): string {
  const existing = getLocalDeviceSecret();
  if (existing && existing.length >= 32) {
    return existing;
  }

  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const generated = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    localStorage.setItem(LOCAL_DEVICE_SECRET_KEY, generated);
  } catch {
    // Ignore storage restriction
  }
  return generated;
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Primary Computer';
  const platform = navigator.platform || 'Desktop';
  return `${platform} (${window.location.hostname})`;
}
