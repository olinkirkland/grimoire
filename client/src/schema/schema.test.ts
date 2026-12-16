import type Adventurer from '@/adventurer';
import { CURRENT_SCHEMA_VERSION, createAdventurer } from '@/adventurer';
import { describe, expect, it } from 'vitest';
import bard from '../../test/fixtures/bard.json';
import fresh from '../../test/fixtures/fresh.json';
import partial from '../../test/fixtures/v0-partial.json';
import wizard from '../../test/fixtures/wizard.json';
import { loadAdventurer, migrate, validate } from './index';

const fixtures: Record<string, unknown> = { fresh, wizard, bard, 'v0-partial': partial };

describe('fixtures', () => {
    for (const [label, raw] of Object.entries(fixtures)) {
        it(`${label} validates and migrates to the current version`, () => {
            expect(validate(raw)).toEqual({ ok: true });
            const migrated = migrate(raw);
            expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
            expect(validate(migrated)).toEqual({ ok: true });
            expect(migrated.id).toBe((raw as Adventurer).id);
        });
    }
});

describe('v0 -> v1 migration', () => {
    it('fills missing fields with defaults and keeps existing values', () => {
        const migrated = migrate(partial);
        expect(migrated.options).toEqual({ useHeritage: true, color: '#112233', font: 'Open Sans' });
        expect(migrated.stats).toEqual({ brawn: 2, agility: 1, wits: 3, presence: 1 });
        expect(migrated.featuresCrucibles.age).toBe('');
        expect(migrated.arcs).toEqual([]);
        expect(migrated.name).toBe('Partial Pip');
        expect(typeof migrated.updatedAt).toBe('number');
    });

    it('fills talentsData defaults for talents and the core talent without overriding values', () => {
        const migrated = migrate(partial);
        expect(migrated.talentsData['specialty-school']).toEqual({ magicSchool: 'evocation' });
        expect(migrated.talentsData.spellcraft?.theorems).toEqual([{ name: 'fire', magicSchool: '' }]);
        expect(migrated.talentsData.spellcraft?.builder).toEqual({ theorem: 'x', magicSchool: '' });
        expect(migrated.talentsData.spellcraft?.spellCrucibles).toEqual({ style: '', essence: '', form: '' });
    });

    it('fills the core talent of the path even if it is not listed', () => {
        const migrated = migrate({ ...bard, talents: [], talentsData: {} });
        expect(migrated.talentsData.inspiration).toEqual({ bardicInstrument: '', methods: [], learningMethods: [] });
    });

    it('drops core talents from talents but keeps their talentsData', () => {
        const migrated = migrate({ ...wizard, talents: ['spellcraft', 'specialty-school'] });
        expect(migrated.talents).toEqual(['specialty-school']);
        expect(migrated.talentsData.spellcraft).toEqual(wizard.talentsData.spellcraft);
        const v0 = migrate({ ...partial, talents: ['spellcraft', 'specialty-school'] });
        expect(v0.talents).toEqual(['specialty-school']);
        expect(v0.talentsData.spellcraft?.theorems).toEqual([{ name: 'fire', magicSchool: '' }]);
    });

    it('does not mutate its input', () => {
        const copy = structuredClone(partial);
        migrate(copy);
        expect(copy).toEqual(partial);
    });
});

describe('v1 -> v2 migration', () => {
    const v1 = (talentsData: Record<string, unknown>) => ({
        ...structuredClone(fresh),
        schemaVersion: 1,
        talentsData
    });
    const pact = (patron: Record<string, unknown>) => ({ pact: { patron } });

    it('keeps a chosen followers value over a stale followerSize', () => {
        const migrated = migrate(v1(pact({ name: 'X', followers: 'many', followerSize: 'some' })));
        expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
        expect(migrated.talentsData.pact?.patron).toEqual({ name: 'X', followers: 'many' });
    });

    it('moves followerSize to followers when followers is missing', () => {
        const migrated = migrate(v1(pact({ followerSize: 'just-me' })));
        expect(migrated.talentsData.pact?.patron).toEqual({ followers: 'just-me' });
    });

    it('renames spellCrucibles focus to form for all three talents', () => {
        const crucibles = { style: 's', essence: 'e', focus: 'door' };
        const data = Object.fromEntries(
            ['spellcraft', 'arcane-training', 'alchemist'].map((id) => [id, { spellCrucibles: { ...crucibles } }])
        );
        const migrated = migrate(v1(data));
        for (const id of Object.keys(data)) {
            expect(migrated.talentsData[id as keyof typeof migrated.talentsData]).toEqual({
                spellCrucibles: { style: 's', essence: 'e', form: 'door' }
            });
        }
        const both = migrate(v1({ spellcraft: { spellCrucibles: { focus: 'old', form: 'new' } } }));
        expect(both.talentsData.spellcraft?.spellCrucibles).toEqual({ form: 'new' });
    });

    it('turns string theorems into objects and keeps object theorems', () => {
        const object = { name: 'b', magicSchool: 'fire' };
        const migrated = migrate(v1({ spellcraft: { theorems: ['a', object] } }));
        expect(migrated.talentsData.spellcraft?.theorems).toEqual([{ name: 'a', magicSchool: '' }, object]);
    });

    it('does not throw on oddly shaped talents', () => {
        const odd = v1({ pact: 'x', spellcraft: { spellCrucibles: 5, theorems: 'no' }, alchemist: null });
        expect(() => migrate(odd)).not.toThrow();
    });

    it('takes a v0 save all the way to the current version', () => {
        const v0 = { ...structuredClone(partial), talentsData: { pact: { patron: { followerSize: 'many' } } } };
        const migrated = migrate({ ...v0, talents: [], path: 'warlock' });
        expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
        expect(migrated.talentsData.pact?.patron.followers).toBe('many');
        expect('followerSize' in (migrated.talentsData.pact?.patron ?? {})).toBe(false);
    });

    it('passes a current save through unchanged', () => {
        const current = JSON.parse(JSON.stringify(migrate(wizard)));
        expect(migrate(current)).toEqual(current);
        expect(validate(current)).toEqual({ ok: true });
    });
});

describe('v1 round trip', () => {
    it('leaves a current save unchanged', () => {
        const v1 = createAdventurer('Roundtrip');
        v1.path = 'wizard';
        v1.talents = ['specialty-school'];
        v1.talentsData = { 'specialty-school': { magicSchool: 'evocation' } };
        const migrated = migrate(JSON.parse(JSON.stringify(v1)));
        expect(migrated).toEqual(v1);
    });
});

describe('malformed input', () => {
    const base = () => structuredClone(wizard) as Record<string, unknown>;
    const cases: [string, unknown][] = [
        ['null', null],
        ['a string', 'hello'],
        ['an array', []],
        ['a number', 7],
        ['missing id', { ...base(), id: undefined }],
        ['empty id', { ...base(), id: '' }],
        ['numeric id', { ...base(), id: 5 }],
        ['wrong primitive', { ...base(), name: 42 }],
        ['wrong nested primitive', { ...base(), options: { color: 5 } }],
        ['non-array traits', { ...base(), traits: 'brave' }],
        ['non-string trait', { ...base(), traits: [1] }],
        ['non-object talentsData', { ...base(), talentsData: [] }],
        ['bad path type', { ...base(), path: 3 }],
        ['future version', { ...base(), schemaVersion: CURRENT_SCHEMA_VERSION + 1 }],
        ['non-integer version', { ...base(), schemaVersion: 'one' }]
    ];
    for (const [label, raw] of cases) {
        it(`rejects ${label}`, () => {
            expect(validate(raw).ok).toBe(false);
            expect(loadAdventurer(raw).ok).toBe(false);
            expect(() => migrate(raw)).toThrow();
        });
    }
});
