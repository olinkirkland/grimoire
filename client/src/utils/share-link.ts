/**
 * Share links carry the whole character in the URL fragment: its JSON, compressed with the
 * browser's `deflate-raw` stream and written as base64url. The fragment never reaches a server.
 */

/** The most a share link may carry: the base64url payload, and the bytes it decompresses to. */
export const MAX_PAYLOAD_LENGTH = 256 * 1024;
export const MAX_DECOMPRESSED_BYTES = 256 * 1024;

async function pipe(
    bytes: Uint8Array,
    stream: CompressionStream | DecompressionStream,
    maxBytes = Infinity
): Promise<Uint8Array> {
    const writer = stream.writable.getWriter();
    // Not awaited: the write only settles once the output is read below.
    void writer.write(bytes).catch(() => undefined);
    void writer.close().catch(() => undefined);
    const reader = stream.readable.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        length += value.length;
        if (length > maxBytes) {
            void reader.cancel().catch(() => undefined);
            throw new Error('Too large');
        }
    }
    const out = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.length;
    }
    return out;
}

export function toBase64Url(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Throws on characters outside the base64url alphabet. */
export function fromBase64Url(text: string): Uint8Array {
    if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('Not base64url');
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** The fragment payload for `value` (any JSON). */
export async function encodeSharePayload(value: unknown): Promise<string> {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    return toBase64Url(await pipe(bytes, new CompressionStream('deflate-raw')));
}

export type DecodedShare = { ok: true; value: unknown } | { ok: false };

/** The JSON inside a payload, still unvalidated. Never throws: anything unreadable is `{ ok: false }`. */
export async function decodeSharePayload(payload: string): Promise<DecodedShare> {
    try {
        if (!payload || payload.length > MAX_PAYLOAD_LENGTH) return { ok: false };
        const bytes = await pipe(
            fromBase64Url(payload),
            new DecompressionStream('deflate-raw'),
            MAX_DECOMPRESSED_BYTES
        );
        return { ok: true, value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown };
    } catch {
        return { ok: false };
    }
}

/** The full link to a shared sheet: `<origin><base>sheet/shared#<payload>`. */
export function shareUrl(origin: string, base: string, payload: string): string {
    return `${origin}${base.endsWith('/') ? base : `${base}/`}sheet/shared#${payload}`;
}
