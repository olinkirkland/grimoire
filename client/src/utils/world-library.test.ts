import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { loadDocument, parseStoredWorld, readWorldText } from './world-library';

/** The test world as an old document had it: with book pages. */
function withPages() {
    const doc = JSON.parse(JSON.stringify(testWorld)) as typeof testWorld & { paths: { page?: number }[] };
    doc.paths[0].page = 12;
    return doc;
}

describe('old documents with book pages', () => {
    it('load without errors', () => {
        const loaded = loadDocument(withPages(), 'fallback');
        expect(loaded.errors).toEqual([]);
        expect('page' in loaded.world.paths[0]).toBe(false);
    });

    it('are cleaned when read back from the stored library', () => {
        const world = parseStoredWorld({ id: testWorld.id, value: withPages() }, 'other');
        expect('page' in (world?.paths as object[])[0]).toBe(false);
    });

    it('can be imported', () => {
        const result = readWorldText(JSON.stringify(withPages()));
        expect(result.ok).toBe(true);
    });
});
