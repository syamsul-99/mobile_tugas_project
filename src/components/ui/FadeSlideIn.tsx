import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

export interface FadeSlideInProps {
  children: ReactNode;
  delay?: number;
  offsetY?: number;
  offsetX?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export default function FadeSlideIn({
  children,
  delay = 0,
  offsetY = 10,
  offsetX = 0,
  duration = 280,
  style,
}: FadeSlideInProps) {
  const reducedMotion = useReducedMotion();
  // Keep SSR output visible and avoid hydration mismatches when window is unavailable.
  const startVisible = typeof window === 'undefined' || reducedMotion;

  const opacity = useSharedValue(startVisible ? 1 : 0);
  const translateY = useSharedValue(startVisible ? 0 : offsetY);
  const translateX = useSharedValue(startVisible ? 0 : offsetX);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      translateX.value = 0;
      return;
    }

    opacity.value = withDelay(delay, withTiming(1, { duration }));
    translateY.value = withDelay(delay, withTiming(0, { duration }));
    translateX.value = withDelay(delay, withTiming(0, { duration }));

    return () => {
      cancelAnimation(opacity);
      cancelAnimation(translateY);
      cancelAnimation(translateX);
    };
  }, [delay, duration, opacity, reducedMotion, translateX, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
