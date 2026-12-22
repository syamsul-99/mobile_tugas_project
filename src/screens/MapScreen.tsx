import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MapLegend from '@/components/map/MapLegend';
import ReportCallout from '@/components/map/ReportCallout';
import ReportFormModal from '@/components/map/ReportFormModal';
import ReportMarker from '@/components/map/ReportMarker';
import UserLocationMarker from '@/components/map/UserLocationMarker';
import AnimatedPressable from '@/components/ui/AnimatedPressable';
import { SkeletonBox } from '@/components/ui/SkeletonLoader';
import { colors, space } from '@/constants/design';
import { SIMULATION_REGION } from '@/constants/location';
import { useDebouncedQuery } from '@/hooks/useDebouncedQuery';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useReportStore, type NewReportInput } from '@/stores/reportStore';
import type { Report, ReportWithDistance } from '@/types/report';
import { haversineMeters } from '@/utils/haversine';
import { filterReports } from '@/utils/reportFilter';

export default function MapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const centeredRef = useRef(false);
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [useSimulation, setUseSimulation] = useState(false);
  const [formVisible, setFormVisible] = useState(false);

  const rawReports = useReportStore((s) => s.reports);
  const selectedCategory = useReportStore((s) => s.selectedCategory);
  const searchQuery = useReportStore((s) => s.searchQuery);
  const addReport = useReportStore((s) => s.addReport);
  const setSelectedCategory = useReportStore((s) => s.setSelectedCategory);
  const setSearchQuery = useReportStore((s) => s.setSearchQuery);

  const { inputValue, setInputValue, clear } = useDebouncedQuery(searchQuery, setSearchQuery, 300);

  const { location, permissionStatus, isLoading, error, requestAccess, refreshLocation } =
    useLocationTracking({ autoStart: true });

  const latitude = location?.latitude ?? (useSimulation ? SIMULATION_REGION.latitude : null);
  const longitude = location?.longitude ?? (useSimulation ? SIMULATION_REGION.longitude : null);

  const reportsWithDistance = useMemo<ReportWithDistance[]>(() => {
    const origin =
      latitude !== null && longitude !== null ? { lat: latitude, lon: longitude } : null;
    return rawReports.map((report) => ({
      ...report,
      distanceM: origin
        ? haversineMeters(origin, { lat: report.latitude, lon: report.longitude })
        : null,
    }));
  }, [latitude, longitude, rawReports]);

  const filteredReports = useMemo(
    () => filterReports(reportsWithDistance, searchQuery, selectedCategory),
    [reportsWithDistance, searchQuery, selectedCategory],
  );

  const selected = filteredReports.find((report) => report.id === selectedId) ?? null;
  const hasUserLocation = latitude !== null && longitude !== null;
  const isSideCallout = layout.calloutMode === 'side';

  useEffect(() => {
    if (centeredRef.current || !hasUserLocation || latitude === null || longitude === null) return;
    centeredRef.current = true;
    mapRef.current?.animateToRegion(
      { latitude, longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 },
      500,
    );
  }, [hasUserLocation, latitude, longitude]);

  const handleSelect = useCallback((report: Report) => {
    setSelectedId(report.id);
    mapRef.current?.animateToRegion(
      {
        latitude: report.latitude,
        longitude: report.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      },
      400,
    );
  }, []);

  const handleLocate = useCallback(async () => {
    if (useSimulation) {
      setUseSimulation(false);
    }
    if (latitude !== null && longitude !== null) {
      mapRef.current?.animateToRegion(
        { latitude, longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 },
        400,
      );
    }
    if (permissionStatus !== 'granted') {
      await requestAccess();
      return;
    }
    await refreshLocation();
  }, [latitude, longitude, permissionStatus, refreshLocation, requestAccess, useSimulation]);

  const handleSubmitReport = useCallback(
    (input: NewReportInput) => {
      const created = addReport(input);
      setFormVisible(false);
      setSelectedCategory(null);
      clear();
      setSelectedId(created.id);
      mapRef.current?.animateToRegion(
        {
          latitude: created.latitude,
          longitude: created.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        },
        400,
      );
    },
    [addReport, clear, setSelectedCategory],
  );

  const reportLatitude = location?.latitude ?? SIMULATION_REGION.latitude;
  const reportLongitude = location?.longitude ?? SIMULATION_REGION.longitude;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + space.sm,
            paddingLeft: Math.max(insets.left, layout.horizontalPadding),
            paddingRight: Math.max(insets.right, layout.horizontalPadding),
          },
        ]}
      >
        <AnimatedPressable
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Text style={styles.backIcon}>‹</Text>
        </AnimatedPressable>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            Peta laporan
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {filteredReports.length} laporan ditampilkan · contoh + sesi lokal
          </Text>
        </View>
        <AnimatedPressable
          style={styles.addButton}
          onPress={() => setFormVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Buat laporan baru"
        >
          <Text style={styles.addButtonText}>+ Lapor</Text>
        </AnimatedPressable>
      </View>

      <View
        style={[
          styles.searchBar,
          {
            paddingLeft: Math.max(insets.left, layout.horizontalPadding),
            paddingRight: Math.max(insets.right, layout.horizontalPadding),
          },
        ]}
      >
        <TextInput
          style={styles.searchInput}
          value={inputValue}
          onChangeText={setInputValue}
          placeholder="Cari judul, lokasi, atau kategori…"
          placeholderTextColor={colors.inkFaint}
          returnKeyType="search"
          accessibilityLabel="Cari laporan warga"
        />
        {inputValue.length > 0 && (
          <AnimatedPressable
            onPress={clear}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
          >
            <Text style={styles.clearText}>Hapus</Text>
          </AnimatedPressable>
        )}
      </View>

      <MapLegend
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        horizontalPadding={Math.max(insets.left, layout.horizontalPadding)}
      />

      <View style={styles.mapWrapper}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={SIMULATION_REGION}
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={false}
          toolbarEnabled={false}
          loadingEnabled
          onPress={() => setSelectedId(null)}
        >
          {hasUserLocation && latitude !== null && longitude !== null && (
            <UserLocationMarker
              latitude={latitude}
              longitude={longitude}
              simulated={!location}
            />
          )}

          {filteredReports.map((report) => (
            <ReportMarker
              key={report.id}
              report={report}
              selected={report.id === selectedId}
              onPress={handleSelect}
            />
          ))}
        </MapView>

        <View
          style={[
            styles.topOverlay,
            {
              left: Math.max(insets.left, space.md),
              right: isSideCallout && selected
                ? Math.min(360, layout.width * 0.42) + Math.max(insets.right, space.md) + space.md
                : Math.max(insets.right, space.md),
            },
          ]}
          pointerEvents="box-none"
        >
          {isLoading && (
            <View style={styles.statusPill} accessible accessibilityLabel="Mengambil lokasi">
              <SkeletonBox width={10} height={10} borderRadius={5} />
              <SkeletonBox width={96} height={12} borderRadius={6} />
            </View>
          )}

          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
              <AnimatedPressable onPress={requestAccess} hitSlop={8} accessibilityRole="button">
                <Text style={styles.link}>Coba lagi</Text>
              </AnimatedPressable>
            </View>
          )}

          {permissionStatus !== 'granted' && !hasUserLocation && (
            <View style={styles.permissionCard}>
              <Text style={styles.permissionTitle}>Lokasi belum aktif</Text>
              <Text style={styles.permissionText}>
                Izin lokasi dipakai untuk menampilkan posisi Anda dan menghitung jarak ke laporan.
                Tanpa izin, peta tetap bisa dijelajahi.
              </Text>
              <View style={styles.permissionActions}>
                <AnimatedPressable
                  style={styles.primaryButton}
                  onPress={requestAccess}
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryButtonText}>Izinkan lokasi</Text>
                </AnimatedPressable>
                <AnimatedPressable
                  style={styles.secondaryButton}
                  onPress={() => setUseSimulation(true)}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>Lokasi simulasi</Text>
                </AnimatedPressable>
              </View>
            </View>
          )}
        </View>

        {!selected && (
          <AnimatedPressable
            style={[
              styles.locateButton,
              {
                right: Math.max(insets.right, space.lg),
                bottom: Math.max(insets.bottom, space.lg),
              },
            ]}
            onPress={handleLocate}
            accessibilityRole="button"
            accessibilityLabel="Pusatkan ke lokasi saya"
          >
            <Text style={styles.locateIcon}>◎</Text>
            <Text style={styles.locateText}>{location ? 'Lokasi saya' : 'Aktifkan lokasi'}</Text>
          </AnimatedPressable>
        )}

        {!selected && !location && useSimulation && (
          <View
            style={[
              styles.simulationNotice,
              {
                left: Math.max(insets.left, space.lg),
                bottom: Math.max(insets.bottom, space.lg),
              },
            ]}
          >
            <Text style={styles.simulationText}>
              Lokasi simulasi: Bandung. Bukan posisi GPS aktual.
            </Text>
          </View>
        )}

        {!selected && (
          <View
            style={[styles.hintWrapper, { bottom: Math.max(insets.bottom, space.md) + 52 }]}
            pointerEvents="none"
          >
            <Text style={styles.hint}>
              {filteredReports.length === 0
                ? 'Tidak ada laporan yang cocok dengan filter.'
                : 'Ketuk marker untuk melihat detail laporan.'}
            </Text>
          </View>
        )}

        {selected && isSideCallout && (
          <View
            style={[
              styles.sideCallout,
              {
                width: Math.min(360, layout.width * 0.42),
                right: Math.max(insets.right, space.md),
                bottom: Math.max(insets.bottom, space.md),
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <ReportCallout
                report={selected}
                mode="side"
                onClose={() => setSelectedId(null)}
              />
            </ScrollView>
          </View>
        )}
      </View>

      {selected && !isSideCallout && (
        <View
          style={[
            styles.callout,
            {
              paddingBottom: insets.bottom + space.md,
              paddingLeft: Math.max(insets.left, space.lg),
              paddingRight: Math.max(insets.right, space.lg),
            },
          ]}
        >
          <ReportCallout report={selected} mode="bottom" onClose={() => setSelectedId(null)} />
        </View>
      )}

      <ReportFormModal
        visible={formVisible}
        latitude={reportLatitude}
        longitude={reportLongitude}
        isSimulatedLocation={!location}
        onClose={() => setFormVisible(false)}
        onSubmit={handleSubmitReport}
      />
    </KeyboardAvoidingView>
  );
}

const shadow = {
  shadowColor: '#0B1220',
  shadowOpacity: 0.12,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: space.sm,
    backgroundColor: colors.surface,
    gap: space.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  backIcon: { fontSize: 24, lineHeight: 28, fontWeight: '700', color: colors.accent },
  titleBlock: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink, letterSpacing: -0.2 },
  subtitle: { fontSize: 11, color: colors.inkFaint, marginTop: 1 },
  addButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: 7,
  },
  addButtonText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    paddingBottom: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    fontSize: 13,
    color: colors.ink,
  },
  clearText: { fontSize: 12, fontWeight: '600', color: colors.accent },
  mapWrapper: { flex: 1, minHeight: 0, overflow: 'hidden' },
  topOverlay: {
    position: 'absolute',
    top: space.md,
    gap: space.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    ...shadow,
  },
  errorBanner: {
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.unhealthy,
    borderRadius: 10,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    gap: space.xs,
    ...shadow,
  },
  errorText: { fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  link: { fontSize: 12, fontWeight: '600', color: colors.accent },
  permissionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.sm,
    ...shadow,
  },
  permissionTitle: { fontSize: 14, fontWeight: '600', color: colors.ink },
  permissionText: { fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  permissionActions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  primaryButtonText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  secondaryButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  secondaryButtonText: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  locateButton: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    ...shadow,
  },
  locateIcon: { fontSize: 14, color: colors.surface, lineHeight: 16 },
  locateText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  simulationNotice: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    paddingHorizontal: space.sm,
    paddingVertical: 5,
    maxWidth: 180,
    ...shadow,
  },
  simulationText: { fontSize: 10, lineHeight: 14, color: colors.inkMuted },
  hintWrapper: { position: 'absolute', alignSelf: 'center' },
  hint: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkMuted,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    borderRadius: 999,
    overflow: 'hidden',
    ...shadow,
  },
  callout: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: space.sm,
  },
  sideCallout: {
    position: 'absolute',
    top: space.md,
    justifyContent: 'flex-end',
  },
});
