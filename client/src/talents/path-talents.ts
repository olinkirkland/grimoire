import { t } from '@/i18n/locale';
import { Path } from '@/path';
import { theoremBuilderDefaults } from './core-talents';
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
        step: (): StepModule => import('@/components/steps/talents/BardicLoreStep.vue'),
        defaults: (): D.BardicLoreData => ({ wises: ['', '', ''] }),
        summarize: S.summarizeBardicLore
    },
    'dynamic-entrance': { path: Path.BARD },
    'forked-tongue': { path: Path.BARD },
    'friendly-face': { path: Path.BARD },
    influence: { path: Path.BARD },
    'jack-of-all-trades': {
        path: Path.BARD,
        defaults: (): D.JackOfAllTradesData => ({ 'modify-stats': 1 })
    },
    wordplay: { path: Path.BARD },

    fearsome: { path: Path.BERSERKER },
    'flesh-wounds': { path: Path.BERSERKER },
    'into-the-fray': { path: Path.BERSERKER },
    'joyful-warrior': { path: Path.BERSERKER },
    mighty: { path: Path.BERSERKER },
    overkill: { path: Path.BERSERKER },
    warsongs: {
        path: Path.BERSERKER,
        step: (): StepModule => import('@/components/steps/talents/WarsongsStep.vue'),
        defaults: (): D.WarsongsData => ({ songs: ['', '', ''] }),
        summarize: S.summarizeWarsongs
    },

    blessed: { path: Path.CLERIC },
    devout: { path: Path.CLERIC },
    healer: { path: Path.CLERIC },
    'iron-will': { path: Path.CLERIC },
    'rings-false': { path: Path.CLERIC },
    sermons: { path: Path.CLERIC },
    shepherd: { path: Path.CLERIC },

    awaken: { path: Path.DRUID },
    herbalism: {
        path: Path.DRUID,
        step: (): StepModule => import('@/components/steps/talents/HerbalismStep.vue'),
        defaults: (): D.HerbalismData => ({ crucibles: { prefix: '', suffix: '' } })
    },
    'kindred-spirits': { path: Path.DRUID },
    'primordial-bonds': {
        path: Path.DRUID,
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
    windcaller: { path: Path.DRUID },

    'arcane-training': {
        path: Path.FIGHTER,
        step: (): StepModule => import('@/components/steps/talents/ArcaneTrainingStep.vue'),
        defaults: (): D.ArcaneTrainingData => theoremBuilderDefaults(),
        summarize: S.summarizeArcaneTraining
    },
    bulwark: { path: Path.FIGHTER },
    control: { path: Path.FIGHTER },
    'got-your-back': { path: Path.FIGHTER },
    'measured-tones': { path: Path.FIGHTER },
    'swift-recovery': { path: Path.FIGHTER },
    tactician: { path: Path.FIGHTER },

    'flow-state': { path: Path.MONK },
    'healing-hands': { path: Path.MONK },
    'lightning-reflexes': { path: Path.MONK },
    'mind-over-matter': { path: Path.MONK },
    'primordial-forces': {
        path: Path.MONK,
        step: (): StepModule => import('@/components/steps/talents/PrimordialForcesStep.vue'),
        defaults: (): D.PrimordialForcesData => ({ takenAgain: false, forces: [] }),
        summarize: S.summarizePrimordialForces
    },
    tether: { path: Path.MONK },
    'there-is-no-try': { path: Path.MONK },

    aegis: { path: Path.PALADIN },
    authority: { path: Path.PALADIN },
    challenge: { path: Path.PALADIN },
    dauntless: { path: Path.PALADIN },
    'divine-blessing': {
        path: Path.PALADIN,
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
    'scout-ahead': { path: Path.RANGER },
    'seasoned-hunter': { path: Path.RANGER },
    sharpshooter: { path: Path.RANGER },
    trophies: {
        path: Path.RANGER,
        step: (): StepModule => import('@/components/steps/talents/TrophiesStep.vue'),
        defaults: (): D.TrophiesData => ({ trophies: [] }),
        summarize: S.summarizeTrophies
    },

    'according-to-plan': { path: Path.ROGUE },
    'eldritch-affinity': {
        path: Path.ROGUE,
        step: (): StepModule => import('@/components/steps/talents/EldritchAffinityStep.vue'),
        defaults: (): D.EldritchAffinityData => ({ magicPaths: [], techniques: [] })
    },
    lurker: { path: Path.ROGUE },
    opportunist: { path: Path.ROGUE },
    poisoner: { path: Path.ROGUE },
    'trap-sense': { path: Path.ROGUE },
    weasel: { path: Path.ROGUE },

    'eldritch-growth': {
        path: Path.SORCERER,
        step: (): StepModule => import('@/components/steps/talents/EldritchGrowthStep.vue'),
        defaults: (): D.EldritchGrowthData => ({ name: '' }),
        summarize: S.summarizeEldritchGrowth
    },
    maelstrom: { path: Path.SORCERER },
    'magic-sense': { path: Path.SORCERER },
    spelleater: { path: Path.SORCERER },
    'subtle-casting': { path: Path.SORCERER },
    wisps: {
        path: Path.SORCERER,
        step: (): StepModule => import('@/components/steps/talents/WispsStep.vue'),
        defaults: (): D.WispsData => ({ traits: [] }),
        summarize: S.summarizeWisps
    },
    wrath: { path: Path.SORCERER },

    'eldritch-weaponry': { path: Path.WARLOCK },
    hex: { path: Path.WARLOCK },
    'knowing-gaze': { path: Path.WARLOCK },
    'otherworldly-form': {
        path: Path.WARLOCK,
        step: (): StepModule => import('@/components/steps/talents/OtherworldlyFormStep.vue'),
        defaults: (): D.OtherworldlyFormData => ({ effects: [] }),
        summarize: S.summarizeOtherworldlyForm
    },
    ritualist: { path: Path.WARLOCK },
    visions: { path: Path.WARLOCK },
    wayfarer: { path: Path.WARLOCK },

    alchemist: {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/AlchemistStep.vue'),
        defaults: (): D.AlchemistData => theoremBuilderDefaults(),
        summarize: S.summarizeAlchemist
    },
    'arcane-specialty': {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/ArcaneSpecialtyStep.vue'),
        defaults: (): D.ArcaneSpecialtyData => ({ magicSchool: '' }),
        summarize: S.summarizeArcaneSpecialty
    },
    arcanist: { path: Path.WIZARD },
    colleagues: { path: Path.WIZARD },
    familiar: {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/FamiliarStep.vue'),
        defaults: (): D.FamiliarData => ({ name: '', description: '' }),
        summarize: S.summarizeFamiliar
    },
    'mastered-theorem': {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/MasteredTheoremStep.vue'),
        defaults: (): D.MasteredTheoremData => ({ theorem: -1 }),
        summarize: S.summarizeMasteredTheorem
    },
    'prepared-spell': { path: Path.WIZARD },

    anchorshot: { path: Path.ARTIFICER },
    automatons: { path: Path.ARTIFICER },
    'double-barreled-blunderbuss': { path: Path.ARTIFICER },
    grenades: { path: Path.ARTIFICER },
    'mechanical-mount': { path: Path.ARTIFICER },
    steamhammer: { path: Path.ARTIFICER },
    swiftwing: { path: Path.ARTIFICER },

    'disturbed-mind': { path: Path.PSION },
    'mind-seed': { path: Path.PSION },
    'mind-thief': { path: Path.PSION },
    'psychic-warrior': { path: Path.PSION },
    reader: { path: Path.PSION },
    'tumultuous-mind': { path: Path.PSION },
    wilder: { path: Path.PSION }
} satisfies Record<string, TalentSpec>;
