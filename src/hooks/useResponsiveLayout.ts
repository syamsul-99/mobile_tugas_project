import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { computeResponsiveLayout, type ResponsiveLayout } from '@/utils/responsive';

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  return useMemo(() => computeResponsiveLayout(width, height), [width, height]);
}
