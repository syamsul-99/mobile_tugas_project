import { computeResponsiveLayout } from './responsive';

function assertEqual<T>(label: string, actual: T, expected: T) {
  if (actual !== expected) {
    throw new Error(`${label}: got ${String(actual)}, expected ${String(expected)}`);
  }
}

const compactPortrait = computeResponsiveLayout(360, 640);
assertEqual('compact.isCompact', compactPortrait.isCompact, true);
assertEqual('compact.isWide', compactPortrait.isWide, false);
assertEqual('compact.isLandscape', compactPortrait.isLandscape, false);
assertEqual('compact.columns', compactPortrait.columns, 1);
assertEqual('compact.calloutMode', compactPortrait.calloutMode, 'bottom');
assertEqual('compact.horizontalPadding', compactPortrait.horizontalPadding, 16);

const standardPortrait = computeResponsiveLayout(390, 844);
assertEqual('portrait.isCompact', standardPortrait.isCompact, false);
assertEqual('portrait.isWide', standardPortrait.isWide, false);
assertEqual('portrait.isTablet', standardPortrait.isTablet, false);
assertEqual('portrait.columns', standardPortrait.columns, 1);
assertEqual('portrait.maxContentWidth', standardPortrait.maxContentWidth, 390);

const landscapePhone = computeResponsiveLayout(844, 390);
assertEqual('landscape.isLandscape', landscapePhone.isLandscape, true);
assertEqual('landscape.isWide', landscapePhone.isWide, true);
assertEqual('landscape.isTablet', landscapePhone.isTablet, false);
assertEqual('landscape.columns', landscapePhone.columns, 2);
assertEqual('landscape.calloutMode', landscapePhone.calloutMode, 'side');
assertEqual('landscape.horizontalPadding', landscapePhone.horizontalPadding, 24);

const tabletPortrait = computeResponsiveLayout(768, 1024);
assertEqual('tablet.isLandscape', tabletPortrait.isLandscape, false);
assertEqual('tablet.isWide', tabletPortrait.isWide, true);
assertEqual('tablet.isTablet', tabletPortrait.isTablet, true);
assertEqual('tablet.columns', tabletPortrait.columns, 2);
assertEqual('tablet.calloutMode', tabletPortrait.calloutMode, 'side');

const desktop = computeResponsiveLayout(1280, 800);
assertEqual('desktop.isWide', desktop.isWide, true);
assertEqual('desktop.isTablet', desktop.isTablet, true);
assertEqual('desktop.maxContentWidth', desktop.maxContentWidth, 1040);

console.log('responsive check ok');
