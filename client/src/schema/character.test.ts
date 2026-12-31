import testWorld from '@/worlds/test-world.json';
import { formatJsonPath } from '@/utils/json-path';
import { beforeAll, describe, expect, it } from 'vitest';
import { sampleCharacter } from './__fixtures__/sample-character';
import { validFields } from '@/utils/character/character-fields';
import { parseCharacter, parseWorld, type World } from './index';

let world: World;

beforeAll(() => {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    world = result.value;
});

function errorPaths(input: unknown): string[] {
    const result = parseCharacter(input, world);
    return result.ok ? [] : result.errors.map((error) => error.path);
}

function withField(bind: string, value: unknown) {
    const character = sampleCharacter();
    (character.fields as Record<string, unknown>)[bind] = value;
    return character;
}

describe('parseCharacter', () => {
    it('accepts a sample character', () => {
        const result = parseCharacter(sampleCharacter(), world);
        expect(result.ok ? [] : result.errors).toEqual([]);
        expect(result.ok && result.value.fields.path).toBe('wizard');
    });

    it('never throws on junk', () => {
        for (const junk of [null, 'x', { schemaVersion: 2 }]) expect(parseCharacter(junk, world).ok).toBe(false);
    });

    it('takes an optional ISO editedAt, and refuses one that is not an ISO time', () => {
        const edited = parseCharacter({ ...sampleCharacter(), editedAt: '2026-03-01T10:00:00.000Z' }, world);
        expect(edited.ok && edited.value.editedAt).toBe('2026-03-01T10:00:00.000Z');
        expect(errorPaths({ ...sampleCharacter(), editedAt: 'yesterday' })).toEqual(['editedAt']);
    });

    it('rejects a character from another world', () => {
        const character = { ...sampleCharacter(), worldId: 'other-world' };
        expect(errorPaths(character)).toEqual(['worldId']);
    });

    it('rejects fields no block binds', () => {
        expect(errorPaths(withField('identity.player', 'Sam'))).toEqual(['fields["identity.player"]']);
    });

    it.each([
        ['identity.name', 42],
        ['heritage.wises', ['a', 'b', 'c', 'd']],
        ['path', 'bard'],
        ['background', ['hunter']],
        ['heritage.folk', ''],
        ['personality.traits', { plus: ['Brave', 'Rash', 'Quiet'], minus: [] }],
        ['personality.traits', { plus: ['Brave'], minus: ['Brave'] }],
        ['personality.desires', { plus: ['Cake'], minus: [] }],
        ['talents.chosen', ['spellcraft', 'pyromancy']],
        ['talents.chosen', ['spellcraft', 'bulwark', 'countermagic']],
        ['talents.mastered-theorem.theorem', 'Fire Ray'],
        ['talents.weapon-mastery.style', 'polearms'],
        ['stats', { brawn: 4 }],
        ['stats', { brawn: 3, agility: 3, wits: 3, presence: 1 }],
        ['stats', { luck: 2 }]
    ])('rejects a wrong value for %s: %j', (bind, value) => {
        const paths = errorPaths(withField(bind, value));
        expect(paths.length).toBeGreaterThan(0);
        const prefix = formatJsonPath(['fields', bind]);
        expect(paths.every((path) => path.startsWith(prefix))).toBe(true);
    });

    it('takes a background of the player’s own in the text input that shares the choice’s bind', () => {
        expect(errorPaths(withField('background', 'Lamplighter'))).toEqual([]);
        expect(validFields({ background: 'Lamplighter' }, world)).toEqual({ background: 'Lamplighter' });
    });
});
