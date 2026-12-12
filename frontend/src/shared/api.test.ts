import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch, clearSession, getToken, readSession, toQuery, writeSession } from './api';
import { jsonResponse } from '../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('toQuery', () => {
  it('drops empty values and encodes the rest', () => {
    expect(toQuery({ name: 'stand up', venue: undefined, category: '' })).toBe('?name=stand+up');
    expect(toQuery({})).toBe('');
  });
});

describe('session storage', () => {
  it('reads, writes and clears the session', () => {
    expect(readSession()).toBeNull();
    writeSession({ token: 'abc', user: { id: 'u1' } });
    expect(getToken()).toBe('abc');
    expect(readSession()).toEqual({ token: 'abc', user: { id: 'u1' } });
    clearSession();
    expect(getToken()).toBeNull();
  });

  it('ignores corrupt session data', () => {
    localStorage.setItem('stage-pass.session', '{not json');
    expect(readSession()).toBeNull();
  });
});

describe('apiFetch', () => {
  it('adds the bearer token and parses JSON', async () => {
    writeSession({ token: 'abc', user: {} });
    const fetchMock = vi.fn(async () => jsonResponse({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch<{ ok: boolean }>('/events');

    expect(result).toEqual({ ok: true });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer abc');
  });

  it('throws an ApiError carrying code, message and details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid input.',
              details: [{ field: 'email', message: 'Bad email.' }],
            },
          },
          400,
        ),
      ),
    );

    await expect(apiFetch('/auth/register', { method: 'POST' })).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid input.',
      details: [{ field: 'email', message: 'Bad email.' }],
    });
  });

  it('wraps network failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline');
      }),
    );

    await expect(apiFetch('/events')).rejects.toBeInstanceOf(ApiError);
    await expect(apiFetch('/events')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('handles empty 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })));
    await expect(apiFetch('/events/1')).resolves.toBeUndefined();
  });
});
