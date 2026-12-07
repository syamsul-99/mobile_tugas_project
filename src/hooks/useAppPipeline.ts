import { useEffect, useRef } from 'react';
import { timer } from 'rxjs';

import { isStale } from '@/services/airQualityService';
import { createAppStateStream } from '@/services/appLifecycle';
import { createConnectivityStream, probeOnline } from '@/services/connectivity';
import { createRealtimeStream } from '@/services/realtimeClient';
import { useMonitoring } from '@/stores/monitoringStore';
import { selectEffectiveOnline, useReportStore } from '@/stores/reportStore';

const OFFLINE_REPROBE_MS = 12_000;

/**
 * Orkestrator pipeline global Minggu 11:
 * 1. Bootstrap cache & outbox offline.
 * 2. Pantau lifecycle AppState (jeda stream saat background, sinkronkan saat active).
 * 3. Pantau konektivitas & pulihkan koneksi secara bertahap.
 * 4. Hubungkan stream real-time (WebSocket / Demo) saat aktif & online.
 */
export function useAppPipeline(): void {
  const effectiveOnline = useReportStore(selectEffectiveOnline);
  const appState = useReportStore((s) => s.appState);

  const bootstrapReports = useReportStore((s) => s.bootstrapReports);
  const setOnline = useReportStore((s) => s.setOnline);
  const setAppState = useReportStore((s) => s.setAppState);
  const setConnectionStatus = useReportStore((s) => s.setConnectionStatus);
  const receiveRealtimeReport = useReportStore((s) => s.receiveRealtimeReport);
  const flushOutbox = useReportStore((s) => s.flushOutbox);
  const setLiveNotice = useReportStore((s) => s.setLiveNotice);

  const prevAppStateRef = useRef(appState);

  useEffect(() => {
    void bootstrapReports();
  }, [bootstrapReports]);

  useEffect(() => {
    const sub = createConnectivityStream().subscribe((online) => {
      setOnline(online);
    });
    return () => sub.unsubscribe();
  }, [setOnline]);

  useEffect(() => {
    const sub = createAppStateStream().subscribe((nextState) => {
      const prevState = prevAppStateRef.current;
      prevAppStateRef.current = nextState;
      setAppState(nextState);

      if (prevState !== 'active' && nextState === 'active') {
        void (async () => {
          const online = await probeOnline();
          setOnline(online);
          if (!online) return;

          const monitoring = useMonitoring.getState();
          if (monitoring.snapshot && isStale(monitoring.snapshot)) {
            void monitoring.refresh();
          }
          flushOutbox();
        })();
      }
    });
    return () => sub.unsubscribe();
  }, [flushOutbox, setAppState, setOnline]);

  // Saat offline di foreground, periksa pemulihan koneksi secara berkala tanpa polling agresif.
  useEffect(() => {
    if (effectiveOnline || appState !== 'active') return;
    const simulated = useReportStore.getState().simulatedOffline;
    if (simulated) return;

    const sub = timer(OFFLINE_REPROBE_MS, OFFLINE_REPROBE_MS).subscribe(() => {
      void probeOnline().then((online) => {
        if (online) setOnline(true);
      });
    });
    return () => sub.unsubscribe();
  }, [appState, effectiveOnline, setOnline]);

  useEffect(() => {
    if (appState !== 'active') {
      setConnectionStatus('background');
      return;
    }

    if (!effectiveOnline) {
      setConnectionStatus('offline');
      return;
    }

    const sub = createRealtimeStream().subscribe({
      next: (event) => {
        if (event.kind === 'status') {
          setConnectionStatus(event.status);
          if (event.status === 'live' || event.status === 'demo') {
            flushOutbox();
          }
        } else if (event.kind === 'report') {
          receiveRealtimeReport(event.report);
        } else if (event.kind === 'notice') {
          setLiveNotice(event.message);
        }
      },
      error: () => {
        setConnectionStatus('offline');
      },
    });

    return () => sub.unsubscribe();
  }, [
    appState,
    effectiveOnline,
    flushOutbox,
    receiveRealtimeReport,
    setConnectionStatus,
    setLiveNotice,
  ]);
}
