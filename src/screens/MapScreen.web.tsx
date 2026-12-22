import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MapLegend from '@/components/map/MapLegend';
import ReportCallout from '@/components/map/ReportCallout';
import ReportFormModal from '@/components/map/ReportFormModal';
import AnimatedPressable from '@/components/ui/AnimatedPressable';
import FadeSlideIn from '@/components/ui/FadeSlideIn';
import { ReportListSkeleton } from '@/components/ui/SkeletonLoader';
import { colors, space } from '@/constants/design';
import { SIMULATION_REGION } from '@/constants/location';
import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import { useDebouncedQuery } from '@/hooks/useDebouncedQuery';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useReportStore, type NewReportInput } from '@/stores/reportStore';
import type { ReportWithDistance } from '@/types/report';
import { formatDistance, haversineMeters } from '@/utils/haversine';
import { filterReports } from '@/utils/reportFilter';

/**
 * Fallback web. `react-native-maps` tidak punya implementasi web, jadi peta
 * interaktif hanya tersedia di Android/iOS. Di web laporan ditampilkan sebagai daftar/grid responsif.
 */
export default function MapScreenWeb() {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const { location, error, isLoading, requestAccess } = useLocationTracking();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formVisible, setFormVisible] = useState(false);

  const rawReports = useReportStore((s) => s.reports);
  const selectedCategory = useReportStore((s) => s.selectedCategory);
  const searchQuery = useReportStore((s) => s.searchQuery);
  const addReport = useReportStore((s) => s.addReport);
  const setSelectedCategory = useReportStore((s) => s.setSelectedCategory);
  const setSearchQuery = useReportStore((s) => s.setSearchQuery);

  const { inputValue, setInputValue, clear } = useDebouncedQuery(searchQuery, setSearchQuery, 300);

  const reportsWithDistance = useMemo<ReportWithDistance[]>(() => {
    const origin = location ? { lat: location.latitude, lon: location.longitude } : null;
    return rawReports.map((report) => ({
      ...report,
      distanceM: origin
        ? haversineMeters(origin, { lat: report.latitude, lon: report.longitude })
        : null,
    }));
  }, [location, rawReports]);

  const filteredReports = useMemo(
    () => filterReports(reportsWithDistance, searchQuery, selectedCategory),
    [reportsWithDistance, searchQuery, selectedCategory],
  );

  const selected = filteredReports.find((report) => report.id === selectedId) ?? null;

  const handleSubmitReport = useCallback(
    (input: NewReportInput) => {
      const created = addReport(input);
      setFormVisible(false);
      setSelectedCategory(null);
      clear();
      setSelectedId(created.id);
    },
    [addReport, clear, setSelectedCategory],
  );

  const reportLatitude = location?.latitude ?? SIMULATION_REGION.latitude;
  const reportLongitude = location?.longitude ?? SIMULATION_REGION.longitude;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.stickyTop,
          { paddingTop: insets.top + space.sm },
        ]}
      >
        <View
          style={[
            styles.innerBar,
            {
              maxWidth: layout.maxContentWidth,
              paddingHorizontal: layout.horizontalPadding,
            },
          ]}
        >
          <View style={styles.header}>
            <AnimatedPressable
              onPress={() => router.back()}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Kembali"
            >
              <Text style={styles.link}>Kembali</Text>
            </AnimatedPressable>
            <Text style={styles.title} numberOfLines={1}>
              Peta laporan
            </Text>
            <AnimatedPressable
              style={styles.addButton}
              onPress={() => setFormVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Buat laporan baru"
            >
              <Text style={styles.addButtonText}>+ Lapor</Text>
            </AnimatedPressable>
          </View>

          <View style={styles.searchRow}>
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
                <Text style={styles.link}>Hapus</Text>
              </AnimatedPressable>
            )}
          </View>
        </View>

        <MapLegend
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          horizontalPadding={layout.horizontalPadding}
        />
      </View>

      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: layout.maxContentWidth,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: insets.bottom + space.xxl,
          },
        ]}
      >
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Peta interaktif hanya tersedia di aplikasi Android/iOS. Di browser, laporan ditampilkan
            sebagai {layout.isWide ? 'grid responsif' : 'daftar'}. Filter memakai RxJS debounce 300 ms.
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <AnimatedPressable
            style={styles.button}
            onPress={requestAccess}
            accessibilityRole="button"
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Mengambil lokasi…' : location ? 'Perbarui lokasi' : 'Gunakan lokasi'}
            </Text>
          </AnimatedPressable>
          <Text style={styles.countText}>
            {filteredReports.length} dari {rawReports.length} laporan
          </Text>
        </View>

        {error && <Text style={styles.error}>{error}</Text>}

        {selected && (
          <ReportCallout
            report={selected}
            mode="bottom"
            onClose={() => setSelectedId(null)}
          />
        )}

        {isLoading && <ReportListSkeleton isWide={layout.isWide} />}

        {!isLoading && filteredReports.length === 0 && (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Tidak ada laporan yang cocok</Text>
            <Text style={styles.noticeText}>
              Coba ubah kata kunci pencarian atau pilih kategori &quot;Semua&quot;.
            </Text>
            <AnimatedPressable
              style={styles.resetButton}
              onPress={() => {
                clear();
                setSelectedCategory(null);
              }}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Reset filter</Text>
            </AnimatedPressable>
          </View>
        )}

        {!isLoading && filteredReports.length > 0 && (
          <View style={[styles.grid, layout.isWide && styles.gridWide]}>
            {filteredReports.map((report, index) => {
              const meta = REPORT_CATEGORIES[report.category];
              const isSelected = report.id === selectedId;
              return (
                <FadeSlideIn
                  key={report.id}
                  delay={Math.min(index * 40, 240)}
                  style={layout.isWide ? styles.cardSlotWide : styles.cardSlot}
                >
                  <AnimatedPressable
                    style={[styles.card, isSelected && styles.cardSelected]}
                    onPress={() => setSelectedId(isSelected ? null : report.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${meta.label}: ${report.title}`}
                  >
                    <View style={styles.cardHeader}>
                      <View
                        style={[
                          styles.swatch,
                          {
                            backgroundColor: meta.color,
                            borderRadius: meta.group === 'bencana' ? 5 : 2,
                          },
                        ]}
                      />
                      <Text style={styles.categoryLabel}>{meta.label}</Text>
                      {!report.isSample && (
                        <View style={styles.localChip}>
                          <Text style={styles.localChipText}>Baru</Text>
                        </View>
                      )}
                      <Text style={styles.distance}>{formatDistance(report.distanceM)}</Text>
                    </View>
                    <Text style={styles.rowTitle}>{report.title}</Text>
                    <Text style={styles.rowDesc} numberOfLines={2}>
                      {report.description}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
                    </Text>
                  </AnimatedPressable>
                </FadeSlideIn>
              );
            })}
          </View>
        )}

        <Text style={styles.footnote}>
          Jarak dihitung lurus dengan Haversine, bukan jarak tempuh jalan. Entri bertanda &quot;Data
          contoh&quot; bersifat demonstrasi.
        </Text>
      </ScrollView>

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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  stickyTop: { backgroundColor: colors.surface },
  innerBar: { width: '100%', alignSelf: 'center', gap: space.sm, paddingBottom: space.sm },
  content: { paddingTop: space.md, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  link: { fontSize: 13, fontWeight: '600', color: colors.accent },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.ink },
  addButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: 7,
  },
  addButtonText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  searchInput: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: space.md,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.ink,
  },
  notice: {
    backgroundColor: colors.surface,
    borderLeftWidth: 2,
    borderLeftColor: colors.accent,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  noticeText: { fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    flexWrap: 'wrap',
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  buttonText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  countText: { fontSize: 12, color: colors.inkFaint, fontVariant: ['tabular-nums'] },
  error: { fontSize: 11, lineHeight: 16, color: colors.unhealthy },
  grid: { gap: space.sm },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cardSlot: { width: '100%' },
  cardSlotWide: { width: '48.8%' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.xs + 2,
    height: '100%',
  },
  cardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  swatch: { width: 10, height: 10 },
  categoryLabel: { fontSize: 11, fontWeight: '600', color: colors.inkMuted },
  localChip: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  localChipText: { fontSize: 10, fontWeight: '600', color: colors.accent },
  distance: { marginLeft: 'auto', fontSize: 12, color: colors.inkMuted, fontVariant: ['tabular-nums'] },
  rowTitle: { fontSize: 14, fontWeight: '600', color: colors.ink },
  rowDesc: { fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  rowMeta: { fontSize: 11, color: colors.inkFaint, fontVariant: ['tabular-nums'], marginTop: 2 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.xl,
    gap: space.sm,
    alignItems: 'flex-start',
  },
  emptyTitle: { fontSize: 14, fontWeight: '600', color: colors.ink },
  resetButton: { marginTop: space.xs },
  footnote: { fontSize: 10, lineHeight: 15, color: colors.inkFaint },
});
