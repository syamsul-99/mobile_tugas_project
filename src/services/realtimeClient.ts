import { Observable, Subject, retry, timer } from 'rxjs';

import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import type { RealtimeStatus, Report, ReportCategory } from '@/types/report';

export type RealtimeEvent =
  | { kind: 'status'; status: RealtimeStatus }
  | { kind: 'report'; report: Report }
  | { kind: 'notice'; message: string };

const HEARTBEAT_MS = 25_000;
const DEMO_INTERVAL_MS = 25_000;
const MAX_RETRY_DELAY_MS = 15_000;

const VALID_CATEGORIES = new Set(Object.keys(REPORT_CATEGORIES));

/** Bus lokal untuk mode demo (saat EXPO_PUBLIC_REALTIME_WS_URL tidak dikonfigurasi). */
const demoBus$ = new Subject<Report>();

let activeSocket: WebSocket | null = null;

function isValidReport(raw: unknown): raw is Report {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.category === 'string' &&
    VALID_CATEGORIES.has(r.category) &&
    typeof r.description === 'string' &&
    typeof r.latitude === 'number' &&
    Number.isFinite(r.latitude) &&
    typeof r.longitude === 'number' &&
    Number.isFinite(r.longitude) &&
    typeof r.reportedAt === 'string'
  );
}

/** Parsing aman payload JSON dari WebSocket agar data korup tidak menjatuhkan UI. */
export function parseRealtimePayload(rawData: unknown): RealtimeEvent | null {
  if (typeof rawData !== 'string') return null;
  try {
    const parsed = JSON.parse(rawData) as Record<string, unknown>;
    if (parsed.type === 'pong' || parsed.type === 'heartbeat') return null;
    const candidate = parsed.payload ?? parsed;
    if (isValidReport(candidate)) {
      return { kind: 'report', report: { ...candidate, isSample: Boolean(candidate.isSample) } };
    }
    if (typeof parsed.message === 'string') {
      return { kind: 'notice', message: parsed.message };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Stream WebSocket nyata dengan heartbeat dan exponential backoff retry.
 * Socket selalu ditutup saat unsubscribe (unmount, offline, atau background).
 */
export function createWebSocketStream(wsUrl: string): Observable<RealtimeEvent> {
  return new Observable<RealtimeEvent>((subscriber) => {
    subscriber.next({ kind: 'status', status: 'connecting' });
    let closedByClient = false;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

    const socket = new WebSocket(wsUrl);
    activeSocket = socket;

    socket.onopen = () => {
      subscriber.next({ kind: 'status', status: 'live' });
      heartbeatTimer = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
        }
      }, HEARTBEAT_MS);
    };

    socket.onmessage = (event) => {
      const parsed = parseRealtimePayload(event.data);
      if (parsed) subscriber.next(parsed);
    };

    socket.onerror = () => {
      if (!closedByClient) {
        subscriber.next({ kind: 'status', status: 'reconnecting' });
      }
    };

    socket.onclose = () => {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (activeSocket === socket) activeSocket = null;
      if (!closedByClient) {
        subscriber.error(new Error('WebSocket disconnected'));
      }
    };

    return () => {
      closedByClient = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (activeSocket === socket) activeSocket = null;
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    };
  }).pipe(
    retry({
      delay: (_err, retryCount) => {
        const backoff = Math.min(1500 * Math.pow(2, retryCount - 1), MAX_RETRY_DELAY_MS);
        return timer(backoff);
      },
    }),
  );
}

const DEMO_LIVE_UPDATES: {
  title: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
}[] = [
  {
    title: 'Luapan selokan Jl. Buah Batu',
    category: 'flood',
    description: 'Pembaruan stream demo: debit air meningkat setelah hujan deras 20 menit.',
    latitude: -6.942,
    longitude: 107.628,
  },
  {
    title: 'Aspal amblas di Jl. Setiabudi',
    category: 'road',
    description: 'Pembaruan stream demo: penurunan badan jalan selebar 1,5 meter di lajur kiri.',
    latitude: -6.868,
    longitude: 107.595,
  },
  {
    title: 'Sensor asap terdeteksi area Cicadas',
    category: 'fire',
    description: 'Pembaruan stream demo: laporan warga terkait kepulan asap pekat di area padat.',
    latitude: -6.909,
    longitude: 107.643,
  },
];

/**
 * Fallback stream demo saat belum ada server WebSocket eksternal.
 * Seluruh pembaruan otomatis ditandai `isSample: true`.
 */
export function createDemoRealtimeStream(): Observable<RealtimeEvent> {
  return new Observable<RealtimeEvent>((subscriber) => {
    subscriber.next({ kind: 'status', status: 'demo' });
    let index = 0;

    const busSub = demoBus$.subscribe((report) => {
      subscriber.next({ kind: 'report', report });
    });

    const interval = setInterval(() => {
      const sample = DEMO_LIVE_UPDATES[index % DEMO_LIVE_UPDATES.length];
      index += 1;
      subscriber.next({
        kind: 'report',
        report: {
          id: `live-demo-${Date.now()}`,
          title: sample.title,
          category: sample.category,
          description: sample.description,
          latitude: sample.latitude,
          longitude: sample.longitude,
          reportedAt: new Date().toISOString(),
          isSample: true,
        },
      });
    }, DEMO_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      busSub.unsubscribe();
    };
  });
}

export function createRealtimeStream(
  wsUrl = process.env.EXPO_PUBLIC_REALTIME_WS_URL,
): Observable<RealtimeEvent> {
  return wsUrl ? createWebSocketStream(wsUrl) : createDemoRealtimeStream();
}

/**
 * Mengirim laporan baru lewat WebSocket aktif atau demo bus.
 * Mengembalikan true bila terkirim langsung, false bila harus masuk antrean offline.
 */
export function sendRealtimeReport(
  report: Report,
  isOnline: boolean,
  wsUrl = process.env.EXPO_PUBLIC_REALTIME_WS_URL,
): boolean {
  if (!isOnline) return false;

  if (wsUrl) {
    if (!activeSocket || activeSocket.readyState !== WebSocket.OPEN) return false;
    activeSocket.send(JSON.stringify({ type: 'report:new', payload: { ...report, pendingSync: false } }));
    return true;
  }

  demoBus$.next({ ...report, pendingSync: false });
  return true;
}
