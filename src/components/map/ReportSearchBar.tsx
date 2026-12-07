import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, space } from '@/constants/design';
import { REALTIME_STATUS_META } from '@/constants/realtime';
import type { RealtimeStatus } from '@/types/report';

interface Props {
  query: string;
  onChangeQuery: (text: string) => void;
  resultCount: number;
  totalCount: number;
  isFiltering: boolean;
  connectionStatus: RealtimeStatus;
  pendingCount: number;
  simulatedOffline: boolean;
  onToggleOffline: () => void;
  onOpenComposer: () => void;
}

export default function ReportSearchBar({
  query,
  onChangeQuery,
  resultCount,
  totalCount,
  isFiltering,
  connectionStatus,
  pendingCount,
  simulatedOffline,
  onToggleOffline,
  onOpenComposer,
}: Props) {
  const statusMeta = REALTIME_STATUS_META[connectionStatus];

  return (
    <View style={styles.wrapper}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={onChangeQuery}
          placeholder="Cari laporan (banjir, Dago, jalan…)"
          placeholderTextColor={colors.inkFaint}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Cari laporan warga"
        />
        {isFiltering && <ActivityIndicator size="small" color={colors.accent} />}
        {query.length > 0 && (
          <Pressable
            onPress={() => onChangeQuery('')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
          >
            <Text style={styles.clear}>Hapus</Text>
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [styles.reportButton, pressed && styles.pressed]}
          onPress={onOpenComposer}
          accessibilityRole="button"
          accessibilityLabel="Buat laporan baru"
        >
          <Text style={styles.reportButtonText}>+ Lapor</Text>
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.statusGroup}>
          <View style={[styles.dot, { backgroundColor: statusMeta.color }]} />
          <Text style={styles.statusText}>
            {statusMeta.label}
            {pendingCount > 0 ? ` · ${pendingCount} antrean` : ''}
          </Text>
        </View>

        <Text style={styles.countText}>
          {resultCount}/{totalCount} laporan
        </Text>

        <Pressable
          onPress={onToggleOffline}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Simulasikan koneksi offline"
        >
          <Text style={styles.link}>
            {simulatedOffline ? 'Matikan Offline' : 'Simulasi Offline'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    gap: space.xs + 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: space.md,
    paddingVertical: 7,
    fontSize: 13,
    color: colors.ink,
  },
  clear: { fontSize: 12, fontWeight: '600', color: colors.inkMuted },
  reportButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: space.md,
    paddingVertical: 8,
  },
  reportButtonText: { fontSize: 12, fontWeight: '600', color: colors.surface },
  pressed: { opacity: 0.65 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  statusGroup: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, color: colors.inkMuted },
  countText: { fontSize: 11, color: colors.inkFaint, fontVariant: ['tabular-nums'] },
  link: { fontSize: 11, fontWeight: '600', color: colors.accent },
});
