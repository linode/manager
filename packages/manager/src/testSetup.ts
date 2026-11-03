import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup, configure } from '@testing-library/react';
import { expect } from 'vitest';

import { server } from './mocks/testServer';

// Mock OAuth client BEFORE any other imports so axios interceptors don't run real auth
// callback logic (ensureAuthCallbacksHandled) during tests.
vi.mock('src/OAuth/oauthClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('src/OAuth/oauthClient')>();
  const realClient = actual.oauthClient;

  return {
    ...actual,
    oauthClient: {
      getIsLoggedInAsCustomer: () => realClient.getIsLoggedInAsCustomer(),
      getToken: () => realClient.getToken(),
      clearAuthDataFromStorage: vi.fn(),
      ensureAuthCallbacksHandled: vi.fn().mockResolvedValue(undefined),
      login: vi.fn(),
      logout: vi.fn().mockResolvedValue(undefined),
      responseMiddleware: vi.fn(),
    },
  };
});

// Mock LaunchDarkly provider BEFORE any other imports to prevent "window is not defined" errors
// The real launchDarklyProvider tries to access window in async callbacks which can
// cause intermittent test failures when those timeouts fire at inopportune moments
vi.mock('@akamai/compute-ui-core/feature-flags', () => {
  const mockProvider = () => ({
    getFlag: () => undefined,
    getFlags: () => ({}),
    identify: async () => {},
    start: async () => {},
    subscribe: () => () => {},
  });

  class MockFeatureFlagClient {
    provider: any;

    constructor(config: any) {
      this.provider = config?.provider ? config.provider() : mockProvider();
    }

    getFlag(key: string) {
      return this.provider.getFlag(key);
    }

    getFlags() {
      return this.provider.getFlags();
    }

    async identify(context: any) {
      return this.provider.identify(context);
    }

    async start() {
      return this.provider.start();
    }

    subscribe(callback: (flags: any) => void) {
      return this.provider.subscribe(callback);
    }
  }

  return {
    FeatureFlagClient: MockFeatureFlagClient,
    launchDarklyProvider: () => mockProvider,
  };
});

expect.extend(matchers);

// Configure testing-library timeouts for CI stability
configure({
  asyncUtilTimeout: process.env.CI ? 10000 : 5000, // Increase waitFor timeout in CI
});

afterEach(() => {
  cleanup();
});

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }), 30000); // 30s timeout for MSW setup
afterAll(() => server.close(), 30000); // 30s timeout for cleanup
afterEach(() => server.resetHandlers());

// @ts-expect-error this prevents some console errors
HTMLCanvasElement.prototype.getContext = () => {
  return 0;
};

/**
 * When we mock chartjs below, we need
 * to use a class component for Line,
 * bc our abstraction passes a ref to it.
 *
 * The tests will pass without this hack,
 * but there will be a console warning
 * reminding us that function components can't
 * have Refs.
 */

vi.mock('chart.js', () => ({
  _adapters: {
    _date: {
      override: vi.fn(),
    },
  },
  Chart: vi.fn(),
  defaults: {
    global: {
      defaultFontFamily: '',
      defaultFontSize: '',
      defaultFontStyle: '',
    },
  },
}));

vi.mock('highlight.js/lib/highlight', () => ({
  default: {
    configure: vi.fn(),
    highlightBlock: vi.fn(),
    registerLanguage: vi.fn(),
  },
}));

// JSDOM does not implement scroll/prompt; stub to avoid noisy stderr in CI.
window.scroll = vi.fn();
window.scrollTo = vi.fn();
window.prompt = vi.fn();

// Mock ResizeObserver for tests
global.ResizeObserver = class ResizeObserver {
  disconnect() {}
  observe() {}
  unobserve() {}
};

// JSDOM implements attachInternals() but omits ElementInternals methods such as
// setValidity and setFormValue.
// CDS web components call these on mount, which throws without this polyfill.
if (typeof ElementInternals !== 'undefined') {
  ElementInternals.prototype.setValidity ??= () => {};
  ElementInternals.prototype.setFormValue ??= () => {};
}

// @ts-expect-error Mock IntersectionObserver for tests
global.IntersectionObserver = class IntersectionObserver {
  disconnect() {}
  observe() {}
  unobserve() {}
};

/**
 ***************************************
 *  Custom matchers & matchers overrides
 ***************************************
 */

/**
 * Matcher override for toBeDisabled and toBeEnabled
 *
 * The reason for overriding those matchers is that we need to check for the aria-disabled attribute as well.
 * When a button is disabled, it will not necessarily have the `disabled` attribute. but it will have an aria-disabled attribute set to true.
 */
const ariaDisabledAttribute = 'aria-disabled';

const isElementDisabled = (element: HTMLElement) => {
  // We really only want to check for `aria-disabled` on buttons since this is a Cloud Manager customization
  return element.tagName.toLowerCase() === 'button'
    ? element.getAttribute(ariaDisabledAttribute) === 'true' ||
        element.hasAttribute('disabled')
    : element.hasAttribute('disabled');
};

interface HandleResult {
  condition: boolean;
  element: HTMLElement;
  expectedState: 'disabled' | 'enabled';
  thisInstance: any;
}

const handleResult = ({
  condition,
  element,
  expectedState,
  thisInstance,
}: HandleResult) => {
  const message = `${thisInstance?.utils?.printReceived(
    element ?? ''
  )}\n\n expected ${element?.tagName} to be ${expectedState}`;
  return condition
    ? {
        message: () => '',
        pass: true,
      }
    : {
        message: () => message,
        pass: false,
      };
};

expect.extend({
  toBeDisabled(this: any, element: HTMLElement) {
    const isDisabled = isElementDisabled(element);

    return handleResult({
      condition: isDisabled,
      element,
      expectedState: 'disabled',
      thisInstance: this,
    });
  },
  toBeEnabled(this: any, element: HTMLElement) {
    const isEnabled = !isElementDisabled(element);

    return handleResult({
      condition: isEnabled,
      element,
      expectedState: 'enabled',
      thisInstance: this,
    });
  },
});
