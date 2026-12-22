# PLAN — UdaraWaspada (Topik B: Civic Pulse & Community Disaster Management, SDG 11)

Dokumen rencana dan pelacak milestone pengembangan Tugas Besar Mata Kuliah **Pemrograman Mobile** (Pertemuan 9 – 15).

## 1. Ringkasan Proyek

- **Topik**: Topik B — Civic Pulse & Community Disaster Management (**SDG 11: Sustainable Cities and Communities**)
- **Nama Aplikasi**: UdaraWaspada
- **Deskripsi**: Platform pemantauan kualitas udara/prakiraan hujan berbasis lokasi dan pelaporan infrastruktur kota rusak serta peringatan dini bencana berbasis komunitas (*crowdsourced disaster mitigation*).
- **Fitur Utama Topik B**:
  1. Peta Interaktif Laporan Warga (`react-native-maps` + fallback grid responsif di web)
  2. Penapisan Laporan Reaktif (`RxJS` `debounceTime`, `distinctUntilChanged`, `map`)
  3. Pengambilan Foto Laporan dengan Watermark Koordinat & Waktu *(direncanakan / tahap lanjutan)*
  4. Scoped Storage Document Vault (`expo-file-system`) *(direncanakan / tahap lanjutan)*
  5. Geofencing Area Rawan Bencana *(direncanakan / tahap lanjutan)*

## 2. Pembagian Peran Anggota Kelompok

| Peran | Area Fokus & Tanggung Jawab |
| :--- | :--- |
| **Anggota 1**: Lead System Architect & Security Engineer | Arsitektur Zustand UDF store & types, enkripsi/secure storage (`expo-secure-store`), Architect's Audit Protocol, konfigurasi EAS Build / standalone APK. |
| **Anggota 2**: Lead Frontend & Performance Specialist | UI deklaratif & Flexbox responsif (`useWindowDimensions`), animasi `react-native-reanimated` 60 FPS, `React.memo`/`useMemo`/`useCallback`, `SafeAreaProvider`, `KeyboardAvoidingView`, Skeleton Loaders, dan aksesibilitas. |
| **Anggota 3**: Lead Hardware & Spatial/Network Engineer | Integrasi peta & LBS (`react-native-maps`, `expo-location`), Haversine & geofencing, izin runtime & scoped storage (`expo-file-system`), pipeline reaktif RxJS. |

## 3. Pelacak Milestone (Pertemuan 9 – 15)

| Pertemuan | Milestone | Sub-CPMK | Status | Bukti Implementasi di Repositori |
| :--- | :--- | :--- | :--- | :--- |
| **P9** | Milestone 1 — LBS & Interactive Mapping Engine | Sub-CPMK 7 | Selesai | `src/hooks/useLocationTracking.ts`, `src/screens/MapScreen.tsx`, `src/components/map/ReportMarker.tsx`, `src/components/map/UserLocationMarker.tsx`, `src/utils/haversine.ts` (`haversine.check.ts`) |
| **P10** | Milestone 2 — Offline-First & Secure Storage | Sub-CPMK 8 | Parsial | Izin runtime Just-In-Time lokasi sudah di `monitoringStore.ts` & `useLocationTracking.ts`. `expo-secure-store`, `expo-file-system` Document Vault, dan foto watermark belum dipasang. |
| **P11** | Milestone 3 — Real-Time Data Pipeline & Background | Sub-CPMK 9 | Parsial | RxJS pipeline (`debounceTime`, `distinctUntilChanged`, `switchMap`, `retry`, `catchError`) ada di `src/hooks/useLocationFeed.ts` & `src/hooks/useDebouncedQuery.ts`; fallback offline/stale ada di `HomeScreen.tsx`. WebSocket/realtime backend belum terhubung. |
| **P12** | Milestone 4 — Advanced UI Polish, Animations & Responsiveness | Sub-CPMK 10 | **Selesai** | Detail lengkap pada Bagian 4 di bawah. |
| **P13** | Milestone 5 — AI Refactoring, 16ms Profiling & Memory Leak Audit | Sub-CPMK 11 | Belum | Profiling Hermes/React DevTools, audit penuh 16ms mandate, dan evaluasi etika rekayasa AIK. |
| **P14** | Milestone 6 — Automated Testing & Standalone EAS Build | Sub-CPMK 12 | Belum | Unit test Jest/integration test dan build APK/EAS Preview. |
| **P15** | Milestone 7 — Final Integration, AIK Report & Expo | Sub-CPMK 13 | Belum | Laporan PDF Bab I–V, repo bersih bebas kredensial, demo langsung. |

## 4. Fokus Saat Ini — Pertemuan 12 (Milestone 4)

**Sub-CPMK 10**: Mahasiswa mampu merancang antarmuka mobile yang responsif, inklusif, dan berkinerja tinggi.

### Deliverable 1 — Tata Letak Flexbox Responsif & Rotasi Layar (`useWindowDimensions`)
- `app.json`: mengubah `"orientation": "portrait"` → `"orientation": "default"` agar aplikasi mendukung rotasi portrait & landscape.
- `src/utils/responsive.ts` (+ `responsive.check.ts`): helper murni `computeResponsiveLayout(width, height)`.
- `src/hooks/useResponsiveLayout.ts`: membungkus `useWindowDimensions()` dengan `useMemo`.

| Breakpoint | Kondisi | Kolom | Padding Horizontal | Max Width | Mode Callout Peta |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Compact Portrait | `width < 380` | 1 (grid polutan 2 kolom) | `16` | `width` | `bottom` |
| Standard Portrait | `380 <= width < 640` | 1 (grid polutan 3 kolom) | `16` | `width` | `bottom` |
| Landscape / Wide | `width >= 640` | 2 kolom berdampingan | `24` | `1040` | `side` (panel kanan) |
| Tablet | `min(width, height) >= 600` | 2 kolom | `24` | `1040` | `side` |

### Deliverable 2 — Mikro-interaksi & Animasi `react-native-reanimated` 4
- `src/components/ui/AnimatedPressable.tsx`: pegas `scale` (`1 → 0.97`) dan `opacity` (`1 → 0.88`) pada `onPressIn`/`onPressOut`, menghormati `useReducedMotion()`.
- `src/components/ui/FadeSlideIn.tsx`: animasi masuk halus untuk kartu dashboard, callout peta, dan kartu laporan; aman SSR (`web.output: "server"`) karena konten tampil langsung saat `typeof window === 'undefined'` atau `reducedMotion`.
- `AnimatedBar` di `src/screens/HomeScreen.tsx`: animasi tinggi batang grafik tren AQI 6 jam dengan `withTiming` dan cleanup `cancelAnimation`.

### Deliverable 3 — `SafeAreaProvider`, `KeyboardAvoidingView`, dan Skeleton Loaders
- `src/app/_layout.tsx`: membungkus root `<Stack>` dengan `SafeAreaProvider` (`initialWindowMetrics`).
- `src/screens/HomeScreen.tsx`: `SafeAreaView` mencakup `top`, `left`, `right`, `bottom`.
- `src/screens/MapScreen.tsx`: menerapkan `insets.left`, `insets.right`, `insets.top`, `insets.bottom` agar notch/navigation bar saat rotasi landscape tidak menutupi tombol/overlay.
- `src/components/map/ReportFormModal.tsx`: modal input laporan warga menggunakan `KeyboardAvoidingView` (`behavior="padding"` di iOS, `"height"` di Android) + `ScrollView keyboardShouldPersistTaps="handled"`.
- `src/components/ui/SkeletonLoader.tsx`:
  - `SkeletonBox` (shimmer pulse `0.45 ↔ 1`, dibersihkan via `cancelAnimation`, menghormati `useReducedMotion()`).
  - `DashboardSkeleton` (mengikuti 1 kolom portrait / 2 kolom wide).
  - `ReportListSkeleton` (mengikuti daftar/grid laporan di web).

### Filter & Laporan Warga Reaktif (Pendukung UX P12)
- `src/stores/reportStore.ts`: Zustand UDF store untuk daftar laporan, kategori aktif, query pencarian, dan `addReport()` (disimpan sementara di sesi lokal).
- `src/hooks/useDebouncedQuery.ts`: `Subject` RxJS (`map(trim)` → `debounceTime(300)` → `distinctUntilChanged`) dengan `unsubscribe()` dan `complete()` saat unmount.
- `src/utils/reportFilter.ts` (+ `reportFilter.check.ts`): fungsi filter murni untuk pencarian judul/deskripsi/label kategori.
- `src/components/map/MapLegend.tsx`: chip legenda sekaligus filter kategori interaktif (`Semua` + 7 kategori).

## 5. Architect's Audit Protocol Checklist (Ringkasan P12)

- [x] **Check 1 — Explicit Error Handling & Permissions**: validasi form laporan (`ReportFormModal`), error state jaringan/izin lokasi dengan tombol coba lagi & fallback simulasi.
- [x] **Check 2 — Graceful Fallbacks & Skeleton UI**: `DashboardSkeleton`, `ReportListSkeleton`, fallback `MapScreen.web.tsx`, label transparan *"Data contoh"* dan *"sesi lokal"*.
- [x] **Check 3 — Unsubscribe & Cleanup (Zero Memory Leak)**: `cancelAnimation()` di semua animasi Reanimated, `subscription.unsubscribe()` + `subject.complete()` di `useDebouncedQuery`, cleanup watcher di `useLocationFeed` & `useLocationTracking`.
