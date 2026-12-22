export interface ResponsiveLayout {
  width: number;
  height: number;
  isLandscape: boolean;
  isCompact: boolean;
  isWide: boolean;
  isTablet: boolean;
  columns: 1 | 2;
  horizontalPadding: number;
  maxContentWidth: number;
  calloutMode: 'bottom' | 'side';
}

export const WIDE_BREAKPOINT = 640;
export const COMPACT_BREAKPOINT = 380;
export const TABLET_MIN_SIDE = 600;
export const MAX_CONTENT_WIDTH = 1040;

export function computeResponsiveLayout(width: number, height: number): ResponsiveLayout {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;
  const isWide = safeWidth >= WIDE_BREAKPOINT;

  return {
    width: safeWidth,
    height: safeHeight,
    isLandscape: safeWidth > safeHeight,
    isCompact: safeWidth < COMPACT_BREAKPOINT,
    isWide,
    isTablet: Math.min(safeWidth, safeHeight) >= TABLET_MIN_SIDE,
    columns: isWide ? 2 : 1,
    horizontalPadding: isWide ? 24 : 16,
    maxContentWidth: isWide ? MAX_CONTENT_WIDTH : safeWidth,
    calloutMode: isWide ? 'side' : 'bottom',
  };
}
