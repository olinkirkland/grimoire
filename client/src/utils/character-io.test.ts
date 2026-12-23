import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { parseCharacter } from '@/schema/character';
import { parseWorld } from '@/schema/parse-world';
import type { World } from '@/schema/world';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { exportFileName, readCharacter, readCharacterText, withSnapshot } from './character-io';

function loadWorld(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error('test world is invalid');
    return result.value;
}

const world = loadWorld();
/** A library that holds only the test world. */
const library = (id: string) => (id === world.id ? world : null);

function exported() {
    const result = parseCharacter(sampleCharacter(), world);
    if (!result.ok) throw new Error('sample character is invalid');
    return withSnapshot(result.value, world);
}

describe('reading a character from outside', () => {
    it('accepts a good file and checks it against its library world', () => {
        const read = readCharacterText(JSON.stringify(exported()), library);
        expect(read.ok && read.fromSnapshot).toBe(false);
        expect(read.ok && read.world).toBe(world);
        expect(read.ok && read.character.fields['identity.name']).toBe('Ilsa');
    });

    it('rejects bad JSON', () => {
        expect(readCharacterText('{ "schemaVersion": 1,', library)).toEqual({ ok: false, error: 'bad-json' });
    });

    it('rejects the wrong shape', () => {
        expect(readCharacter({ name: 'Ilsa' }, library)).toEqual({ ok: false, error: 'bad-shape' });
        expect(readCharacter([], library)).toEqual({ ok: false, error: 'bad-shape' });
    });

    it('rejects answers the world does not allow', () => {
        const bad = { ...exported(), fields: { path: 'bard' } };
        expect(readCharacter(bad, library)).toEqual({ ok: false, error: 'invalid' });
    });

    it('drops only an unknown portrait, keeping the rest of the character', () => {
        const character = exported();
        const old = { ...character, fields: { ...character.fields, 'identity.portrait': 'woodland.badger-lord' } };
        const read = readCharacter(old, library);
        expect(read.ok).toBe(true);
        if (!read.ok) return;
        expect(read.character.fields).not.toHaveProperty('identity.portrait');
        expect(read.character.fields['identity.name']).toBe('Ilsa');
        expect(read.character.fields).toEqual(character.fields);
    });

    it('reads a character whose world is not in the library through its snapshot', () => {
        const character = exported();
        const foreign = {
            ...character,
            worldId: 'elsewhere',
            worldSnapshot: { ...character.worldSnapshot, world: { id: 'elsewhere', name: 'Elsewhere' } }
        };
        const read = readCharacter(foreign, library);
        expect(read.ok && read.fromSnapshot).toBe(true);
        expect(read.ok && read.world.name).toBe('Elsewhere');
        // Without the snapshot it can't be read at all.
        expect(readCharacter({ ...foreign, worldSnapshot: {} }, library)).toEqual({ ok: false, error: 'no-world' });
    });

    it('fills the snapshot and drops stale answers on the way out', () => {
        const result = parseCharacter(sampleCharacter(), world);
        if (!result.ok) throw new Error('sample character is invalid');
        const out = withSnapshot(result.value, world);
        expect(Object.keys(out.worldSnapshot)).toEqual(['world', 'steps', 'talents', 'paths', 'lists']);
        expect(out.fields).toEqual(result.value.fields);
    });

    it('names the export file after the character', () => {
        expect(exportFileName('Ilsa')).toBe('Ilsa.grimoire.json');
        expect(exportFileName('  a/b:c? ')).toBe('abc.grimoire.json');
        expect(exportFileName('')).toBe('character.grimoire.json');
        expect(exportFileName(undefined)).toBe('character.grimoire.json');
    });
});
