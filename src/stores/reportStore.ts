import type { AppStateStatus } from 'react-native';
import { create } from 'zustand';

import { SAMPLE_REPORTS } from '@/data/sampleReports';
import { sendRealtimeReport } from '@/services/realtimeClient';
import {
  readCachedReports,
  readPendingOutbox,
  writeCachedReports,
  writePendingOutbox,
} from '@/services/reportCache';
import type {
  RealtimeStatus,
  Report,
  ReportCategory,
  ReportDraft,
  ReportGroup,
} from '@/types/report';

const MAX_STORED_REPORTS = 50;

function mergeReports(incoming: Report[], base: Report[]): Report[] {
  const byId = new Map<string, Report>();
  for (const item of incoming) byId.set(item.id, item);
  for (const item of base) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values()).slice(0, MAX_STORED_REPORTS);
}

interface ReportState {
  reports: Report[];
  filteredReports: Report[];
  revision: number;
  bootstrapped: boolean;

  searchQuery: string;
  selectedCategory: ReportCategory | 'all';
  selectedGroup: ReportGroup | 'all';
  isFiltering: boolean;
  filterSource: 'local' | 'remote' | 'fallback';

  isOnline: boolean;
  simulatedOffline: boolean;
  appState: AppStateStatus;
  lastBackgroundAt: number | null;
  connectionStatus: RealtimeStatus;
  lastEventAt: number | null;
  lastSyncAt: number | null;
  pendingOutbox: Report[];
  liveNotice: string | null;

  bootstrapReports: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: ReportCategory | 'all') => void;
  setSelectedGroup: (group: ReportGroup | 'all') => void;
  resetFilters: () => void;
  setFiltering: (filtering: boolean) => void;
  commitFilteredReports: (
    reports: Report[],
    source: 'local' | 'remote' | 'fallback',
  ) => void;

  setOnline: (online: boolean) => void;
  toggleSimulatedOffline: () => void;
  setAppState: (next: AppStateStatus) => void;
  setConnectionStatus: (status: RealtimeStatus) => void;
  receiveRealtimeReport: (report: Report) => void;
  submitReport: (draft: ReportDraft) => { queued: boolean; report: Report };
  flushOutbox: () => number;
  setLiveNotice: (message: string | null) => void;
}

export const useReportStore = create<ReportState>()((set, get) => ({
  reports: SAMPLE_REPORTS,
  filteredReports: SAMPLE_REPORTS,
  revision: 0,
  bootstrapped: false,

  searchQuery: '',
  selectedCategory: 'all',
  selectedGroup: 'all',
  isFiltering: false,
  filterSource: 'local',

  isOnline: true,
  simulatedOffline: false,
  appState: 'active',
  lastBackgroundAt: null,
  connectionStatus: 'idle',
  lastEventAt: null,
  lastSyncAt: null,
  pendingOutbox: [],
  liveNotice: null,

  bootstrapReports: async () => {
    if (get().bootstrapped) return;
    set({ bootstrapped: true });

    const [cached, outbox] = await Promise.all([readCachedReports(), readPendingOutbox()]);
    const merged = mergeReports(outbox, cached ?? SAMPLE_REPORTS);
    set((state) => ({
      reports: merged,
      filteredReports: merged,
      pendingOutbox: outbox,
      revision: state.revision + 1,
    }));
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setSelectedCategory: (selectedCategory) =>
    set((state) => ({
      selectedCategory: state.selectedCategory === selectedCategory ? 'all' : selectedCategory,
    })),

  setSelectedGroup: (selectedGroup) =>
    set((state) => ({
      selectedGroup: state.selectedGroup === selectedGroup ? 'all' : selectedGroup,
      selectedCategory: 'all',
    })),

  resetFilters: () =>
    set({ searchQuery: '', selectedCategory: 'all', selectedGroup: 'all' }),

  setFiltering: (isFiltering) => set({ isFiltering }),

  commitFilteredReports: (filteredReports, filterSource) =>
    set({ filteredReports, filterSource, isFiltering: false }),

  setOnline: (isOnline) => set({ isOnline }),

  toggleSimulatedOffline: () =>
    set((state) => ({
      simulatedOffline: !state.simulatedOffline,
      liveNotice: !state.simulatedOffline
        ? 'Simulasi offline aktif. Data memakai cache lokal.'
        : 'Simulasi offline dimatikan. Mencoba sinkronisasi ulang…',
    })),

  setAppState: (next) =>
    set((state) => ({
      appState: next,
      lastBackgroundAt:
        next === 'background' || next === 'inactive' ? Date.now() : state.lastBackgroundAt,
    })),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  receiveRealtimeReport: (report) => {
    const normalized: Report = { ...report, pendingSync: false };
    const existing = get().reports;
    const updated = mergeReports([normalized], existing);
    set((state) => ({
      reports: updated,
      revision: state.revision + 1,
      lastEventAt: Date.now(),
      liveNotice: `Pembaruan real-time: ${normalized.title}`,
    }));
    void writeCachedReports(updated);
  },

  submitReport: (draft) => {
    const state = get();
    const effectiveOnline = state.isOnline && !state.simulatedOffline;
    const baseReport: Report = {
      id: `user-${Date.now()}`,
      title: draft.title.trim(),
      category: draft.category,
      description: draft.description.trim(),
      latitude: draft.latitude,
      longitude: draft.longitude,
      reportedAt: new Date().toISOString(),
      isSample: false,
      pendingSync: true,
    };

    const sent = sendRealtimeReport(baseReport, effectiveOnline);
    const saved: Report = { ...baseReport, pendingSync: !sent };
    const nextReports = mergeReports([saved], state.reports);
    const nextOutbox = sent ? state.pendingOutbox : [saved, ...state.pendingOutbox];

    set((prev) => ({
      reports: nextReports,
      pendingOutbox: nextOutbox,
      revision: prev.revision + 1,
      lastSyncAt: sent ? Date.now() : prev.lastSyncAt,
      liveNotice: sent
        ? 'Laporan terkirim lewat stream real-time.'
        : 'Offline: laporan disimpan di antrean & akan dikirim saat koneksi pulih.',
    }));

    void writeCachedReports(nextReports);
    if (!sent) void writePendingOutbox(nextOutbox);
    return { queued: !sent, report: saved };
  },

  flushOutbox: () => {
    const state = get();
    const effectiveOnline = state.isOnline && !state.simulatedOffline;
    if (!effectiveOnline || state.pendingOutbox.length === 0) return 0;

    const remaining: Report[] = [];
    const syncedIds = new Set<string>();

    for (const item of state.pendingOutbox) {
      if (sendRealtimeReport(item, true)) {
        syncedIds.add(item.id);
      } else {
        remaining.push(item);
      }
    }

    if (syncedIds.size === 0) return 0;

    const nextReports = state.reports.map((report) =>
      syncedIds.has(report.id) ? { ...report, pendingSync: false } : report,
    );

    set((prev) => ({
      reports: nextReports,
      pendingOutbox: remaining,
      revision: prev.revision + 1,
      lastSyncAt: Date.now(),
      liveNotice: `${syncedIds.size} laporan offline berhasil disinkronkan.`,
    }));

    void writeCachedReports(nextReports);
    void writePendingOutbox(remaining);
    return syncedIds.size;
  },

  setLiveNotice: (liveNotice) => set({ liveNotice }),
}));

export const selectEffectiveOnline = (s: ReportState) => s.isOnline && !s.simulatedOffline;
