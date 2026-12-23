import { parseCharacter, parseWorld, type Character, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { characterSummary } from './character-summary';

function world(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error('test world is invalid');
    return result.value;
}

function character(fields: Record<string, unknown>): Character {
    const result = parseCharacter({ ...sampleCharacter(), fields }, world());
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('characterSummary', () => {
    it('summarizes a complete character with the path name from the world', () => {
        const summary = characterSummary(character(sampleCharacter().fields), world(), 'Unnamed');
        expect(summary).toEqual({
            id: 'sample-ilsa',
            path: 'Wizard',
            name: 'Ilsa',
            portrait: null,
            world: world().name
        });
    });

    it('carries the time the character was last edited, when it has one', () => {
        const edited = { ...character({}), editedAt: '2026-03-01T10:00:00.000Z' };
        expect(characterSummary(edited, world(), 'Unnamed').editedAt).toBe('2026-03-01T10:00:00.000Z');
        expect('editedAt' in characterSummary(character({}), world(), 'Unnamed')).toBe(false);
    });

    it('leaves the path empty when none is chosen', () => {
        const summary = characterSummary(character({ 'identity.name': ' Vera ' }), world(), 'Unnamed');
        expect(summary).toEqual({ id: 'sample-ilsa', path: '', name: 'Vera', portrait: null, world: world().name });
    });

    it('names a blank character with the fallback', () => {
        const summary = characterSummary(character({}), world(), 'Unnamed');
        expect(summary).toMatchObject({ name: 'Unnamed', path: '' });
    });

    it('shows the path name from the world', () => {
        const summary = characterSummary(character({ path: 'fighter' }), world(), 'x');
        expect(summary.path).toBe('Fighter');
    });

    it('shows a built-in portrait or an https image, and nothing for anything else', () => {
        // Built straight, not parsed, so a value the picker would reject reaches the summary too.
        const portrait = (value: unknown) =>
            characterSummary({ ...character({}), fields: { 'identity.portrait': value as string } }, world(), 'x')
                .portrait;
        expect(portrait('high-fantasy.dwarf-cleric')).toMatch(/portraits\/high-fantasy\/dwarf-cleric\.jpg$/);
        expect(portrait('https://example.com/me.png')).toBe('https://example.com/me.png');
        expect(portrait('http://example.com/me.png')).toBeNull();
        expect(portrait('javascript:alert(1)')).toBeNull();
        expect(portrait(undefined)).toBeNull();
    });
});
