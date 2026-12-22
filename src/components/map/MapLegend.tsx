import { ScrollView, StyleSheet, Text, View } from 'react-native';

import AnimatedPressable from '@/components/ui/AnimatedPressable';
import { colors, space } from '@/constants/design';
import { REPORT_CATEGORIES } from '@/constants/reportCategories';
import type { ReportCategory } from '@/types/report';

const CATEGORIES = Object.keys(REPORT_CATEGORIES) as ReportCategory[];

export interface MapLegendProps {
  selectedCategory?: ReportCategory | null;
  onSelectCategory?: (category: ReportCategory | null) => void;
  horizontalPadding?: number;
}

/** Legenda & filter kategori. Bentuk mengikuti marker: lingkaran bencana, kotak infrastruktur. */
export default function MapLegend({
  selectedCategory = null,
  onSelectCategory,
  horizontalPadding = space.lg,
}: MapLegendProps) {
  const interactive = typeof onSelectCategory === 'function';

  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={[styles.row, { paddingHorizontal: horizontalPadding }]}
        accessibilityLabel="Legenda dan filter kategori laporan"
      >
        {interactive && (
          <AnimatedPressable
            onPress={() => onSelectCategory(null)}
            style={[styles.item, selectedCategory === null && styles.itemActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: selectedCategory === null }}
            accessibilityLabel="Tampilkan semua kategori"
          >
            <Text style={[styles.label, selectedCategory === null && styles.labelActive]}>
              Semua
            </Text>
          </AnimatedPressable>
        )}

        {CATEGORIES.map((category) => {
          const meta = REPORT_CATEGORIES[category];
          const selected = interactive && selectedCategory === category;

          const content = (
            <>
              <View
                style={[
                  styles.swatch,
                  {
                    backgroundColor: meta.color,
                    borderRadius: meta.group === 'bencana' ? 5 : 2,
                  },
                ]}
              />
              <Text style={[styles.label, selected && styles.labelActive]}>{meta.label}</Text>
            </>
          );

          if (!interactive) {
            return (
              <View key={category} style={styles.item}>
                {content}
              </View>
            );
          }

          return (
            <AnimatedPressable
              key={category}
              onPress={() => onSelectCategory(selected ? null : category)}
              style={[styles.item, selected && styles.itemActive]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Filter kategori ${meta.label}`}
            >
              {content}
            </AnimatedPressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // ScrollView default-nya flexGrow:1; tanpa ini legenda menelan tinggi layar.
  bar: {
    flexGrow: 0,
    height: 46,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  scroll: { flexGrow: 0 },
  row: { gap: space.sm, paddingVertical: space.sm, alignItems: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  itemActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  swatch: { width: 9, height: 9 },
  label: { fontSize: 11, fontWeight: '500', color: colors.inkMuted },
  labelActive: { color: colors.accent, fontWeight: '600' },
});
