import { useTheme } from '@linode/ui';
import * as React from 'react';

import { fetchAndProcessSvg } from './SvgCache';
import {
  modelIcon,
  modelIconStyles,
  providerIcon,
  providerIconStyles,
} from './utils';

interface Props {
  /**
   * Optional accessible name; defaults to an empty string (decorative icon).
   */
  alt?: string;
  /**
   * Optional CSS class applied to the rendered element.
   */
  className?: string;
  /**
   * Chooses which local slug switch to use when `value` is not a URL.
   * - `'model'` → `modelIcon`
   * - `'provider'` → `providerIcon` (+ theme-aware color styles)
   */
  kind: 'model' | 'provider';
  /**
   * Colour mode to use instead of the one from the MUI theme context. Needed
   * when the logo is rendered outside the app's ThemeProvider (e.g. CDS Select
   * item templates), which would otherwise get the default light theme.
   */
  mode?: 'dark' | 'light';
  /**
   * Extra inline styles merged on top of the slug-based theme styles.
   */
  style?: React.CSSProperties;
  /**
   * Either a full URL (http/https/data) pointing to a remote SVG/PNG **or**
   * a short slug matching the local `providerIcon`/`modelIcon` switch.
   */
  value: string | undefined;
}

const isUrl = (v: string) =>
  v.startsWith('http://') ||
  v.startsWith('https://') ||
  v.startsWith('data:') ||
  v.startsWith('/');

/**
 * Only SVG URLs can be fetched, sanitized, and inlined for theming. Non-SVG
 * URLs (e.g. `.png`/`.webp`) must never be fetched for inline use. We match the
 * `.svg` extension on the URL pathname (ignoring query strings / fragments),
 * and also accept `image/svg+xml` data URLs.
 */
const isSvgUrl = (v: string) => {
  if (v.startsWith('data:')) {
    return v.startsWith('data:image/svg+xml');
  }

  const pathname = v.split(/[?#]/)[0];
  return /\.svg$/i.test(pathname);
};

/**
 * Derives a single uppercase initial for the letter-circle fallback. Prefers
 * the accessible `alt` text, falling back to the last meaningful segment of the
 * URL/slug so we always have something to show.
 */
const initialFromValue = (alt: string, value: string): string => {
  const source =
    alt.trim() ||
    value
      .split(/[/?#]+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .pop() ||
    '';

  const firstChar = source.trim().charAt(0);
  return firstChar ? firstChar.toUpperCase() : '?';
};

const toCamelCase = (v: string) => {
  const segments = v.split(/[-_ ]+/).filter(Boolean);
  if (segments.length === 0) {
    return v;
  }

  return segments
    .map((segment, index) =>
      index === 0
        ? segment
        : `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`
    )
    .join('');
};

const candidateStyleKeysFromValue = (v: string): string[] => {
  // A malformed URL (e.g. `https://host/icons/model%ZZ.svg`) makes
  // `decodeURIComponent` throw. Fall back to the raw value so we don't crash.
  let decoded: string;
  try {
    decoded = decodeURIComponent(v);
  } catch {
    decoded = v;
  }

  const parts = decoded
    .split(/[/?#&=]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const candidates = new Set<string>();
  for (const part of parts) {
    const noExt = part.replace(/\.svg$/i, '');
    if (!noExt) {
      continue;
    }

    candidates.add(noExt);
    candidates.add(noExt.toLowerCase());
    candidates.add(noExt.replace(/[-_]+/g, ' '));
    candidates.add(toCamelCase(noExt));
  }

  return Array.from(candidates);
};

const resolveStyleKeyFromValue = (
  v: string,
  kind: 'model' | 'provider'
): { key: string; matched: boolean } => {
  const baseKey = styleKeyFromValue(v);
  const defaultProvider = providerIcon('__unknown_provider_sentinel__');
  const defaultModel = modelIcon('__unknown_model_sentinel__');

  const candidates = [baseKey, ...candidateStyleKeysFromValue(v)];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    if (kind === 'provider') {
      const icon = providerIcon(candidate);
      const matched =
        candidate.toLowerCase() === 'google' || icon !== defaultProvider;
      if (matched) {
        return { key: candidate, matched: true };
      }
    } else {
      const icon = modelIcon(candidate);
      if (icon !== defaultModel) {
        return { key: candidate, matched: true };
      }
    }
  }

  return { key: baseKey, matched: false };
};

const styleKeyFromValue = (v: string) => {
  if (!isUrl(v) || v.startsWith('data:')) {
    return v;
  }

  try {
    const pathname = v.startsWith('/') ? v : new URL(v).pathname;
    const fileName = pathname.split('/').pop();

    if (!fileName) {
      return v;
    }

    return decodeURIComponent(fileName).replace(/\.svg$/i, '');
  } catch {
    return v;
  }
};

/**
 * Renders an inference model / provider logo.
 *
 * The backend returns an image URL in `provider.provider_icon` / `model_icon`.
 * For known icons the SVG is fetched, inlined, and themed (so it picks up the
 * same light/dark CSS custom properties as the bundled icons). Because the icon
 * host doesn't send CORS headers, remote fetches are routed through the Vite dev
 * proxy (`/inference-icons`). Unknown icons are rendered as-is via `<img>`.
 * Short slug strings are still accepted and resolved via the local
 * `providerIcon` / `modelIcon` switch to keep older callers working.
 */
export const InferenceLogo = ({
  alt = '',
  className,
  kind,
  mode,
  style,
  value,
}: Props) => {
  const theme = useTheme();
  // Only the colour mode drives the per-icon colours, so an override needs
  // nothing from MUI.
  const iconColorMode = { palette: { mode: mode ?? theme.palette.mode } };

  const resolvedStyleKey = value
    ? resolveStyleKeyFromValue(value, kind)
    : { key: '', matched: false };
  const { key: styleKey, matched: hasMappedStyleKey } = resolvedStyleKey;

  const [svgMarkup, setSvgMarkup] = React.useState<null | string>(null);

  React.useEffect(() => {
    let cancelled = false;

    const loadSvg = async () => {
      if (!value || !isUrl(value) || !isSvgUrl(value) || !hasMappedStyleKey) {
        setSvgMarkup(null);
        return;
      }

      // Reset previous SVG immediately so we never show stale markup from a
      // prior URL while the next one is loading.
      setSvgMarkup(null);

      try {
        // Shared cache dedupes the fetch + sanitize + theme work across every
        // instance requesting the same URL.
        const themed = await fetchAndProcessSvg(value);

        if (!cancelled) {
          setSvgMarkup(themed);
        }
      } catch {
        // Fetch failed (CORS/opaque/invalid SVG). Leave svgMarkup null so the
        // render falls back to the bundled local icon.
        if (!cancelled) {
          setSvgMarkup(null);
        }
      }
    };

    void loadSvg();

    return () => {
      cancelled = true;
    };
  }, [value, hasMappedStyleKey]);

  // Themed circle showing the first initial. Used whenever we can't render a
  // real icon: no value, a non-SVG URL, or an unknown slug that isn't part of
  // our local fallback icon system.
  const renderLetterCircle = (initialSource: string) => {
    const dimension =
      style?.width ?? style?.height ?? style?.minWidth ?? '36px';

    return (
      <span
        aria-hidden={alt ? undefined : true}
        aria-label={alt || undefined}
        className={className}
        style={{
          alignItems: 'center',
          backgroundColor: theme.palette.primary.main,
          borderRadius: '50%',
          color: theme.palette.primary.contrastText,
          display: 'inline-flex',
          flexShrink: 0,
          fontFamily: theme.font.bold,
          fontSize: '0.875rem',
          height: dimension,
          justifyContent: 'center',
          lineHeight: 1,
          width: dimension,
          ...style,
        }}
      >
        {initialFromValue(alt, initialSource)}
      </span>
    );
  };

  if (!value) {
    // No icon provided. Fall back to a themed letter circle (uses `alt` for the
    // initial) so the logo area is never empty.
    return alt ? renderLetterCircle(alt) : null;
  }

  const mappedThemeStyle =
    kind === 'provider'
      ? providerIconStyles(styleKey, iconColorMode)
      : modelIconStyles(styleKey, iconColorMode);

  const defaultSvgThemeStyle: React.CSSProperties = {
    '--color-a': theme.palette.primary.main,
    '--color-b': theme.palette.primary.light,
    '--color-c': theme.palette.primary.dark,
    '--open-ai-light': theme.palette.primary.light,
    '--open-ai-dark': theme.palette.primary.dark,
  } as React.CSSProperties;

  const themeStyle = {
    ...defaultSvgThemeStyle,
    ...(mappedThemeStyle as React.CSSProperties),
  };

  if (isUrl(value)) {
    // Non-SVG URLs (e.g. `.png`/`.webp`) can't be inlined or themed. Instead of
    // rendering a raw bitmap, show a themed circle with the first initial so the
    // logo area stays visually consistent with our icon treatment.
    if (!isSvgUrl(value)) {
      return renderLetterCircle(value);
    }

    // Unknown SVG URLs (valid SVG, but not mapped to a known style key) render
    // as-is via <img> — no remapping/theming.
    if (!hasMappedStyleKey) {
      return (
        <img
          alt={alt}
          className={className}
          src={value}
          style={{ objectFit: 'contain', ...style }}
        />
      );
    }

    // If the remote SVG was fetched + sanitized, inline it so theme styles on
    // the wrapper cascade in.
    if (svgMarkup) {
      return (
        <span
          aria-hidden={alt ? undefined : true}
          aria-label={alt || undefined}
          className={className}
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
          style={{
            alignItems: 'center',
            display: 'inline-flex',
            justifyContent: 'center',
            ...(themeStyle as React.CSSProperties),
            ...style,
          }}
        />
      );
    }

    // Otherwise (still loading, or the fetch failed due to CORS/opaque/invalid
    // SVG) fall back to the bundled local icon when we have one, so the logo is
    // always visible and themed. Only if we don't bundle it do we render the
    // remote URL directly as an <img>.
    const FallbackComponent =
      kind === 'provider' ? providerIcon(styleKey) : modelIcon(styleKey);

    if (FallbackComponent) {
      return (
        <FallbackComponent
          aria-hidden={alt ? undefined : true}
          aria-label={alt || undefined}
          className={className}
          style={{ ...(themeStyle as React.CSSProperties), ...style }}
        />
      );
    }

    return (
      <img
        alt={alt}
        className={className}
        src={value}
        style={{ objectFit: 'contain', ...style }}
      />
    );
  }

  // Slug branch. If the slug doesn't map to a known icon in our local fallback
  // system, show the themed letter circle instead of the default icon.
  if (!hasMappedStyleKey) {
    return renderLetterCircle(value);
  }

  const Component =
    kind === 'provider' ? providerIcon(value) : modelIcon(value);
  if (!Component) {
    return renderLetterCircle(value);
  }

  // Render the raw SVG component directly (not through MUI `SvgIcon`) so it
  // keeps its native viewBox / intrinsic sizing and picks up the CSS custom
  // properties set by `providerIconStyles`.
  return (
    <Component
      className={className}
      style={{ ...(themeStyle as React.CSSProperties), ...style }}
    />
  );
};
