import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { describe, expect, it } from 'vitest';
import {
    MAX_DECOMPRESSED_BYTES,
    MAX_PAYLOAD_LENGTH,
    decodeSharePayload,
    encodeSharePayload,
    fromBase64Url,
    shareUrl,
    toBase64Url
} from './share-link';

describe('share link', () => {
    it('round-trips a character through the payload', async () => {
        const character = sampleCharacter();
        const payload = await encodeSharePayload(character);
        expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
        expect(await decodeSharePayload(payload)).toEqual({ ok: true, value: character });
    });

    it('round-trips text outside ASCII', async () => {
        const value = { name: 'Ælfrida “the Grey” 🐉' };
        expect(await decodeSharePayload(await encodeSharePayload(value))).toEqual({ ok: true, value });
    });

    it('compresses: the payload is shorter than the JSON', async () => {
        const json = JSON.stringify(sampleCharacter());
        expect((await encodeSharePayload(sampleCharacter())).length).toBeLessThan(json.length);
    });

    it.each([
        ['empty', ''],
        ['not base64url', 'abc+/=='],
        ['not deflate data', toBase64Url(new TextEncoder().encode('just some text'))]
    ])('rejects a %s payload', async (_, payload) => {
        expect(await decodeSharePayload(payload)).toEqual({ ok: false });
    });

    it('rejects a truncated payload', async () => {
        const payload = await encodeSharePayload(sampleCharacter());
        expect(await decodeSharePayload(payload.slice(0, payload.length / 2))).toEqual({ ok: false });
    });

    it('rejects compressed data that is not JSON', async () => {
        const stream = new CompressionStream('deflate-raw');
        const writer = stream.writable.getWriter();
        void writer.write(new TextEncoder().encode('{ nope'));
        void writer.close();
        const bytes = new Uint8Array(await new Response(stream.readable).arrayBuffer());
        expect(await decodeSharePayload(toBase64Url(bytes))).toEqual({ ok: false });
    });

    it('encodes base64url both ways', () => {
        const bytes = Uint8Array.from([0, 251, 255, 62, 63, 1]);
        const text = toBase64Url(bytes);
        expect(text).not.toMatch(/[+/=]/);
        expect(fromBase64Url(text)).toEqual(bytes);
    });

    it('builds the link under the app base', () => {
        expect(shareUrl('https://x.org', '/grimoire', 'abc')).toBe('https://x.org/grimoire/sheet/shared#abc');
        expect(shareUrl('https://x.org', '/grimoire/', 'abc')).toBe('https://x.org/grimoire/sheet/shared#abc');
    });

    it('rejects a payload longer than the cap', async () => {
        expect(await decodeSharePayload('A'.repeat(MAX_PAYLOAD_LENGTH + 1))).toEqual({ ok: false });
    });

    it('rejects a payload that decompresses past the cap, and accepts one just under', async () => {
        const over = await encodeSharePayload('a'.repeat(MAX_DECOMPRESSED_BYTES));
        expect(over.length).toBeLessThan(MAX_PAYLOAD_LENGTH);
        expect(await decodeSharePayload(over)).toEqual({ ok: false });
        const under = await encodeSharePayload('a'.repeat(MAX_DECOMPRESSED_BYTES - 10));
        expect(await decodeSharePayload(under)).toMatchObject({ ok: true });
    });
});
