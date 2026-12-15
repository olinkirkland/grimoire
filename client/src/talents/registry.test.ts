import { describe, expect, it, vi } from 'vitest';

// Primordial bonds defaults name each bond through i18n; the fixture was captured with this same stub
vi.mock('@/i18n/locale', () => ({ t: (key: string) => `[${key}]` }));

import talentsJson from '@/assets/data/talents.json';
import translations from '@/i18n/locales/en/translations.json';
import { Path } from '@/path';
import { CoreTalentsByPath, Step, StepDefinitions, StepType } from '@/step';
import { getTalentTemplate, isTalentInPath } from '@/utils/adventurer-util';
import oldTemplates from '../../test/fixtures/talent-templates.json';
import { CORE_TALENTS } from './core-talents';
import { PATH_TALENTS } from './path-talents';
import type { TrackerSpec } from './types';
import { ANY_PATH, CORE_TALENT_BY_PATH, getTalentSpec, Talent, TALENT_IDS, TALENTS, toConstantName } from '.';

describe('talent registry', () => {
    it('has exactly one entry per talent in talents.json, and no other non-core entries', () => {
        const jsonIds = talentsJson.map((talent) => talent.id);
        expect(new Set(jsonIds).size).toBe(jsonIds.length);
        expect(Object.keys(PATH_TALENTS).sort()).toEqual([...jsonIds].sort());
    });

    it('agrees with talents.json on each talent path', () => {
        for (const talent of talentsJson) expect(getTalentSpec(talent.id)?.path, talent.id).toBe(talent.source);
    });

    it('has one core talent per path and no id in both lists', () => {
        const paths = Object.values(Path).sort();
        expect(
            Object.values(CORE_TALENTS)
                .map((spec) => spec.path)
                .sort()
        ).toEqual(paths);
        expect(Object.keys(CORE_TALENT_BY_PATH).sort()).toEqual(paths);
        for (const id of Object.keys(CORE_TALENTS)) expect(id in PATH_TALENTS, id).toBe(false);
        expect(TALENT_IDS.length).toBe(Object.keys(CORE_TALENTS).length + Object.keys(PATH_TALENTS).length);
    });

    it('only uses known paths', () => {
        const allowed = new Set<string>([...Object.values(Path), ANY_PATH]);
        for (const id of TALENT_IDS) expect(allowed.has(TALENTS[id].path), id).toBe(true);
    });

    it('exposes every id as a Talent / Step constant', () => {
        for (const id of TALENT_IDS) {
            const name = toConstantName(id);
            expect(name).toMatch(/^[A-Z_]+$/);
            expect(Talent[name]).toBe(id);
            expect((Step as Record<string, string>)[name]).toBe(id);
        }
        expect(Object.keys(Talent).length).toBe(TALENT_IDS.length);
    });
});

describe('getTalentTemplate', () => {
    // Captured from the hand-written switch before the registry replaced it (incl. main step ids, all null)
    const fixture = oldTemplates as Record<string, unknown>;

    it('returns the same defaults as before the registry', () => {
        for (const [id, template] of Object.entries(fixture)) expect(getTalentTemplate(id), id).toEqual(template);
    });

    it('covers every registry talent in the fixture', () => {
        for (const id of TALENT_IDS) expect(id in fixture, id).toBe(true);
    });

    it('returns null for unknown ids', () => {
        expect(getTalentTemplate('no-such-talent')).toBeNull();
        expect(getTalentTemplate('toString')).toBeNull();
    });

    it('returns a fresh copy on every call', () => {
        const a = getTalentTemplate(Step.CHANNEL_DIVINITY);
        const b = getTalentTemplate(Step.CHANNEL_DIVINITY);
        expect(a).not.toBe(b);
        expect(a.domains[0]).not.toBe(a.domains[1]);
        a.domains[0].name = 'changed';
        expect(b.domains[0].name).toBe('');
        expect(getTalentTemplate(Step.SPELLCRAFT).theorems).not.toBe(getTalentTemplate(Step.ALCHEMIST).theorems);
    });
});

describe('isTalentInPath', () => {
    it('matches core talents to their path', () => {
        for (const [path, id] of Object.entries(CoreTalentsByPath)) {
            expect(isTalentInPath(id, path)).toBe(true);
            expect(isTalentInPath(id, path === Path.BARD ? Path.DRUID : Path.BARD)).toBe(false);
        }
    });

    it('matches path talents to their talents.json source', () => {
        for (const talent of talentsJson) {
            expect(isTalentInPath(talent.id, talent.source)).toBe(true);
            expect(isTalentInPath(talent.id, talent.source === Path.BARD ? Path.DRUID : Path.BARD)).toBe(false);
        }
    });

    it('is false for unknown talents', () => {
        expect(isTalentInPath('no-such-talent', Path.BARD)).toBe(false);
    });
});

describe('step definitions', () => {
    // The steps that existed before the registry, by type
    const coreSteps = Object.keys(CORE_TALENTS);
    const talentSteps = [
        'bardic-lore',
        'warcry',
        'herbalism',
        'primordial-forces',
        'animal-companion',
        'primordial-bonds',
        'true-shape',
        'arcane-training',
        'divine-blessing',
        'trophies',
        'eldritch-affinity',
        'eldritch-growth',
        'wisps',
        'otherworldly-form',
        'alchemist',
        'specialty-school',
        'familiar',
        'mastered-theorem',
        // Community Edition paths
        'natural-moxie',
        'the-legend-of'
    ];

    it('has a step for the same talents as before, with the same types', () => {
        const talentStepIds = TALENT_IDS.filter((id) => StepDefinitions[id]);
        expect(talentStepIds.sort()).toEqual([...coreSteps, ...talentSteps].sort());
        for (const id of coreSteps) expect(StepDefinitions[id].type, id).toBe(StepType.CORE_TALENT);
        for (const id of talentSteps) expect(StepDefinitions[id].type, id).toBe(StepType.TALENT);
    });

    it('loads every talent step component', async () => {
        for (const id of TALENT_IDS) {
            const step = getTalentSpec(id)?.step;
            if (!step) continue;
            const module = await step();
            expect(module.default, id).toBeTruthy();
        }
    });
});

describe('talent trackers', () => {
    function describeTracker(tracker: TrackerSpec) {
        const extra = tracker.extra ? `+${tracker.extra}` : '';
        return `${tracker.label}:${tracker.shape}:${tracker.boxes}${extra}${tracker.pool ? ':pool' : ''}`;
    }

    it('gives every talent with a sheet tracker the boxes its official sheet prints', () => {
        const trackers = Object.fromEntries(
            TALENT_IDS.flatMap((id) => {
                const tracker = getTalentSpec(id)?.tracker;
                return tracker ? [[id, tracker.map(describeTracker)]] : [];
            })
        );
        expect(trackers).toEqual({
            inspiration: ['bardsongs:square:3+2', 'melodies:square:3+2'],
            frenzy: ['frenzy:square:1+2'],
            'channel-divinity': ['major:square:1:pool', 'minor:square:1:pool', 'minor:square:1:pool'],
            'wild-shape': ['wild-shape:square:1:pool'],
            discipline: ['flow:square:4+3', 'interrupt:square:1', 'interrupt:square:0+1', 'interrupt:square:0+1'],
            oathsworn: ['smite:diamond:3+3'],
            quarry: ['weakness:square:2+3'],
            expertise: ['contingency:square:1:pool'],
            pact: ['patience:square:1:pool', 'gifts:square:2:pool'],
            spellcraft: ['spells:square:4+3', 'potent-spells:square:2+3'],
            'awakened-mind': ['power-points:square:8+6'],
            infusion: ['push:square:1'],
            'bardic-lore': ['story:circle:1'],
            'forked-tongue': ['push:square:1'],
            influence: ['influence:square:2'],
            wordplay: ['goad:square:1'],
            fearsome: ['push:square:1'],
            'flesh-wounds': ['wounds:square:5'],
            mighty: ['push:square:1'],
            warcry: ['warsongs:square:2'],
            blessed: ['used:square:1'],
            'iron-will': ['iron-will:square:1:pool'],
            sermons: ['push:square:1', 'ritual:square:1'],
            awaken: ['awakened:square:1:pool', 'ritual-short:square:1'],
            herbalism: ['herb-1:square:2', 'herb-2:square:2'],
            'primordial-bonds': ['air:square:1+1', 'earth:square:1+1', 'fire:square:1+1', 'water:square:1+1'],
            windcaller: ['push:square:1'],
            'arcane-training': ['spells:square:3', 'potent:square:1'],
            bulwark: ['bulwark:square:1:pool'],
            control: ['push:square:1'],
            'got-your-back': ['push:square:1'],
            'measured-tones': ['push:square:1'],
            tactician: ['push:square:1'],
            'primordial-forces': [
                'air-short:square:0+1',
                'earth-short:square:0+1',
                'fire-short:square:0+1',
                'water-short:square:0+1'
            ],
            tether: ['tether:square:1', 'push:square:1'],
            aegis: ['push:square:1'],
            authority: ['push:square:1'],
            challenge: ['push:square:1'],
            'divine-blessing': ['domain:square:1:pool'],
            'scout-ahead': ['story:circle:1'],
            'seasoned-hunter': ['look-out:square:1'],
            sharpshooter: ['push:square:1'],
            mastermind: ['story:circle:1'],
            lurker: ['push:square:1'],
            opportunist: ['push:square:1'],
            poisoner: ['poisons:square:1:pool'],
            weasel: ['push:square:1'],
            spelleater: ['spelleater:square:1:pool', 'essence:square:2'],
            wisps: ['sacrificed:square:2'],
            magus: ['push:square:1'],
            'knowing-gaze': ['push:square:1'],
            wayfarer: ['push:square:1'],
            alchemist: ['potions:square:1:pool'],
            familiar: ['push:square:1'],
            'mastered-theorem': ['potent:square:1'],
            'prepared-spell': ['story:circle:1'],
            anchorshot: ['anchor:square:1:pool'],
            wandslinger: [
                'blast-core:square:1',
                'drill-shot:square:1',
                'inferno-shot:square:1',
                'scatter-shot:square:1',
                'shrapnel-burst:square:1',
                'tangler-shot:square:1'
            ],
            grenades: ['grenades:square:1:pool'],
            steamhammer: ['steam:square:1:pool'],
            swiftwing: ['wing:square:1:pool'],
            'tumultuous-mind': ['vex:square:1'],
            'mind-seed': ['interrupt:square:1'],
            reader: ['story:circle:1'],
            panache: ['panache:square:2+3', 'interrupt:square:1'],
            improvise: ['use:square:1'],
            lucky: ['use:square:1'],
            provoke: ['use:square:1']
        });
    });

    it('labels every tracker with a Sheet.Trackers string and prints at least one box', () => {
        const labels = translations.Sheet.Trackers as Record<string, string>;
        for (const id of TALENT_IDS)
            for (const tracker of getTalentSpec(id)?.tracker ?? []) {
                expect(labels[tracker.label], `${id} ${tracker.label}`).toBeTypeOf('string');
                expect(tracker.boxes + (tracker.extra ?? 0), id).toBeGreaterThan(0);
                expect(Number.isInteger(tracker.boxes) && tracker.boxes >= 0, id).toBe(true);
            }
    });
});
