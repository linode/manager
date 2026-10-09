import DOMPurify from 'dompurify';

/**
 * Remote inference SVGs hardcode their own theme CSS variables (e.g.
 * `style="--color-a:#000"`) on the root `<svg>`. Because inline styles win over
 * inherited values, those overrides shadow the theme variables we set on the
 * wrapper, so the icon never picks up our light/dark colors. This strips the
 * root-level `--color-*` / `--open-ai-*` declarations (and any matching
 * `fill`/`stroke`) so the inherited theme variables cascade in instead.
 */
const THEME_VAR_PATTERN = /^(--color-|--open-ai-)/;

export const stripThemeVarOverrides = (markup: string): string => {
  if (typeof DOMParser === 'undefined') {
    return markup;
  }

  try {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg) {
      return markup;
    }

    if (doc.querySelector('parsererror')) {
      return markup;
    }

    const cssVars: string[] = [];
    for (let i = 0; i < svg.style.length; i++) {
      const prop = svg.style.item(i);
      if (THEME_VAR_PATTERN.test(prop)) {
        cssVars.push(prop);
      }
    }
    cssVars.forEach((prop) => svg.style.removeProperty(prop));

    if (!svg.getAttribute('style')) {
      svg.removeAttribute('style');
    }

    // Remote SVGs hardcode their own intrinsic `width`/`height` (and sometimes
    // omit a `viewBox`), so they render at their native size instead of filling
    // our fixed-size wrapper. Normalize them so the wrapper controls the size:
    // derive a `viewBox` from the intrinsic dimensions when one is missing, then
    // set width/height to 100% so the icon scales to the wrapper while
    // preserving its aspect ratio.
    const widthAttr = svg.getAttribute('width');
    const heightAttr = svg.getAttribute('height');

    if (!svg.getAttribute('viewBox') && widthAttr && heightAttr) {
      const width = parseFloat(widthAttr);
      const height = parseFloat(heightAttr);
      if (Number.isFinite(width) && Number.isFinite(height)) {
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      }
    }

    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    if (!svg.getAttribute('preserveAspectRatio')) {
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    }

    return new XMLSerializer().serializeToString(svg);
  } catch {
    return markup;
  }
};

/**
 * Module-level cache of in-flight / resolved SVG processing, keyed by URL.
 *
 * Multiple `InferenceLogo` instances frequently request the same logo URL (e.g.
 * a list of models that share a provider). Without caching, every instance would
 * fetch and sanitize the same SVG independently, duplicating both the network
 * request and the (potentially expensive) DOMPurify + theme-var stripping work.
 *
 * We cache the `Promise` of the fully processed markup so that concurrent
 * callers share a single fetch + sanitize pass, and later callers get the
 * already-resolved result synchronously. Rejected entries are evicted so a
 * transient failure (CORS/network) can be retried later.
 */
const svgCache = new Map<string, Promise<string>>();

export const fetchAndProcessSvg = (url: string): Promise<string> => {
  const cached = svgCache.get(url);
  if (cached) {
    return cached;
  }

  const processing = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch SVG: ${response.status}`);
    }

    const raw = await response.text();
    const clean = DOMPurify.sanitize(raw, {
      USE_PROFILES: { svg: true },
    });

    if (!clean.includes('<svg')) {
      throw new Error('Fetched content is not an SVG');
    }

    // Remote SVGs hardcode their own theme CSS vars on the root element, which
    // would otherwise shadow the theme vars on our wrapper. Strip them so the
    // icon inherits our light/dark colors.
    return stripThemeVarOverrides(clean);
  })();

  // Evict failed lookups so a later render can retry instead of permanently
  // caching the rejection.
  processing.catch(() => {
    if (svgCache.get(url) === processing) {
      svgCache.delete(url);
    }
  });

  svgCache.set(url, processing);
  return processing;
};

/**
 * Clears the shared SVG cache. Intended for tests that need isolation between
 * cases that fetch the same URL with different mocked responses.
 */
export const clearInferenceLogoCache = () => {
  svgCache.clear();
};
