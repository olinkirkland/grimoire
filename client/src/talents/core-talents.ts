import { Path } from '@/path';
import type * as D from './data-types';
import * as S from './core-summaries';
import type { StepModule, TalentSpec, TrackerSpec } from './types';

const emptyDomain = (): D.Domain => ({ name: '', description: '', tenets: '', magic: '' });

/** Shared defaults of spellcraft, arcane training and alchemist. */
export const theoremBuilderDefaults = (): D.TheoremBuilderData => ({
    spellCrucibles: { style: '', essence: '', form: '' },
    builder: { theorem: '', magicSchool: '' },
    theorems: []
});

/** A single box ticked when you push yourself to use the talent. */
export const PUSH: TrackerSpec = { label: 'push', shape: 'square', boxes: 1, inline: true };
/** One-box tracker with its label beside it, e.g. a once-per-session use. */
export const checkbox = (label: string, shape: TrackerSpec['shape'] = 'square'): TrackerSpec => ({
    label,
    shape,
    boxes: 1,
    inline: true
});
/** A big box to write a die pool's current size in. */
export const pool = (label: string, extra: Partial<TrackerSpec> = {}): TrackerSpec => ({
    label,
    shape: 'square',
    boxes: 1,
    pool: true,
    ...extra
});

/** Each path's core talent, keyed by talent id. */
export const CORE_TALENTS = {
    custom: {
        path: Path.ADVENTURER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/CustomStep.vue'),
        defaults: (): D.CustomData => ({ name: '', description: '', growth: '' }),
        summarize: S.summarizeCustom
    },
    inspiration: {
        path: Path.BARD,
        core: true,
        tracker: [{ label: 'inspiration', shape: 'square', boxes: 3, extra: 3, perRow: 3 }],
        step: (): StepModule => import('@/components/steps/core-talents/InspirationStep.vue'),
        defaults: (): D.InspirationData => ({ bardicInstrument: '', methods: [], learningMethods: [] }),
        summarize: S.summarizeInspiration
    },
    frenzy: {
        path: Path.BERSERKER,
        core: true,
        tracker: [{ label: 'frenzy', shape: 'square', boxes: 1, extra: 2 }],
        step: (): StepModule => import('@/components/steps/core-talents/FrenzyStep.vue'),
        defaults: (): D.FrenzyData => ({ frenzySources: [], notFrenzySources: [], scars: ['', '', ''] }),
        summarize: S.summarizeFrenzy
    },
    'channel-divinity': {
        path: Path.CLERIC,
        core: true,
        tracker: [pool('major', { field: true }), pool('minor', { field: true }), pool('minor', { field: true })],
        step: (): StepModule => import('@/components/steps/core-talents/ChannelDivinityStep.vue'),
        defaults: (): D.ChannelDivinityData => ({
            god: { name: '', epithet: '' },
            holySymbol: '',
            domains: [emptyDomain(), emptyDomain(), emptyDomain()],
            godDomain: '',
            tenets: ['', '', '']
        }),
        summarize: S.summarizeChannelDivinity
    },
    'wild-shape': {
        path: Path.DRUID,
        core: true,
        tracker: [pool('wild-shape')],
        step: (): StepModule => import('@/components/steps/core-talents/WildShapeStep.vue'),
        defaults: (): D.WildShapeData => ({ druidicTells: '' }),
        summarize: S.summarizeWildShape
    },
    'weapon-mastery': {
        path: Path.FIGHTER,
        core: true,
        tracker: [{ label: 'mastery', shape: 'square', boxes: 2, extra: 2 }],
        step: (): StepModule => import('@/components/steps/core-talents/WeaponMasteryStep.vue'),
        defaults: (): D.WeaponMasteryData => ({ origin: '', originCrucible: '', style: '' }),
        summarize: S.summarizeWeaponMastery
    },
    discipline: {
        path: Path.MONK,
        core: true,
        tracker: [
            { label: 'flow', shape: 'square', boxes: 4, extra: 2, perRow: 4 },
            checkbox('interrupt'),
            { ...checkbox('interrupt'), boxes: 0, extra: 1 },
            { ...checkbox('interrupt'), boxes: 0, extra: 1 }
        ],
        step: (): StepModule => import('@/components/steps/core-talents/DisciplineStep.vue'),
        defaults: (): D.DisciplineData => ({
            martialArtsStyle: { concepts: '', stances: '', weapons: '' },
            martialArtsCrucibles: { concepts: '', stances: '', weapons: '' }
        }),
        summarize: S.summarizeDiscipline
    },
    oathsworn: {
        path: Path.PALADIN,
        core: true,
        tracker: [{ label: 'smite', shape: 'diamond', boxes: 3, extra: 3, perRow: 3 }],
        step: (): StepModule => import('@/components/steps/core-talents/OathswornStep.vue'),
        defaults: (): D.OathswornData => ({ builder: '', tenets: ['', '', ''] })
    },
    quarry: {
        path: Path.RANGER,
        core: true,
        tracker: [{ label: 'quarry', shape: 'square', boxes: 1, extra: 2 }],
        step: (): StepModule => import('@/components/steps/core-talents/QuarryStep.vue'),
        defaults: (): D.QuarryData => ({ traps: ['', ''] }),
        summarize: S.summarizeQuarry
    },
    expertise: {
        path: Path.ROGUE,
        core: true,
        tracker: [{ label: 'comp', shape: 'square', boxes: 2, extra: 2, perRow: 2 }],
        step: (): StepModule => import('@/components/steps/core-talents/ExpertiseStep.vue'),
        defaults: (): D.ExpertiseData => ({
            skillset: '',
            skills: [],
            guildTraits: [],
            notGuildTraits: [],
            crimeBuilder: '',
            crime: ''
        }),
        summarize: S.summarizeExpertise
    },
    sorcery: {
        path: Path.SORCERER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/SorceryStep.vue'),
        defaults: (): D.SorceryData => ({
            magicPaths: [],
            techniques: [],
            twists: [],
            wildSurgeCrucibles: { a: '', b: '' }
        }),
        summarize: S.summarizeSorcery
    },
    pact: {
        path: Path.WARLOCK,
        core: true,
        tracker: [pool('patience', { cell: true })],
        step: (): StepModule => import('@/components/steps/core-talents/PactStep.vue'),
        defaults: (): D.PactData => ({
            patron: {
                name: '',
                communication: '',
                followers: 'some',
                details: '',
                color: '',
                patronCrucibles: { nature: '', desires: '' }
            }
        }),
        summarize: S.summarizePact
    },
    spellcraft: {
        path: Path.WIZARD,
        core: true,
        tracker: [
            { label: 'spells', shape: 'square', boxes: 4, extra: 3, perRow: 4 },
            { label: 'potent-spells', shape: 'square', boxes: 2, extra: 3 }
        ],
        step: (): StepModule => import('@/components/steps/core-talents/SpellcraftStep.vue'),
        defaults: (): D.SpellcraftData => theoremBuilderDefaults(),
        summarize: S.summarizeSpellcraft
    },
    'awakened-mind': {
        path: Path.PSION,
        core: true,
        tracker: [
            { label: 'instability-0', shape: 'square', boxes: 2, extra: 2, inline: true },
            { label: 'instability-1', shape: 'square', boxes: 2, inline: true },
            { label: 'instability-2', shape: 'square', boxes: 1, inline: true }
        ],
        step: (): StepModule => import('@/components/steps/core-talents/AwakenedMindStep.vue'),
        defaults: (): D.AwakenedMindData => ({ bastions: [] }),
        summarize: S.summarizeAwakenedMind
    },
    infusion: {
        path: Path.ARTIFICER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/InfusionStep.vue'),
        defaults: (): D.InfusionData => ({
            touchstones: '',
            arcana: '',
            babble: '',
            babbleCrucibles: { prefix: '', suffix: '' }
        }),
        summarize: S.summarizeInfusion
    },
    panache: {
        path: Path.SWASHBUCKLER,
        core: true,
        tracker: [{ label: 'panache', shape: 'square', boxes: 2, extra: 3, perRow: 2 }, checkbox('interrupt')],
        step: (): StepModule => import('@/components/steps/core-talents/PanacheStep.vue'),
        defaults: (): D.PanacheData => ({ entanglements: ['', '', ''], creeds: [], customCreed: '' }),
        summarize: S.summarizePanache
    },
    'hidden-magic': {
        path: Path.WITCH,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/HiddenMagicStep.vue'),
        defaults: (): D.HiddenMagicData => ({ words: [], customWords: '', affliction: '', customAffliction: '' }),
        summarize: S.summarizeHiddenMagic
    },
    vassal: {
        path: Path.SUMMONER,
        core: true,
        tracker: [pool('vassal'), checkbox('mark'), checkbox('harm')],
        step: (): StepModule => import('@/components/steps/core-talents/VassalStep.vue'),
        defaults: (): D.VassalData => ({ form: '', aspects: ['', '', '', ''] }),
        summarize: S.summarizeVassal
    }
} satisfies Record<string, TalentSpec>;
