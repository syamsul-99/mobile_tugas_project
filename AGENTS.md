# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v58.0.0/ before writing any code.

# Project Overview

- **Project**: `UdaraWaspada` — Topik B: Civic Pulse & Community Disaster Management (SDG 11).
- **Stack**: Expo SDK 58 (`~58.0.19`), Expo Router (`~58.0.26`), React `19.3.0`, React Native `0.88.0`, TypeScript `~6.0.3`, Zustand `^5.1.0`, RxJS `^7.8.2`, `react-native-maps` `1.29.11`, `react-native-reanimated` `4.7.1`, `react-native-safe-area-context` `~5.10.1`.
- **UI language**: Indonesian (clean, honest, concise copy). Design tokens live in `src/constants/design.ts`.

# Architectural Boundaries

- `src/app/`: Expo Router layouts and route wrappers only (`_layout.tsx` provides `SafeAreaProvider`).
- `src/screens/`: screen composition (`HomeScreen.tsx`, `MapScreen.tsx`, `MapScreen.web.tsx`). Keep platform fallback `.web.tsx` in sync when changing report flows because `react-native-maps` has no web implementation.
- `src/components/ui/`: reusable animated and skeleton primitives (`AnimatedPressable`, `FadeSlideIn`, `SkeletonLoader`).
- `src/components/map/`: map markers, legend/category filter, callout, and report form modal.
- `src/hooks/`: side effects, location tracking, RxJS streams, and `useResponsiveLayout`.
- `src/stores/`: Zustand UDF stores (`monitoringStore.ts`, `reportStore.ts`). Use precision selectors (`useStore((s) => s.field)`), never mutate state directly, and treat stores as single source of truth.
- `src/services/` & `src/utils/`: pure helpers and API adapters; add `*.check.ts` assert checks for non-trivial pure logic.

# Responsiveness, Reanimated 4 & SSR Rules

- `app.json` enables `"orientation": "default"` and `"web": { "output": "server" }`.
- Always derive responsive breakpoints from `useResponsiveLayout()` (`useWindowDimensions()`), never static `Dimensions.get('window')` snapshots.
- Respect `useSafeAreaInsets()` on `top`, `left`, `right`, and `bottom` edges (especially in landscape) and wrap text-input overlays/modals in `KeyboardAvoidingView`.
- Gate `react-native-reanimated` entrance and loop animations inside `useEffect`, keep SSR initial output visible when `typeof window === 'undefined'`, respect `useReducedMotion()`, and always call `cancelAnimation()` in cleanup.
- Do not add redundant dependencies when Expo/React Native/installed packages already solve the task.

# Architect's Audit Protocol & Ethics (AIK)

1. **Explicit Error Handling & Permissions**: handle network/timeout/parse/permission/form validation errors explicitly with actionable recovery controls.
2. **Graceful Fallbacks & Skeleton UI**: render `DashboardSkeleton`, `ReportListSkeleton`, or `SkeletonBox` while loading; keep offline/stale notices and web fallback functional.
3. **Unsubscribe & Cleanup (Zero Memory Leak)**: always unsubscribe RxJS subscriptions, complete `Subject`s, remove `expo-location` watchers, and cancel Reanimated animations on unmount.
4. **Honesty & Security (Amanah)**: never fabricate real sensor readings or citizen reports—label demo data clearly as *Data contoh*, label unsynced form submissions as local session data, and never hardcode secrets or credentials.

# Verification

- Run `npx tsc --noEmit` after changes.
- Run `*.check.ts` scripts for pure utility changes (`haversine`, `aqi`, `forecast`, `responsive`, `reportFilter`).
- Keep `PLAN.md` and `README.md` aligned with actual implemented code.
