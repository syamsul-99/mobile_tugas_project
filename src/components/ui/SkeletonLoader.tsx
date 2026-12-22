import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, space } from '@/constants/design';

export interface SkeletonBoxProps {
  width: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({ width, height, borderRadius = 6, style }: SkeletonBoxProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.85);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      opacity.value = 0.75;
      return;
    }

    opacity.value = withRepeat(
      withSequence(withTiming(0.45, { duration: 750 }), withTiming(1, { duration: 750 })),
      -1,
      true,
    );

    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius },
        style,
        animatedStyle,
      ]}
    />
  );
}

export function DashboardSkeleton({ isWide }: { isWide: boolean }) {
  const heroCard = (
    <View style={styles.card}>
      <View style={styles.row}>
        <SkeletonBox width={88} height={54} borderRadius={8} />
        <View style={styles.flexGap}>
          <SkeletonBox width="62%" height={18} />
          <SkeletonBox width="45%" height={12} />
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.row}>
        <View style={styles.flexGap}>
          <SkeletonBox width="42%" height={12} />
          <SkeletonBox width="65%" height={24} />
        </View>
        <View style={styles.flexGap}>
          <SkeletonBox width="42%" height={12} />
          <SkeletonBox width="65%" height={24} />
        </View>
      </View>
    </View>
  );

  const pollutantsCard = (
    <View style={styles.card}>
      <SkeletonBox width="38%" height={16} />
      <View style={styles.grid}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={styles.gridItem}>
            <SkeletonBox width="50%" height={12} />
            <SkeletonBox width="70%" height={20} />
          </View>
        ))}
      </View>
    </View>
  );

  const trendCard = (
    <View style={styles.card}>
      <SkeletonBox width="52%" height={16} />
      <View style={styles.barsRow}>
        {[38, 52, 44, 64, 48, 36].map((h, i) => (
          <View key={i} style={styles.barCol}>
            <SkeletonBox width="100%" height={h} borderRadius={4} />
            <SkeletonBox width="70%" height={10} />
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View
      style={isWide ? styles.twoCol : styles.oneCol}
      accessible
      accessibilityLabel="Memuat data lingkungan"
    >
      {isWide ? (
        <>
          <View style={styles.col}>
            {heroCard}
            {pollutantsCard}
          </View>
          <View style={styles.col}>{trendCard}</View>
        </>
      ) : (
        <>
          {heroCard}
          {pollutantsCard}
          {trendCard}
        </>
      )}
    </View>
  );
}

export function ReportListSkeleton({ isWide }: { isWide: boolean }) {
  const items = [0, 1, 2, 3];
  return (
    <View
      style={[styles.listWrap, isWide && styles.listWrapWide]}
      accessible
      accessibilityLabel="Memuat daftar laporan"
    >
      {items.map((item) => (
        <View key={item} style={[styles.reportCard, isWide && styles.reportCardWide]}>
          <View style={styles.row}>
            <SkeletonBox width={10} height={10} borderRadius={5} />
            <SkeletonBox width="24%" height={12} />
            <SkeletonBox width="18%" height={12} style={styles.pushRight} />
          </View>
          <SkeletonBox width="82%" height={16} />
          <SkeletonBox width="60%" height={12} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.accentSoft },
  oneCol: { gap: space.md },
  twoCol: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  col: { flex: 1, gap: space.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flexGap: { flex: 1, gap: space.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md },
  gridItem: { width: '33.33%', gap: space.xs },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, paddingTop: space.sm },
  barCol: { flex: 1, alignItems: 'center', gap: space.xs },
  listWrap: { gap: space.sm },
  listWrapWide: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  reportCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.lg,
    gap: space.sm,
  },
  reportCardWide: { width: '48.8%' },
  pushRight: { marginLeft: 'auto' },
});
