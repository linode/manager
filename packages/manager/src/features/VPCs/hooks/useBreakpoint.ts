import * as React from 'react';

/**
 * Pixel widths — must stay aligned with Compute UI `foundations/breakpoints`.
 * TODO: import from CUI or CDS if/when available.
 */
export const THEME_BREAKPOINT_PX = {
  lg: 1280,
  md: 960,
  sm: 600,
  xl: 1920,
  xs: 0,
} as const;

export type ThemeBreakpoint = keyof typeof THEME_BREAKPOINT_PX;

export type BreakpointDirection = 'down' | 'up';

const getMediaQuery = (
  direction: BreakpointDirection,
  breakpoint: ThemeBreakpoint
): string => {
  const px = THEME_BREAKPOINT_PX[breakpoint];

  if (direction === 'up') {
    return `(min-width: ${px}px)`;
  }

  if (px <= 0) {
    return '(max-width: -1px)';
  }

  return `(max-width: ${px - 1}px)`;
};

const BREAKPOINT_ORDER: readonly ThemeBreakpoint[] = [
  'xs',
  'sm',
  'md',
  'lg',
  'xl',
];

export const getActiveBreakpointIndex = (): number => {
  if (typeof window === 'undefined') {
    return 0;
  }
  let index = 0;
  for (let i = 0; i < BREAKPOINT_ORDER.length; i++) {
    if (window.innerWidth >= THEME_BREAKPOINT_PX[BREAKPOINT_ORDER[i]]) {
      index = i;
    }
  }
  return index;
};

export const useActiveBreakpointIndex = (): number =>
  React.useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') {
        return () => undefined;
      }
      window.addEventListener('resize', onStoreChange);
      return () => window.removeEventListener('resize', onStoreChange);
    },
    getActiveBreakpointIndex,
    () => 0
  );

export const useBreakpoint = (
  direction: BreakpointDirection,
  breakpoint: ThemeBreakpoint
): boolean => {
  const query = getMediaQuery(direction, breakpoint);

  return React.useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined') {
        return () => undefined;
      }

      const mq = window.matchMedia(query);
      const handler = () => {
        onStoreChange();
      };
      mq.addEventListener('change', handler);

      return () => mq.removeEventListener('change', handler);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
};
