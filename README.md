# UdaraWaspada — Topik B (SDG 11)

**Civic Pulse & Community Disaster Management** — Aplikasi mobile berbasis **React Native (Expo SDK 58)** untuk pemantauan kualitas udara, prakiraan hujan berbasis lokasi, serta peta/daftar laporan warga terkait bencana dan kerusakan infrastruktur kota.

> **Status Dataset:** Data kualitas udara & cuaca diambil langsung dari API publik Open-Meteo (model/reanalysis, bukan sensor fisik di titik pengguna). Data laporan warga awal ditandai `isSample: true` (*Data contoh*), dan laporan baru yang ditambahkan lewat tombol **+ Lapor** disimpan sementara pada sesi lokal perangkat (belum terhubung ke backend).

## Fitur yang Sudah Diimplementasikan (P9 – P12)

- **Dashboard Lingkungan (`HomeScreen`)**: US AQI, PM2.5, PM10, 6 polutan permukaan (O₃, NO₂, SO₂, CO, Debu, AOD), grafik tren AQI 6 jam teranimasi, prakiraan 6 jam, dan puncak hujan 12 jam.
- **LBS & Peta Interaktif (`MapScreen` / `MapScreen.web`)**: pelacakan posisi foreground dengan `distanceInterval` adaptif, marker kustom per kategori (lingkaran untuk bencana, kotak untuk infrastruktur), perhitungan jarak lurus Haversine, dan mode lokasi simulasi Bandung bila izin lokasi belum aktif.
- **Filter Reaktif & Form Laporan Warga**: pencarian laporan memakai pipeline **RxJS** (`debounceTime(300)`, `distinctUntilChanged`), filter chip kategori interaktif di `MapLegend`, serta modal input laporan (`ReportFormModal`) dengan `KeyboardAvoidingView`.
- **UI Responsif & Animasi 60 FPS (Milestone 4 / P12)**:
  - Rotasi layar (`"orientation": "default"`) dan tata letak Flexbox adaptif via `useWindowDimensions()` (1 kolom portrait ↔ 2 kolom landscape/wide/tablet, callout bawah ↔ panel samping).
  - Mikro-interaksi dan animasi via `react-native-reanimated` 4 (`AnimatedPressable`, `FadeSlideIn`, `AnimatedBar`) yang menghormati preferensi sistem `useReducedMotion()`.
  - `SafeAreaProvider`, `SafeAreaView`, `useSafeAreaInsets()`, `KeyboardAvoidingView`, serta skeleton shimmer (`DashboardSkeleton`, `ReportListSkeleton`, `SkeletonBox`).

## Teknologi Utama

Sesuai `package.json`:

- **Framework**: Expo SDK 58 (`~58.0.19`), Expo Router (`~58.0.26`), React `19.3.0`, React Native `0.88.0`, TypeScript `~6.0.3`
- **State Management (UDF)**: Zustand `^5.1.0`
- **Reactive Pipeline**: RxJS `^7.8.2`
- **Peta & Lokasi**: `react-native-maps` `1.29.11`, `expo-location` `~58.0.20`
- **Animasi & Layout**: `react-native-reanimated` `4.7.1`, `react-native-worklets` `0.13.0`, `react-native-safe-area-context` `~5.10.1`

## Struktur Direktori

```text
src/
├── app/                   # Routing Expo Router (_layout.tsx, index.tsx, map.tsx)
├── screens/               # HomeScreen.tsx, MapScreen.tsx, MapScreen.web.tsx
├── components/
│   ├── map/               # MapLegend, ReportCallout, ReportFormModal, ReportMarker, UserLocationMarker
│   └── ui/                # AnimatedPressable, FadeSlideIn, SkeletonLoader
├── hooks/                 # useLocationFeed, useLocationTracking, useDebouncedQuery, useResponsiveLayout
├── stores/                # monitoringStore.ts, reportStore.ts (Zustand UDF)
├── services/              # airQualityService.ts, locationService.ts, placeService.ts
├── constants/             # design.ts, location.ts, reportCategories.ts
├── data/                  # sampleReports.ts (dataset demonstrasi)
├── types/                 # air.ts, location.ts, report.ts
└── utils/                 # haversine, aqi, forecast, weather, responsive, reportFilter (+ *.check.ts)
```

## Instalasi & Menjalankan Proyek

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Jalankan server pengembangan**

   ```bash
   npm start
   ```

   Atau langsung per platform:

   ```bash
   npm run web       # Browser (fallback grid responsif untuk halaman laporan)
   npm run android   # Emulator / perangkat Android (Expo Go / Dev Build)
   npm run ios       # Simulator / perangkat iOS
   ```

   > Catatan: `react-native-maps` hanya berjalan di Android/iOS. Pada web, rute `/map` otomatis memakai `src/screens/MapScreen.web.tsx`.

3. **Pemeriksaan tipe TypeScript**

   ```bash
   npx tsc --noEmit
   ```

## Dokumentasi Terkait

- [PLAN.md](./PLAN.md) — Roadmap Pertemuan 9–15, detail deliverable P12, dan checklist Architect's Audit Protocol.
- [AGENTS.md](./AGENTS.md) — Panduan arsitektur, aturan UI/animasi/RxJS, dan standar verifikasi untuk agen AI.

## Nilai Al-Islam dan Kemuhammadiyahan (AIK)

- **Ikhlas**: membangun fitur mitigasi bencana yang bermanfaat bagi masyarakat tanpa kepentingan tersembunyi.
- **Itqan**: kode terstruktur, animasi halus dengan cleanup memori lengkap, dan tata letak responsif serta inklusif (`useReducedMotion`).
- **Amanah**: kejujuran sumber data (membedakan *Data contoh*, *sesi lokal*, dan model *Open-Meteo*), meminta izin lokasi secara transparan, serta bebas kredensial hardcoded.
