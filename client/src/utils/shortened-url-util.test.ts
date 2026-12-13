import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEntry, getEntry } from './shortened-url-util';

function mockFetch(status: number, body: unknown) {
    const fn = vi.fn().mockResolvedValue({
        ok: status >= 200 && status < 300,
        status,
        statusText: 'x',
        json: async () => body
    });
    vi.stubGlobal('fetch', fn);
    return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('createEntry', () => {
    it('returns the semantic id and posts { body }', async () => {
        const fn = mockFetch(201, { semanticId: 'brave-fox' });
        await expect(createEntry('abc')).resolves.toBe('brave-fox');
        expect(JSON.parse(fn.mock.calls[0][1].body)).toEqual({ body: 'abc' });
    });
    it('rejects on non-2xx', async () => {
        mockFetch(500, { error: 'x' });
        await expect(createEntry('abc')).rejects.toThrow();
    });
    it('rejects on a bad response shape', async () => {
        mockFetch(201, { semanticId: 5 });
        await expect(createEntry('abc')).rejects.toThrow();
    });
    it('rejects on network error', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')));
        await expect(createEntry('abc')).rejects.toThrow();
    });
});

describe('getEntry', () => {
    it('returns the stored data', async () => {
        const fn = mockFetch(200, { data: 'abc' });
        await expect(getEntry('brave fox')).resolves.toBe('abc');
        expect(fn.mock.calls[0][0]).toContain('/brave%20fox');
    });
    it('rejects on 404', async () => {
        mockFetch(404, { error: 'Not found' });
        await expect(getEntry('nope')).rejects.toThrow();
    });
    it('rejects on a bad response shape', async () => {
        mockFetch(200, { data: null });
        await expect(getEntry('x')).rejects.toThrow();
        mockFetch(200, {});
        await expect(getEntry('x')).rejects.toThrow();
    });
});
