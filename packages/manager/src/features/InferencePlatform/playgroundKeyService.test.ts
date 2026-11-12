import { createApiKey, updateApiKey } from '@linode/api-v4';
import { vi } from 'vitest';

import {
  clearStoredPlaygroundKey,
  createPlaygroundKey,
  getOrCreatePlaygroundKey,
  getStoredPlaygroundKey,
  rotatePlaygroundKey,
  storePlaygroundKey,
} from './playgroundKeyService';

import type { CreateApiKeyResponse } from '@linode/api-v4';

// Mock the API functions
vi.mock('@linode/api-v4', () => ({
  createApiKey: vi.fn(),
  updateApiKey: vi.fn(),
}));

// Mock sessionStorage
const mockSessionStorage = (() => {
  let store: Record<string, string> = {};
  return {
    clear: () => {
      store = {};
    },
    getItem: (key: string) => store[key] || null,
    removeItem: (key: string) => {
      delete store[key];
    },
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Constants
const STORAGE_KEY = 'inference_playground_key_testuser';
const TEST_KEY = 'sk-aka-test-key';
const TEST_KEY_FULL = 'sk-aka-test-key-full';
const ROTATED_KEY = 'sk-aka-rotated-key';
const REPLACEMENT_KEY = 'replacement-key';
const REVOKED_KEY_ERROR = [
  { reason: 'Cannot update a revoked key.', field: 'id' },
];
const DELETED_KEY_ERROR = [{ reason: 'Unauthorized' }];
const TEST_EXPIRY = '2026-06-26T10:15:00Z';
const authorization = {
  authorizeRotation: vi.fn().mockResolvedValue(true),
  canCreatePlayground: true,
};

const mockKeyResponse: CreateApiKeyResponse = {
  allowed_models: ['*'],
  created: '2026-06-26T10:00:00Z',
  description: '',
  expiry: TEST_EXPIRY,
  id: 123,
  key: TEST_KEY_FULL,
  key_prefix: 'sk-aka-test',
  key_type: 'playground',
  label: 'playground-testuser-abc123',
  last_used: null,
  status: 'active',
  updated: '2026-06-26T10:00:00Z',
};

const createStoredKey = (overrides: Record<string, unknown> = {}) => ({
  expiry: TEST_EXPIRY,
  id: 123,
  key: TEST_KEY,
  status: 'active',
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  authorization.authorizeRotation.mockResolvedValue(true);
  mockSessionStorage.clear();
});

// ---------------------------------------------------------------------------
// getStoredPlaygroundKey
// ---------------------------------------------------------------------------

describe('concurrent Playground credential preparation', () => {
  beforeEach(() => vi.stubEnv('COMPUTE_INFERENCE_API_KEY', ''));
  afterEach(() => vi.unstubAllEnvs());

  it.each(['rotation', 'creation'])(
    'shares one pending %s between callers',
    async (operation) => {
      let resolveResponse!: (response: CreateApiKeyResponse) => void;
      const response = new Promise<CreateApiKeyResponse>((resolve) => {
        resolveResponse = resolve;
      });
      if (operation === 'rotation') {
        storePlaygroundKey(
          { ...mockKeyResponse, status: 'expired' },
          'testuser'
        );
        vi.mocked(updateApiKey).mockReturnValueOnce(response);
      } else {
        vi.mocked(createApiKey).mockReturnValueOnce(response);
      }
      const first = getOrCreatePlaygroundKey('testuser', authorization);
      const report = vi.fn();
      const retry = getOrCreatePlaygroundKey('testuser', authorization, report);
      await Promise.resolve();
      expect(report).toHaveBeenCalledWith(
        'Waiting for your Playground API key...'
      );
      expect(
        operation === 'rotation' ? updateApiKey : createApiKey
      ).toHaveBeenCalledOnce();
      resolveResponse({ ...mockKeyResponse, key: ROTATED_KEY, expiry: null });
      await expect(first).resolves.toBe(ROTATED_KEY);
      await expect(retry).resolves.toBe(ROTATED_KEY);
      await expect(
        getOrCreatePlaygroundKey('testuser', authorization)
      ).resolves.toBe(ROTATED_KEY);
      expect(
        operation === 'rotation' ? updateApiKey : createApiKey
      ).toHaveBeenCalledOnce();
      expect(getStoredPlaygroundKey('testuser')?.key).toBe(ROTATED_KEY);
    }
  );

  it('waits for another user without sharing or overwriting their credentials', async () => {
    let resolveResponse!: (response: CreateApiKeyResponse) => void;
    vi.mocked(createApiKey).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveResponse = resolve;
      })
    );
    const otherKey = {
      ...mockKeyResponse,
      id: 456,
      key: 'other-user-key',
      expiry: null,
    };
    storePlaygroundKey(otherKey, 'otheruser');

    const first = getOrCreatePlaygroundKey('testuser', authorization);
    const second = getOrCreatePlaygroundKey('otheruser', authorization);
    expect(createApiKey).toHaveBeenCalledOnce();
    resolveResponse({ ...mockKeyResponse, expiry: null });

    await expect(first).resolves.toBe(TEST_KEY_FULL);
    await expect(second).resolves.toBe(otherKey.key);
    expect(createApiKey).toHaveBeenCalledOnce();
    expect(getStoredPlaygroundKey('testuser')).toEqual({
      expiry: null,
      id: mockKeyResponse.id,
      key: TEST_KEY_FULL,
      status: mockKeyResponse.status,
    });
    expect(getStoredPlaygroundKey('otheruser')).toEqual({
      expiry: null,
      id: otherKey.id,
      key: otherKey.key,
      status: otherKey.status,
    });
  });

  it('preserves another user storage during permission lookup recovery', async () => {
    const otherKey = createStoredKey({
      id: 456,
      key: 'other-user-key',
      expiry: null,
    });
    mockSessionStorage.setItem(
      'inference_playground_key_otheruser',
      JSON.stringify(otherKey)
    );
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    authorization.authorizeRotation.mockRejectedValueOnce(
      new Error('Lookup failed')
    );
    vi.mocked(createApiKey).mockImplementationOnce(async () => {
      expect(getStoredPlaygroundKey('testuser')).toBeNull();
      expect(getStoredPlaygroundKey('otheruser')).toEqual(otherKey);
      return { ...mockKeyResponse, expiry: null };
    });

    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(TEST_KEY_FULL);
    expect(updateApiKey).not.toHaveBeenCalled();
    expect(getStoredPlaygroundKey('otheruser')).toEqual(otherKey);
  });

  it('releases failed preparation so a subsequent caller can retry', async () => {
    let rejectResponse!: (error: Error) => void;
    vi.mocked(createApiKey).mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectResponse = reject;
      })
    );
    const first = getOrCreatePlaygroundKey('testuser', authorization);
    const retry = getOrCreatePlaygroundKey('testuser', authorization);
    const results = Promise.allSettled([first, retry]);
    const error = new Error('Creation failed');
    rejectResponse(error);
    expect(await results).toEqual([
      { status: 'rejected', reason: error },
      { status: 'rejected', reason: error },
    ]);
    vi.mocked(createApiKey).mockResolvedValueOnce(mockKeyResponse);
    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(TEST_KEY_FULL);
    expect(createApiKey).toHaveBeenCalledTimes(2);
  });

  it('rechecks a waiting caller permission before returning credentials', async () => {
    let resolveResponse!: (response: CreateApiKeyResponse) => void;
    vi.mocked(createApiKey).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveResponse = resolve;
      })
    );
    const first = getOrCreatePlaygroundKey('testuser', authorization);
    let allowed = true;
    const retry = getOrCreatePlaygroundKey('testuser', {
      authorizeRotation: authorization.authorizeRotation,
      get canCreatePlayground() {
        return allowed;
      },
    });
    const denied = expect(retry).rejects.toThrow('permission');
    allowed = false;
    resolveResponse(mockKeyResponse);
    await first;
    await denied;
    expect(createApiKey).toHaveBeenCalledOnce();
  });
});

describe('getStoredPlaygroundKey', () => {
  it('returns null when no key is stored', () => {
    const result = getStoredPlaygroundKey('testuser');
    expect(result).toBeNull();
  });

  it('returns the stored key when valid', () => {
    const storedKey = createStoredKey();
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const result = getStoredPlaygroundKey('testuser');
    expect(result).toEqual(storedKey);
  });

  it('returns null and clears storage when key is revoked', () => {
    const storedKey = createStoredKey({ status: 'revoked' });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const result = getStoredPlaygroundKey('testuser');
    expect(result).toBeNull();
    expect(mockSessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("does not return another user's key (per-user storage isolation)", () => {
    const storedKey = createStoredKey();
    mockSessionStorage.setItem(
      'inference_playground_key_otheruser',
      JSON.stringify(storedKey)
    );

    // Current user has no key of their own
    const result = getStoredPlaygroundKey('testuser');
    expect(result).toBeNull();
    // The other user's key remains untouched
    expect(
      mockSessionStorage.getItem('inference_playground_key_otheruser')
    ).not.toBeNull();
  });

  it('returns null and clears storage when JSON is invalid', () => {
    mockSessionStorage.setItem(STORAGE_KEY, 'invalid-json');

    const result = getStoredPlaygroundKey('testuser');
    expect(result).toBeNull();
    expect(mockSessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('returns expired key (caller decides to rotate)', () => {
    const expiredKey = createStoredKey({
      expiry: '2020-01-01T00:00:00Z',
      status: 'expired',
    });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(expiredKey));

    const result = getStoredPlaygroundKey('testuser');
    expect(result).toEqual(expiredKey);
  });
});

// ---------------------------------------------------------------------------
// storePlaygroundKey
// ---------------------------------------------------------------------------

describe('storePlaygroundKey', () => {
  it('stores the key in session storage', () => {
    storePlaygroundKey(mockKeyResponse, 'testuser');

    const stored = mockSessionStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();

    const parsed = JSON.parse(stored!);
    expect(parsed).toEqual({
      expiry: mockKeyResponse.expiry,
      id: mockKeyResponse.id,
      key: mockKeyResponse.key,
      status: mockKeyResponse.status,
    });
  });
});

// ---------------------------------------------------------------------------
// clearStoredPlaygroundKey
// ---------------------------------------------------------------------------

describe('clearStoredPlaygroundKey', () => {
  it('removes the key from session storage', () => {
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify({ key: 'test' }));

    clearStoredPlaygroundKey('testuser');

    expect(mockSessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// createPlaygroundKey
// ---------------------------------------------------------------------------

describe('createPlaygroundKey', () => {
  it('creates a new playground key with generated label', async () => {
    vi.mocked(createApiKey).mockResolvedValue(mockKeyResponse);

    const result = await createPlaygroundKey('testuser', true);

    expect(createApiKey).toHaveBeenCalledWith({
      key_type: 'playground',
      label: expect.stringMatching(/^playground-testuser-[a-z0-9]+$/),
    });
    expect(result).toEqual(mockKeyResponse);
  });

  it('stores the created key in session storage', async () => {
    vi.mocked(createApiKey).mockResolvedValue(mockKeyResponse);

    await createPlaygroundKey('testuser', true);
    const stored = mockSessionStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored!);
    expect(parsed.key).toBe(mockKeyResponse.key);
  });

  it('rejects creation without explicit permission', async () => {
    await expect(createPlaygroundKey('testuser', false)).rejects.toThrow(
      'permission'
    );
    expect(createApiKey).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// rotatePlaygroundKey
// ---------------------------------------------------------------------------

describe('rotatePlaygroundKey', () => {
  it('rotates an existing playground key', async () => {
    const rotatedResponse: CreateApiKeyResponse = {
      ...mockKeyResponse,
      expiry: '2026-06-26T10:30:00Z',
      key: ROTATED_KEY,
      key_prefix: 'sk-aka-rotated',
    };
    vi.mocked(updateApiKey).mockResolvedValue(rotatedResponse);

    const result = await rotatePlaygroundKey(123, 'testuser');

    expect(updateApiKey).toHaveBeenCalledWith(123, {});
    expect(result).toEqual(rotatedResponse);
  });

  it('stores the rotated key in session storage', async () => {
    const rotatedResponse: CreateApiKeyResponse = {
      ...mockKeyResponse,
      key: ROTATED_KEY,
    };
    vi.mocked(updateApiKey).mockResolvedValue(rotatedResponse);

    await rotatePlaygroundKey(123, 'testuser');

    const stored = mockSessionStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored!);
    expect(parsed.key).toBe(ROTATED_KEY);
  });
});

// ---------------------------------------------------------------------------
// getOrCreatePlaygroundKey
// ---------------------------------------------------------------------------

describe('getOrCreatePlaygroundKey', () => {
  beforeEach(() => {
    vi.stubEnv('COMPUTE_INFERENCE_API_KEY', '');
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each(['', 'env-key'])(
    'denies access before env or cached keys (%s)',
    async (envKey) => {
      vi.stubEnv('COMPUTE_INFERENCE_API_KEY', envKey);
      storePlaygroundKey({ ...mockKeyResponse, expiry: null }, 'testuser');
      await expect(
        getOrCreatePlaygroundKey('testuser', {
          ...authorization,
          canCreatePlayground: false,
        })
      ).rejects.toThrow('permission');
      expect(createApiKey).not.toHaveBeenCalled();
      expect(updateApiKey).not.toHaveBeenCalled();
    }
  );

  it('returns env API key directly when COMPUTE_INFERENCE_API_KEY is set', async () => {
    vi.stubEnv('COMPUTE_INFERENCE_API_KEY', 'env-key');
    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe('env-key');
    expect(createApiKey).not.toHaveBeenCalled();
    expect(updateApiKey).not.toHaveBeenCalled();
  });
  it('returns stored key if valid and not expired', async () => {
    const futureExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const storedKey = createStoredKey({ expiry: futureExpiry });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe(TEST_KEY);
    expect(createApiKey).not.toHaveBeenCalled();
    expect(updateApiKey).not.toHaveBeenCalled();
  });

  it('rotates key if expired or expiring soon', async () => {
    const pastExpiry = new Date(Date.now() - 60 * 1000).toISOString();
    const storedKey = createStoredKey({ expiry: pastExpiry });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const rotatedResponse: CreateApiKeyResponse = {
      ...mockKeyResponse,
      key: ROTATED_KEY,
    };
    vi.mocked(updateApiKey).mockResolvedValue(rotatedResponse);

    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe(ROTATED_KEY);
    expect(updateApiKey).toHaveBeenCalledWith(123, {});
    expect(authorization.authorizeRotation).toHaveBeenCalledWith(123);
  });

  it('rotates key if server status is expired (even if timestamp has not expired)', async () => {
    // Key has a future expiry timestamp, but server marked it as 'expired'
    const futureExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const storedKey = createStoredKey({
      expiry: futureExpiry,
      status: 'expired',
    });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const rotatedResponse: CreateApiKeyResponse = {
      ...mockKeyResponse,
      key: ROTATED_KEY,
      status: 'active',
    };
    vi.mocked(updateApiKey).mockResolvedValue(rotatedResponse);

    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe(ROTATED_KEY);
    expect(updateApiKey).toHaveBeenCalledWith(123, {});
  });

  it.each([
    new Error('Key not found'),
    new TypeError('Failed to fetch'),
    [{ reason: 'Forbidden' }],
    { status: 403 },
    { status: 500 },
    [...REVOKED_KEY_ERROR, { reason: 'Forbidden' }],
    [...DELETED_KEY_ERROR, { reason: 'Forbidden' }],
  ])('creates a replacement after a rotation failure: %s', async (error) => {
    const pastExpiry = new Date(Date.now() - 60 * 1000).toISOString();
    const storedKey = createStoredKey({ expiry: pastExpiry });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    vi.mocked(updateApiKey).mockRejectedValue(error);
    const replacement = { ...mockKeyResponse, id: 456, key: REPLACEMENT_KEY };
    vi.mocked(createApiKey).mockResolvedValue(replacement);
    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(REPLACEMENT_KEY);
    expect(createApiKey).toHaveBeenCalledOnce();
    expect(getStoredPlaygroundKey('testuser')).toMatchObject({
      id: 456,
      key: REPLACEMENT_KEY,
    });
  });
});

describe.each([
  { state: 'revoked', error: REVOKED_KEY_ERROR },
  { state: 'deleted', error: DELETED_KEY_ERROR },
])('getOrCreatePlaygroundKey $state-key recovery', ({ error }) => {
  beforeEach(() => vi.stubEnv('COMPUTE_INFERENCE_API_KEY', ''));
  afterEach(() => vi.unstubAllEnvs());

  it('replaces an unusable backend key despite its stored active status', async () => {
    storePlaygroundKey(
      {
        ...mockKeyResponse,
        status: 'active',
        expiry: new Date(Date.now() - 60 * 1000).toISOString(),
      },
      'testuser'
    );
    vi.mocked(updateApiKey).mockRejectedValue(error);
    const replacement = { ...mockKeyResponse, id: 456, key: REPLACEMENT_KEY };
    vi.mocked(createApiKey).mockResolvedValue(replacement);

    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(REPLACEMENT_KEY);
    expect(updateApiKey).toHaveBeenCalledWith(123, {});
    expect(createApiKey).toHaveBeenCalledOnce();
    expect(getStoredPlaygroundKey('testuser')).toMatchObject({
      id: 456,
      key: REPLACEMENT_KEY,
    });
  });

  it('does not replace the key after account access is lost', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    let allowed = true;
    vi.mocked(updateApiKey).mockImplementationOnce(() => {
      allowed = false;
      return Promise.reject(error);
    });

    await expect(
      getOrCreatePlaygroundKey('testuser', {
        authorizeRotation: authorization.authorizeRotation,
        get canCreatePlayground() {
          return allowed;
        },
      })
    ).rejects.toThrow('permission');
    expect(createApiKey).not.toHaveBeenCalled();
    expect(getStoredPlaygroundKey('testuser')).toBeNull();
  });

  it('discards the unusable key even if replacement creation fails', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    vi.mocked(updateApiKey).mockRejectedValueOnce(error);
    const creationError = [{ reason: 'Key creation failed' }];
    vi.mocked(createApiKey).mockRejectedValueOnce(creationError);

    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).rejects.toBe(creationError);
    expect(getStoredPlaygroundKey('testuser')).toBeNull();

    vi.mocked(createApiKey).mockResolvedValueOnce(mockKeyResponse);
    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(TEST_KEY_FULL);
    expect(updateApiKey).toHaveBeenCalledOnce();
  });
});

describe('getOrCreatePlaygroundKey creation and progress', () => {
  beforeEach(() => vi.stubEnv('COMPUTE_INFERENCE_API_KEY', ''));
  afterEach(() => vi.unstubAllEnvs());

  it('creates new key if no stored key exists', async () => {
    vi.mocked(createApiKey).mockResolvedValue(mockKeyResponse);

    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe(mockKeyResponse.key);
    expect(createApiKey).toHaveBeenCalledWith({
      key_type: 'playground',
      label: expect.stringMatching(/^playground-testuser-[a-z0-9]+$/),
    });
  });

  it('reports creation progress before creating a key', async () => {
    const report = vi.fn();
    vi.mocked(createApiKey).mockImplementation(async () => {
      expect(report).toHaveBeenLastCalledWith(
        'Creating your Playground API key...'
      );
      return mockKeyResponse;
    });
    await getOrCreatePlaygroundKey('testuser', authorization, report);
    expect(report).toHaveBeenCalledOnce();
  });

  it('reports permission checking followed by renewal for an expired key', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    vi.mocked(updateApiKey).mockResolvedValue(mockKeyResponse);
    const report = vi.fn();
    await getOrCreatePlaygroundKey('testuser', authorization, report);
    expect(report.mock.calls).toEqual([
      ['Checking permission to renew your Playground API key...'],
      ['Renewing your Playground API key...'],
    ]);
  });

  it('returns stored key with no expiry (never expires)', async () => {
    const storedKey = createStoredKey({
      expiry: null,
      key: 'sk-aka-no-expiry-key',
    });
    mockSessionStorage.setItem(STORAGE_KEY, JSON.stringify(storedKey));

    const result = await getOrCreatePlaygroundKey('testuser', authorization);

    expect(result).toBe('sk-aka-no-expiry-key');
    expect(createApiKey).not.toHaveBeenCalled();
    expect(updateApiKey).not.toHaveBeenCalled();
  });
  it('creates a replacement without PUT when rotation is not allowed', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    authorization.authorizeRotation.mockResolvedValue(false);
    vi.mocked(createApiKey).mockResolvedValue(mockKeyResponse);
    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(TEST_KEY_FULL);
    expect(authorization.authorizeRotation).toHaveBeenCalledWith(123);
    expect(updateApiKey).not.toHaveBeenCalled();
    expect(createApiKey).toHaveBeenCalledOnce();
  });

  it.each([
    { error: [{ reason: 'Permission lookup failed' }] },
    { error: DELETED_KEY_ERROR },
  ])(
    'replaces the stored key without rotation after a permission lookup failure: $error',
    async ({ error }) => {
      storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
      authorization.authorizeRotation.mockRejectedValue(error);
      const replacement = { ...mockKeyResponse, id: 456, key: REPLACEMENT_KEY };
      vi.mocked(createApiKey).mockImplementationOnce(async () => {
        expect(getStoredPlaygroundKey('testuser')).toBeNull();
        return replacement;
      });
      await expect(
        getOrCreatePlaygroundKey('testuser', authorization)
      ).resolves.toBe(REPLACEMENT_KEY);
      expect(updateApiKey).not.toHaveBeenCalled();
      expect(createApiKey).toHaveBeenCalledOnce();
      expect(getStoredPlaygroundKey('testuser')).toMatchObject({ id: 456 });
    }
  );

  it('discards the key but does not create a replacement when account access is lost during the lookup', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    let allowed = true;
    const authorizeRotation = vi.fn().mockImplementation(async () => {
      allowed = false;
      throw new Error('Permission lookup failed');
    });

    await expect(
      getOrCreatePlaygroundKey('testuser', {
        authorizeRotation,
        get canCreatePlayground() {
          return allowed;
        },
      })
    ).rejects.toThrow('permission');
    expect(getStoredPlaygroundKey('testuser')).toBeNull();
    expect(updateApiKey).not.toHaveBeenCalled();
    expect(createApiKey).not.toHaveBeenCalled();
  });

  it('keeps the old key discarded after replacement creation fails and retries creation directly', async () => {
    storePlaygroundKey({ ...mockKeyResponse, status: 'expired' }, 'testuser');
    authorization.authorizeRotation.mockRejectedValue(
      new Error('Permission lookup failed')
    );
    const creationError = [{ reason: 'Key creation failed' }];
    vi.mocked(createApiKey).mockRejectedValueOnce(creationError);

    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).rejects.toBe(creationError);
    expect(getStoredPlaygroundKey('testuser')).toBeNull();

    vi.mocked(createApiKey).mockResolvedValueOnce(mockKeyResponse);
    await expect(
      getOrCreatePlaygroundKey('testuser', authorization)
    ).resolves.toBe(TEST_KEY_FULL);
    expect(authorization.authorizeRotation).toHaveBeenCalledOnce();
    expect(updateApiKey).not.toHaveBeenCalled();
    expect(createApiKey).toHaveBeenCalledTimes(2);
  });
});
