import {afterEach, describe, expect, it, vi} from 'vitest';
import {api, ApiError} from '../lib/api';

afterEach(() => {vi.unstubAllGlobals(); document.cookie = 'csrftoken=; max-age=0; path=/';});

describe('API client', () => {
  it('sends CSRF and same-origin credentials on a mutation', async () => {
    document.cookie = 'csrftoken=test-token; path=/';
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({id: 4}), {status: 201, headers: {'Content-Type': 'application/json'}}));
    vi.stubGlobal('fetch', fetchMock);
    expect(await api('/customers/', {method: 'POST', body: JSON.stringify({full_name: 'آرمان'})})).toEqual({id: 4});
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/customers/');
    expect(options.credentials).toBe('same-origin');
    expect(options.headers.get('X-CSRFToken')).toBe('test-token');
    expect(options.headers.get('Content-Type')).toBe('application/json');
  });
  it('retains the response status and validation details', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({email: ['تکراری']}), {status: 400})));
    try { await api('/customers/', {method: 'POST', body: '{}'}); throw new Error('expected rejection'); }
    catch (error) {expect(error).toBeInstanceOf(ApiError); expect((error as ApiError).status).toBe(400); expect((error as ApiError).details).toEqual({email: ['تکراری']});}
  });
  it('handles empty 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, {status: 204})));
    expect(await api('/auth/logout/', {method: 'POST'})).toBeUndefined();
  });
});
