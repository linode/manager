/* eslint-disable testing-library/no-container, testing-library/no-node-access */
import { render, screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { InferenceLogo } from './InferenceLogo';
import { clearInferenceLogoCache } from './SvgCache';

const THEMED_SVG_MARKUP =
  '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z" fill="var(--color-a)" /></svg>';

describe('InferenceLogo', () => {
  beforeEach(() => {
    // The SVG cache is module-level and shared across tests. Clear it so cases
    // that fetch the same URL with different mocked responses stay isolated.
    clearInferenceLogoCache();
  });

  describe('URL branch', () => {
    it.each([
      ['https://example.com/x.png'],
      ['http://example.com/x.webp'],
      ['data:image/png;base64,AAA='],
      ['/local/path.png'],
    ])(
      'renders a letter-circle fallback (not an <img>) for a non-SVG URL (%s)',
      (url) => {
        const { container } = renderWithTheme(
          <InferenceLogo
            alt="Logo"
            kind="provider"
            style={{ height: 32, width: 32 }}
            value={url}
          />
        );
        // No raw bitmap is rendered for non-SVG URLs.
        expect(screen.queryByRole('img')).toBeNull();
        expect(container.querySelector('img')).toBeNull();
        // A themed circle with the first initial (and caller sizing) is shown.
        const circle = screen.getByLabelText('Logo');
        expect(circle.tagName.toLowerCase()).toBe('span');
        expect(circle).toHaveStyle({
          borderRadius: '50%',
          height: '32px',
          width: '32px',
        });
        expect(circle).toHaveTextContent('L');
      }
    );

    it('inlines SVG from URL so theme styles can apply like slug icons', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z" /></svg>',
      } as Response);

      const { container } = renderWithTheme(
        <InferenceLogo
          alt="remote provider logo"
          kind="provider"
          value="https://example.com/deepseek.svg"
        />
      );

      await screen.findByLabelText('remote provider logo');

      const wrapper = screen.getByLabelText('remote provider logo');
      expect(wrapper.tagName.toLowerCase()).toBe('span');
      expect(wrapper.getAttribute('style')).toContain('--color-a');
      expect(container.querySelector('img')).toBeNull();
      expect(wrapper.querySelector('svg')).not.toBeNull();

      fetchSpy.mockRestore();
    });

    it('strips root-level theme CSS variable overrides from the fetched SVG so theme colors apply', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          '<svg xmlns="http://www.w3.org/2000/svg" style="--color-a: hsl(255, 0%, 95%); --color-b: hsl(242, 0%, 0%);"><stop stop-color="var(--color-a)" /></svg>',
      } as Response);

      const { container } = renderWithTheme(
        <InferenceLogo
          alt="override provider logo"
          kind="provider"
          value="https://example.com/deepseek.svg"
        />
      );

      await screen.findByLabelText('override provider logo');

      const innerSvg = container.querySelector('span svg');
      expect(innerSvg).not.toBeNull();
      // The hardcoded root-level overrides should have been removed so the
      // wrapper's theme vars cascade in.
      expect(innerSvg?.getAttribute('style') ?? '').not.toContain('--color-a');

      fetchSpy.mockRestore();
    });

    it('infers provider style key from URL path when filename is generic', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => THEMED_SVG_MARKUP,
      } as Response);

      const { container } = renderWithTheme(
        <InferenceLogo
          alt="deepseek path logo"
          kind="provider"
          value="https://cdn.example.com/providers/deepseek/icon.svg"
        />
      );

      await screen.findByLabelText('deepseek path logo');

      const wrapper = screen.getByLabelText('deepseek path logo');
      expect(wrapper.getAttribute('style')).toContain('--color-a');
      expect(container.querySelector('img')).toBeNull();
      expect(wrapper.querySelector('svg')).not.toBeNull();

      fetchSpy.mockRestore();
    });

    it('falls back to the bundled local icon when SVG fetch fails but we have it in the codebase', async () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockRejectedValue(new Error('network/CORS'));

      const { container } = renderWithTheme(
        <InferenceLogo
          alt="failed svg"
          kind="provider"
          value="https://example.com/deepseek.svg"
        />
      );

      const svg = await screen.findByLabelText('failed svg');
      expect(svg.tagName.toLowerCase()).toBe('svg');
      expect(svg.getAttribute('style')).toContain('--color-a');
      expect(container.querySelector('img')).toBeNull();

      fetchSpy.mockRestore();
    });

    it('renders unknown URL SVGs as-is via <img>', () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');

      const { container } = renderWithTheme(
        <InferenceLogo
          alt="unknown themed svg"
          kind="model"
          value="https://cdn.example.com/icons/new-super-model.svg"
        />
      );

      const img = screen.getByRole('img', { name: 'unknown themed svg' });
      expect(img).toHaveAttribute(
        'src',
        'https://cdn.example.com/icons/new-super-model.svg'
      );
      expect(container.querySelector('svg')).toBeNull();
      expect(fetchSpy).not.toHaveBeenCalled();

      fetchSpy.mockRestore();
    });

    it.each([
      ['https://static.example.com/models/gemma.svg'],
      ['https://static.example.com/models/meta.svg'],
      ['https://static.example.com/models/zhipu.svg'],
    ])(
      'themes model icons whose URL filename matches a renamed style key (%s)',
      async (url) => {
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
          ok: true,
          status: 200,
          text: async () => THEMED_SVG_MARKUP,
        } as Response);

        const { container } = renderWithTheme(
          <InferenceLogo alt="matched model logo" kind="model" value={url} />
        );

        await screen.findByLabelText('matched model logo');

        const wrapper = screen.getByLabelText('matched model logo');
        expect(wrapper.tagName.toLowerCase()).toBe('span');
        expect(wrapper.getAttribute('style')).toContain('--color-a');
        expect(container.querySelector('img')).toBeNull();
        expect(wrapper.querySelector('svg')).not.toBeNull();

        fetchSpy.mockRestore();
      }
    );
  });

  describe('slug branch', () => {
    it('renders a bundled inline SVG for a known provider slug', () => {
      const { container } = renderWithTheme(
        <InferenceLogo kind="provider" value="meta" />
      );
      expect(container.querySelector('svg')).not.toBeNull();
      // No <img> element is rendered for slug values.
      expect(container.querySelector('img')).toBeNull();
    });

    it('renders a bundled inline SVG for a known model slug', () => {
      const { container } = renderWithTheme(
        <InferenceLogo kind="model" value="gemma4" />
      );
      expect(container.querySelector('svg')).not.toBeNull();
    });

    it('renders a letter-circle fallback for an unknown provider slug', () => {
      // Unknown slugs aren't part of our local fallback icon system, so we show
      // a themed circle with the first initial instead of a default icon.
      const { container } = renderWithTheme(
        <InferenceLogo alt="Nifty" kind="provider" value="not-a-real-slug" />
      );
      expect(container.querySelector('svg')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      const circle = screen.getByLabelText('Nifty');
      expect(circle.tagName.toLowerCase()).toBe('span');
      expect(circle).toHaveStyle({ borderRadius: '50%' });
      expect(circle).toHaveTextContent('N');
    });

    it('renders a letter-circle fallback for an unknown model slug', () => {
      const { container } = renderWithTheme(
        <InferenceLogo alt="Mystery" kind="model" value="not-a-real-slug" />
      );
      expect(container.querySelector('svg')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      const circle = screen.getByLabelText('Mystery');
      expect(circle).toHaveStyle({ borderRadius: '50%' });
      expect(circle).toHaveTextContent('M');
    });
  });
});

describe('InferenceLogo empty value', () => {
  it('renders nothing when value is undefined and no alt is provided', () => {
    const { container } = render(
      <InferenceLogo kind="provider" value={undefined} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when value is an empty string and no alt is provided', () => {
    const { container } = render(<InferenceLogo kind="provider" value="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders a letter-circle fallback when value is missing but alt is provided', () => {
    const { container } = renderWithTheme(
      <InferenceLogo alt="Acme" kind="provider" value={undefined} />
    );
    expect(container.querySelector('svg')).toBeNull();
    const circle = screen.getByLabelText('Acme');
    expect(circle).toHaveStyle({ borderRadius: '50%' });
    expect(circle).toHaveTextContent('A');
  });
});

describe('InferenceLogo caching', () => {
  beforeEach(() => {
    clearInferenceLogoCache();
  });

  it('caches the fetch + sanitize work so identical logos are only fetched once', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => THEMED_SVG_MARKUP,
    } as Response);

    renderWithTheme(
      <>
        <InferenceLogo
          alt="shared logo a"
          kind="provider"
          value="https://example.com/deepseek.svg"
        />
        <InferenceLogo
          alt="shared logo b"
          kind="provider"
          value="https://example.com/deepseek.svg"
        />
      </>
    );

    await screen.findByLabelText('shared logo a');
    await screen.findByLabelText('shared logo b');

    // Both instances share the cached result, so only one network request is
    // made even though two logos render.
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    fetchSpy.mockRestore();
  });
});
