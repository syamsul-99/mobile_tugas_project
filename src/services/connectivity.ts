import { Platform } from 'react-native';
import { Observable, distinctUntilChanged } from 'rxjs';

const PROBE_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=-6.9175&longitude=107.6191&current=us_aqi';
const PROBE_TIMEOUT_MS = 4_000;

/** Uji keterjangkauan jaringan tanpa menambah dependensi native baru. */
export async function probeOnline(timeoutMs = PROBE_TIMEOUT_MS): Promise<boolean> {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(PROBE_URL, { method: 'HEAD', signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Stream status jaringan dari browser events (di Web) dan perubahan hasil probe.
 * Native tetap mengandalkan probe saat bootstrap, foreground resume, dan sinyal error API/WS.
 */
export function createConnectivityStream(): Observable<boolean> {
  return new Observable<boolean>((subscriber) => {
    let active = true;

    const emit = (online: boolean) => {
      if (active) subscriber.next(online);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      emit(typeof navigator === 'undefined' ? true : navigator.onLine);
      const onOnline = () => emit(true);
      const onOffline = () => emit(false);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        active = false;
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }

    void probeOnline().then(emit);
    return () => {
      active = false;
    };
  }).pipe(distinctUntilChanged());
}
