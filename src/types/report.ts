export type ReportGroup = 'bencana' | 'infrastruktur';

export type ReportCategory =
  | 'flood'
  | 'landslide'
  | 'fire'
  | 'emergency'
  | 'road'
  | 'bridge'
  | 'facility';

export interface Report {
  id: string;
  title: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  /** Waktu laporan dalam ISO 8601. */
  reportedAt: string;
  /** true bila data demonstrasi, bukan laporan warga sungguhan. */
  isSample: boolean;
  /** true bila laporan dibuat saat offline dan masih menunggu sinkronisasi. */
  pendingSync?: boolean;
}

export interface ReportDraft {
  title: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
}

export interface ReportFilterCriteria {
  query: string;
  category: ReportCategory | 'all';
  group: ReportGroup | 'all';
  /** Naik setiap daftar laporan berubah agar hasil filter ikut terbarui. */
  revision: number;
}

export type RealtimeStatus =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'demo'
  | 'reconnecting'
  | 'background'
  | 'offline';

export interface ReportWithDistance extends Report {
  /** Jarak lurus dari titik pengguna (meter), null bila titik pengguna belum ada. */
  distanceM: number | null;
}
