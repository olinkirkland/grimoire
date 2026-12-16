import type Adventurer from '@/adventurer';
import { CURRENT_SCHEMA_VERSION, createAdventurer } from '@/adventurer';
import { CORE_TALENT_BY_PATH, isTalentId } from '@/talents';
import { describe, expect, it } from 'vitest';
import bard from '../../test/fixtures/bard.json';
import { migrate, validate } from './index';
import { TALENT_IDS_REPLACED_V3, TALENT_RENAMES_V3 } from './talent-renames-v3';

// One v2 save per path, holding every v1.4 talent of that path (renamed ones included)
const v2Saves = import.meta.glob<{ default: Adventurer }>('../../test/fixtures/v2/*.json', { eager: true });
const v2ByPath: Record<string, Adventurer> = Object.fromEntries(
    Object.values(v2Saves).map(({ default: save }) => [save.path, save])
);

/** v1.4 talents the Community Edition dropped: normalize leaves them out of migrated saves. */
const TALENTS_DROPPED_CE = [
    'influence',
    'verdant-whispers',
    'flow-state',
    'primordial-forces',
    'anchorshot',
    'mechanical-mount',
    'steamhammer',
    'swiftwing',
    // Rogue, Sorcerer, Warlock and Wizard (CE)
    'trap-sense',
    'hex',
    'prepared-spell',
    // Psion (CE)
    'mind-seed',
    'wilder'
];

/** A minimal v2 save. */
function v2(path: string, talents: string[], talentsData: Record<string, unknown> = {}): unknown {
    return { ...createAdventurer('V2'), schemaVersion: 2, path, talents, talentsData };
}

describe('v2 -> v3 fixtures', () => {
    it('has a v2 save for every path with a core talent but the custom adventurer', () => {
        const paths = Object.keys(CORE_TALENT_BY_PATH).filter((path) => path !== 'adventurer');
        expect(Object.keys(v2ByPath).sort()).toEqual(paths.sort());
    });

    for (const [path, save] of Object.entries(v2ByPath)) {
        it(`migrates the ${path} save to v3 with only registered talents`, () => {
            expect(validate(save)).toEqual({ ok: true });
            const migrated = migrate(save);
            expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
            expect(validate(migrated)).toEqual({ ok: true });
            for (const id of migrated.talents) expect(isTalentId(id), id).toBe(true);
            for (const id of Object.keys(migrated.talentsData)) expect(isTalentId(id), id).toBe(true);
            for (const id of save.talents) {
                const replaced = TALENT_IDS_REPLACED_V3.includes(id) || TALENTS_DROPPED_CE.includes(id);
                const expected = replaced ? undefined : (TALENT_RENAMES_V3[id] ?? id);
                if (expected !== undefined) expect(migrated.talents, `${id} -> ${expected}`).toContain(expected);
            }
            expect(Object.keys(TALENT_RENAMES_V3).filter((id) => migrated.talents.includes(id))).toEqual([]);
        });
    }
});

describe('v2 -> v3 renames', () => {
    for (const [from, to] of Object.entries(TALENT_RENAMES_V3)) {
        it(`renames ${from} to ${to}`, () => {
            expect(isTalentId(from), `${from} left the registry`).toBe(false);
            expect(isTalentId(to), `${to} is registered`).toBe(true);
            const migrated = migrate(v2('wizard', [from], { [from]: { marker: 'kept' } }));
            const isCore = Object.values(CORE_TALENT_BY_PATH).includes(to as never);
            expect(migrated.talents).toEqual(isCore ? [] : [to]);
            expect(migrated.talentsData).not.toHaveProperty(from);
            expect(migrated.talentsData).toHaveProperty([to, 'marker'], 'kept');
        });
    }

    it('keeps renamed talent data and tops it up with defaults', () => {
        const migrated = migrate(
            v2('ranger', ['trophies'], {
                'hunters-mark': { traps: ['Snare', 'Pit'] },
                'arcane-specialty': { magicSchool: 'evocation' },
                warsongs: { songs: ['Iron Hymn'] },
                ingenuity: { babble: 'Whirligig' }
            })
        );
        expect(migrated.talentsData.quarry).toEqual({ traps: ['Snare', 'Pit'] });
        expect(migrated.talentsData['specialty-school']).toEqual({ magicSchool: 'evocation' });
        expect(migrated.talentsData.warcry).toEqual({ songs: ['Iron Hymn'] });
        expect(migrated.talentsData.infusion).toEqual({
            touchstones: '',
            arcana: '',
            babble: 'Whirligig',
            babbleCrucibles: { prefix: '', suffix: '' }
        });
    });

    it('drops v1.4 Tumultuous Mind and gives its id to Disturbed Mind', () => {
        const both = migrate(v2('psion', ['tumultuous-mind', 'disturbed-mind', 'reader']));
        expect(both.talents).toEqual(['tumultuous-mind', 'reader']);
        const oldOnly = migrate(v2('psion', ['tumultuous-mind', 'reader']));
        expect(oldOnly.talents).toEqual(['reader']);
    });

    it('drops v1.4 Familiar and Herbalism, whose names the CE gives to Witch talents', () => {
        const wizard = migrate(
            v2('wizard', ['familiar', 'archivist'], { familiar: { name: 'Eidra', description: 'imp' } })
        );
        expect(wizard.talents).toEqual(['archivist']);
        expect(wizard.talentsData).not.toHaveProperty('familiar');
        const druid = migrate(
            v2('druid', ['herbalism', 'awaken'], { herbalism: { crucibles: { prefix: 'snake', suffix: 'berry' } } })
        );
        expect(druid.talents).toEqual(['awaken']);
        expect(druid.talentsData).not.toHaveProperty('herbalism');
    });

    it('keeps Familiar and Herbalism on a v3 save', () => {
        const save = createAdventurer('Witch');
        save.path = 'witch';
        save.talents = ['familiar', 'herbalism'];
        save.talentsData = {
            familiar: { name: 'Eidra', description: 'imp' },
            herbalism: { herbs: ['Snakeberry', 'Blastbane'] }
        };
        const migrated = migrate(JSON.parse(JSON.stringify(save)));
        expect(migrated.talents).toEqual(['familiar', 'herbalism']);
        expect(migrated.talentsData).toEqual(save.talentsData);
    });

    it('keeps a v0 core talent value over the defaults filled in for its new id', () => {
        const v0 = { ...structuredClone(bard), talents: [], talentsData: { bardsong: { bardicInstrument: 'Lute' } } };
        const migrated = migrate(v0);
        expect(migrated.talentsData.inspiration).toEqual({
            bardicInstrument: 'Lute',
            methods: [],
            learningMethods: []
        });
        expect(migrated.talentsData).not.toHaveProperty('bardsong');
    });

    it('keeps talents of another path', () => {
        const migrated = migrate(v2('bard', ['subtle-casting', 'bardic-lore']));
        expect(migrated.talents).toEqual(['metamagic', 'bardic-lore']);
    });

    it('does not mutate its input', () => {
        const save = v2('sorcerer', ['subtle-casting'], { 'subtle-casting': { x: 1 } });
        const copy = structuredClone(save);
        migrate(save);
        expect(save).toEqual(copy);
    });
});

describe('dropping unregistered talents on load', () => {
    it('drops unknown talents and their talentsData from a current save', () => {
        const save = createAdventurer('Drop');
        save.path = 'wizard';
        save.talents = ['specialty-school', 'no-such-talent'];
        save.talentsData = { 'specialty-school': { magicSchool: 'evocation' }, 'no-such-talent': { a: 1 } };
        const migrated = migrate(JSON.parse(JSON.stringify(save)));
        expect(migrated.talents).toEqual(['specialty-school']);
        expect(migrated.talentsData).toEqual({ 'specialty-school': { magicSchool: 'evocation' } });
    });

    it('drops unknown talents from older saves too', () => {
        const migrated = migrate(v2('rogue', ['opportunist', 'gone-in-ce'], { 'gone-in-ce': {} }));
        expect(migrated.talents).toEqual(['opportunist']);
        expect(migrated.talentsData).not.toHaveProperty('gone-in-ce');
    });

    it('keeps core talent data for the path', () => {
        const migrated = migrate(v2('ranger', [], { quarry: { traps: ['a', 'b'] } }));
        expect(migrated.talentsData.quarry).toEqual({ traps: ['a', 'b'] });
    });
});
