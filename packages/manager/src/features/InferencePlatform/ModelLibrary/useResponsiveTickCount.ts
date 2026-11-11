import { type RefObject, useEffect, useState } from 'react';

/**
 * Number of slider ticks by minimum slider width (px). Evaluated widest-first:
 * the first entry whose `minWidth` the slider meets wins. Tweak these widths
 * to taste; counts step from 10 down to a minimum of 5.
 */
export const TICK_COUNT_BREAKPOINTS: { count: number; minWidth: number }[] = [
  { count: 10, minWidth: 440 },
  { count: 9, minWidth: 395 },
  { count: 8, minWidth: 350 },
  { count: 7, minWidth: 305 },
  { count: 6, minWidth: 260 },
  { count: 5, minWidth: 0 },
];

const countForWidth = (width: number): number =>
  TICK_COUNT_BREAKPOINTS.find((b) => width >= b.minWidth)?.count ?? 5;

/** Responsive slider tick count (10 → 5) based on the slider's rendered width. */
export const useResponsiveTickCount = (
  sliderWidthRef: RefObject<HTMLDivElement | null>
): number => {
  const [count, setCount] = useState<number>(5);

  useEffect(() => {
    const slider = sliderWidthRef.current;
    if (!slider) return;

    const updateCount = () =>
      setCount(countForWidth(slider.getBoundingClientRect().width));
    const resizeObserver = new ResizeObserver(updateCount);

    updateCount();
    resizeObserver.observe(slider);

    return () => resizeObserver.disconnect();
  }, [sliderWidthRef]);

  return count;
};
