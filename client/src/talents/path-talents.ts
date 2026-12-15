import { t } from '@/i18n/locale';
import { Path } from '@/path';
import { checkbox, pool, PUSH, theoremBuilderDefaults } from './core-talents';
import type * as D from './data-types';
import * as S from './path-summaries';
import type { StepModule, TalentSpec } from './types';

const bond = (element: keyof D.PrimordialBondsData['bonds']): D.PrimordialBond => ({
    name: t(`Step.Primordial-bonds.${element}`),
    intensity: '',
    nature: '',
    description: ''
});

/** Every non-core talent, keyed by talent id, in the order of `assets/data/talents.json`. */
export const PATH_TALENTS = {
    'bardic-lore': {
        path: Path.BARD,
        tracker: [checkbox('story', 'circle')],
        step: (): StepModule => import('@/components/steps/talents/BardicLoreStep.vue'),
        defaults: (): D.BardicLoreData => ({ wises: ['', '', ''] }),
        summarize: S.summarizeBardicLore
    },
    'dynamic-entrance': { path: Path.BARD },
    'forked-tongue': { path: Path.BARD, tracker: [PUSH] },
    'friendly-face': { path: Path.BARD },
    influence: { path: Path.BARD, tracker: [{ label: 'influence', shape: 'square', boxes: 2 }] },
    'jack-of-all-trades': {
        path: Path.BARD,
        defaults: (): D.JackOfAllTradesData => ({ 'modify-stats': 1 })
    },
    wordplay: { path: Path.BARD, tracker: [checkbox('goad')] },

    fearsome: { path: Path.BERSERKER, tracker: [PUSH] },
    'flesh-wounds': { path: Path.BERSERKER, tracker: [{ label: 'wounds', shape: 'square', boxes: 5 }] },
    'into-the-fray': { path: Path.BERSERKER },
    'joyful-warrior': { path: Path.BERSERKER },
    mighty: { path: Path.BERSERKER, tracker: [PUSH] },
    overkill: { path: Path.BERSERKER },
    warcry: {
        path: Path.BERSERKER,
        tracker: [{ label: 'warsongs', shape: 'square', boxes: 2 }],
        step: (): StepModule => import('@/components/steps/talents/WarcryStep.vue'),
        defaults: (): D.WarcryData => ({ songs: ['', '', ''] }),
        summarize: S.summarizeWarcry
    },

    blessed: { path: Path.CLERIC, tracker: [checkbox('used')] },
    devout: { path: Path.CLERIC },
    healer: { path: Path.CLERIC },
    'iron-will': { path: Path.CLERIC, tracker: [pool('iron-will')] },
    'rings-false': { path: Path.CLERIC },
    sermons: { path: Path.CLERIC, tracker: [PUSH, checkbox('ritual')] },
    shepherd: { path: Path.CLERIC },

    awaken: {
        path: Path.DRUID,
        tracker: [pool('awakened', { cell: true }), { label: 'ritual-short', shape: 'square', boxes: 1, cell: true }]
    },
    herbalism: {
        path: Path.DRUID,
        tracker: [
            { label: 'herb-1', shape: 'square', boxes: 2, inline: true },
            { label: 'herb-2', shape: 'square', boxes: 2, inline: true }
        ],
        step: (): StepModule => import('@/components/steps/talents/HerbalismStep.vue'),
        defaults: (): D.HerbalismData => ({ crucibles: { prefix: '', suffix: '' } })
    },
    'kindred-spirits': { path: Path.DRUID },
    'primordial-bonds': {
        path: Path.DRUID,
        tracker: (['air', 'earth', 'fire', 'water'] as const).map((element) => ({
            label: element,
            shape: 'square' as const,
            boxes: 1,
            extra: 1,
            inline: true
        })),
        step: (): StepModule => import('@/components/steps/talents/PrimordialBondsStep.vue'),
        defaults: (): D.PrimordialBondsData => ({
            bonds: { fire: bond('fire'), water: bond('water'), earth: bond('earth'), air: bond('air') }
        }),
        summarize: S.summarizePrimordialBonds
    },
    'true-shape': {
        path: Path.DRUID,
        step: (): StepModule => import('@/components/steps/talents/TrueShapeStep.vue'),
        defaults: (): D.TrueShapeData => ({ shape: '', wildTalents: ['', ''] }),
        summarize: S.summarizeTrueShape
    },
    'verdant-whispers': { path: Path.DRUID },
    windcaller: { path: Path.DRUID, tracker: [PUSH] },

    'arcane-training': {
        path: Path.FIGHTER,
        tracker: [{ label: 'spells', shape: 'square', boxes: 3 }, checkbox('potent')],
        step: (): StepModule => import('@/components/steps/talents/ArcaneTrainingStep.vue'),
        defaults: (): D.ArcaneTrainingData => theoremBuilderDefaults(),
        summarize: S.summarizeArcaneTraining
    },
    bulwark: { path: Path.FIGHTER, tracker: [pool('bulwark')] },
    control: { path: Path.FIGHTER, tracker: [PUSH] },
    'got-your-back': { path: Path.FIGHTER, tracker: [PUSH] },
    'measured-tones': { path: Path.FIGHTER, tracker: [PUSH] },
    'swift-recovery': { path: Path.FIGHTER },
    tactician: { path: Path.FIGHTER, tracker: [PUSH] },

    'flow-state': { path: Path.MONK },
    'healing-hands': { path: Path.MONK },
    'lightning-reflexes': { path: Path.MONK },
    'mind-over-matter': { path: Path.MONK },
    'primordial-forces': {
        path: Path.MONK,
        tracker: (['air', 'earth', 'fire', 'water'] as const).map((element) => ({
            label: `${element}-short`,
            shape: 'square' as const,
            boxes: 0,
            extra: 1,
            cell: true
        })),
        step: (): StepModule => import('@/components/steps/talents/PrimordialForcesStep.vue'),
        defaults: (): D.PrimordialForcesData => ({ takenAgain: false, forces: [] }),
        summarize: S.summarizePrimordialForces
    },
    tether: { path: Path.MONK, tracker: [checkbox('tether'), PUSH] },
    'there-is-no-try': { path: Path.MONK },

    aegis: { path: Path.PALADIN, tracker: [PUSH] },
    authority: { path: Path.PALADIN, tracker: [PUSH] },
    challenge: { path: Path.PALADIN, tracker: [PUSH] },
    dauntless: { path: Path.PALADIN },
    'divine-blessing': {
        path: Path.PALADIN,
        tracker: [pool('domain', { field: true })],
        step: (): StepModule => import('@/components/steps/talents/DivineBlessingStep.vue'),
        defaults: (): D.DivineBlessingData => ({
            god: { name: '', epithet: '' },
            holySymbol: '',
            domain: { name: '', description: '', tenets: '', magic: '' }
        }),
        summarize: S.summarizeDivineBlessing
    },
    guardian: { path: Path.PALADIN },
    rebuke: { path: Path.PALADIN },

    'animal-companion': {
        path: Path.RANGER,
        step: (): StepModule => import('@/components/steps/talents/AnimalCompanionStep.vue'),
        defaults: (): D.AnimalCompanionData => ({
            name: '',
            description: '',
            takenAgain: false,
            tricks: [],
            flaws: []
        }),
        summarize: S.summarizeAnimalCompanion
    },
    'keen-senses': { path: Path.RANGER },
    relentless: { path: Path.RANGER },
    'scout-ahead': { path: Path.RANGER, tracker: [checkbox('story', 'circle')] },
    'seasoned-hunter': { path: Path.RANGER, tracker: [checkbox('look-out')] },
    sharpshooter: { path: Path.RANGER, tracker: [PUSH] },
    trophies: {
        path: Path.RANGER,
        step: (): StepModule => import('@/components/steps/talents/TrophiesStep.vue'),
        defaults: (): D.TrophiesData => ({ trophies: [] }),
        summarize: S.summarizeTrophies
    },

    mastermind: { path: Path.ROGUE, tracker: [checkbox('story', 'circle')] },
    'eldritch-affinity': {
        path: Path.ROGUE,
        step: (): StepModule => import('@/components/steps/talents/EldritchAffinityStep.vue'),
        defaults: (): D.EldritchAffinityData => ({ magicPaths: [], techniques: [] })
    },
    lurker: { path: Path.ROGUE, tracker: [PUSH] },
    opportunist: { path: Path.ROGUE, tracker: [PUSH] },
    poisoner: { path: Path.ROGUE, tracker: [pool('poisons')] },
    'trap-sense': { path: Path.ROGUE },
    weasel: { path: Path.ROGUE, tracker: [PUSH] },

    'eldritch-growth': {
        path: Path.SORCERER,
        step: (): StepModule => import('@/components/steps/talents/EldritchGrowthStep.vue'),
        defaults: (): D.EldritchGrowthData => ({ name: '' }),
        summarize: S.summarizeEldritchGrowth
    },
    maelstrom: { path: Path.SORCERER },
    'magic-sense': { path: Path.SORCERER },
    spelleater: {
        path: Path.SORCERER,
        tracker: [
            pool('spelleater', { cell: true }),
            { label: 'essence', shape: 'square', boxes: 2, perRow: 1, cell: true }
        ]
    },
    metamagic: { path: Path.SORCERER },
    wisps: {
        path: Path.SORCERER,
        tracker: [{ label: 'sacrificed', shape: 'square', boxes: 2 }],
        step: (): StepModule => import('@/components/steps/talents/WispsStep.vue'),
        defaults: (): D.WispsData => ({ traits: [] }),
        summarize: S.summarizeWisps
    },
    wrath: { path: Path.SORCERER },

    magus: { path: Path.WARLOCK, tracker: [PUSH] },
    hex: { path: Path.WARLOCK },
    'knowing-gaze': { path: Path.WARLOCK, tracker: [PUSH] },
    'otherworldly-form': {
        path: Path.WARLOCK,
        step: (): StepModule => import('@/components/steps/talents/OtherworldlyFormStep.vue'),
        defaults: (): D.OtherworldlyFormData => ({ effects: [] }),
        summarize: S.summarizeOtherworldlyForm
    },
    'blood-rituals': { path: Path.WARLOCK },
    visions: { path: Path.WARLOCK },
    wayfarer: { path: Path.WARLOCK, tracker: [PUSH] },

    alchemist: {
        path: Path.WIZARD,
        tracker: [pool('potions')],
        step: (): StepModule => import('@/components/steps/talents/AlchemistStep.vue'),
        defaults: (): D.AlchemistData => theoremBuilderDefaults(),
        summarize: S.summarizeAlchemist
    },
    'specialty-school': {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/SpecialtySchoolStep.vue'),
        defaults: (): D.SpecialtySchoolData => ({ magicSchool: '' }),
        summarize: S.summarizeSpecialtySchool
    },
    archivist: { path: Path.WIZARD },
    colleagues: { path: Path.WIZARD },
    familiar: {
        path: Path.WIZARD,
        tracker: [PUSH],
        step: (): StepModule => import('@/components/steps/talents/FamiliarStep.vue'),
        defaults: (): D.FamiliarData => ({ name: '', description: '' }),
        summarize: S.summarizeFamiliar
    },
    'mastered-theorem': {
        path: Path.WIZARD,
        tracker: [checkbox('potent')],
        step: (): StepModule => import('@/components/steps/talents/MasteredTheoremStep.vue'),
        defaults: (): D.MasteredTheoremData => ({ theorem: -1 }),
        summarize: S.summarizeMasteredTheorem
    },
    'prepared-spell': { path: Path.WIZARD, tracker: [checkbox('story', 'circle')] },

    anchorshot: { path: Path.ARTIFICER, tracker: [pool('anchor')] },
    'animate-objects': { path: Path.ARTIFICER },
    wandslinger: {
        path: Path.ARTIFICER,
        tracker: ['blast-core', 'drill-shot', 'inferno-shot', 'scatter-shot', 'shrapnel-burst', 'tangler-shot'].map(
            (ammo) => ({ ...checkbox(ammo), cell: true })
        )
    },
    grenades: { path: Path.ARTIFICER, tracker: [pool('grenades')] },
    'mechanical-mount': { path: Path.ARTIFICER },
    steamhammer: { path: Path.ARTIFICER, tracker: [pool('steam')] },
    swiftwing: { path: Path.ARTIFICER, tracker: [pool('wing')] },

    'tumultuous-mind': { path: Path.PSION, tracker: [checkbox('vex')] },
    'mind-seed': { path: Path.PSION, tracker: [checkbox('interrupt')] },
    'mind-blast': { path: Path.PSION },
    'psychic-warrior': { path: Path.PSION },
    reader: { path: Path.PSION, tracker: [checkbox('story', 'circle')] },
    wilder: { path: Path.PSION },

    audacity: { path: Path.SWASHBUCKLER },
    'fancy-footwork': { path: Path.SWASHBUCKLER },
    improvise: { path: Path.SWASHBUCKLER, tracker: [checkbox('use')] },
    lucky: { path: Path.SWASHBUCKLER, tracker: [checkbox('use')] },
    'natural-moxie': {
        path: Path.SWASHBUCKLER,
        step: (): StepModule => import('@/components/steps/talents/NaturalMoxieStep.vue'),
        defaults: (): D.NaturalMoxieData => ({ skills: [] }),
        summarize: S.summarizeNaturalMoxie
    },
    provoke: { path: Path.SWASHBUCKLER, tracker: [checkbox('use')] },
    'the-legend-of': {
        path: Path.SWASHBUCKLER,
        step: (): StepModule => import('@/components/steps/talents/TheLegendOfStep.vue'),
        defaults: (): D.TheLegendOfData => ({ name: '' }),
        summarize: S.summarizeTheLegendOf
    }
} satisfies Record<string, TalentSpec>;
