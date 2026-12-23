import { parseWorld, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { validFields } from './character-fields';

const parsed = parseWorld(testWorld);
if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
const world: World = parsed.value;

const THEOREMS = 'talents.spellcraft.theorems';

describe('stale talent answers', () => {
    it('keeps a Wizard’s Spellcraft answers', () => {
        const { fields } = sampleCharacter();
        const kept = validFields(fields, world);
        expect(kept[THEOREMS]).toEqual(fields[THEOREMS]);
        expect(kept['talents.mastered-theorem.theorem']).toBe('Slime Wall');
    });

    it('drops the theorems when the path switches to Fighter, keeping other fields', () => {
        const { fields } = sampleCharacter();
        const kept = validFields({ ...fields, path: 'fighter' }, world);
        expect(kept[THEOREMS]).toBeUndefined();
        expect(kept['identity.name']).toBe('Ilsa');
        expect(kept.stats).toEqual(fields.stats);
        expect(kept['personality.features']).toEqual(fields['personality.features']);
    });

    it('drops the answers of an unpicked talent, and a re-pick starts empty', () => {
        const { fields } = sampleCharacter();
        const unpicked = validFields({ ...fields, 'talents.chosen': ['spellcraft'] }, world);
        expect(unpicked['talents.mastered-theorem.theorem']).toBeUndefined();
        expect(unpicked[THEOREMS]).toEqual(fields[THEOREMS]);
        const repicked = validFields({ ...unpicked, 'talents.chosen': ['spellcraft', 'mastered-theorem'] }, world);
        expect(repicked['talents.mastered-theorem.theorem']).toBeUndefined();
    });
});
