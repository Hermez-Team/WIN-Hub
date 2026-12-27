import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_KEY, apiRequest, getAuthToken, setAuthToken } from './apiClient';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('apiClient', () => {
  const assignSpy = vi.fn();

  beforeEach(() => {
    assignSpy.mockReset();
    vi.stubGlobal('window', {
      localStorage: createMemoryStorage(),
      location: { pathname: '/booking', search: '', assign: assignSpy },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('attaches Authorization Bearer header when JWT token is present', async () => {
    setAuthToken('jwt-test-token');
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchSpy);

    const data = await apiRequest<{ ok: boolean }>('/auth/me');
    expect(data).toEqual({ ok: true });

    const [, init] = fetchSpy.mock.calls[0];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-test-token');
  });

  it('handles 204 No Content cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );

    const res = await apiRequest<void>('/events/evt-1', { method: 'DELETE' });
    expect(res).toBeUndefined();
  });

  it('clears JWT session and redirects to /auth on 401 Unauthorized', async () => {
    setAuthToken('expired-jwt');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            timestamp: '2026-12-24T12:00:00Z',
            status: 401,
            error: 'Unauthorized',
            message: 'Token expired',
            path: '/bookings',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(apiRequest('/bookings')).rejects.toMatchObject({
      status: 401,
      message: 'Token expired',
    });
    expect(getAuthToken()).toBeNull();
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(assignSpy).toHaveBeenCalledWith('/auth?redirect=%2Fbooking');
  });

  it('does not redirect unauthenticated guests on 401 from public pages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            timestamp: '2026-12-24T12:00:00Z',
            status: 401,
            error: 'Unauthorized',
            message: 'Authentication required',
            path: '/spaces',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(apiRequest('/spaces')).rejects.toMatchObject({ status: 401 });
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('preserves JWT session and throws structured error on 403 Forbidden', async () => {
    setAuthToken('staff-jwt');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(null, { status: 403, statusText: 'Forbidden' }),
      ),
    );

    await expect(apiRequest('/events', { method: 'POST' })).rejects.toMatchObject({
      status: 403,
      error: 'Forbidden',
    });
    expect(getAuthToken()).toBe('staff-jwt');
    expect(assignSpy).not.toHaveBeenCalled();
  });
});
