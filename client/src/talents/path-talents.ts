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
        tracker: [checkbox('thread', 'circle')],
        step: (): StepModule => import('@/components/steps/talents/BardicLoreStep.vue'),
        defaults: (): D.BardicLoreData => ({ wises: ['', '', ''] }),
        summarize: S.summarizeBardicLore
    },
    'dynamic-entrance': { path: Path.BARD },
    'folk-hero': { path: Path.BARD },
    'forked-tongue': { path: Path.BARD },
    'friendly-face': { path: Path.BARD },
    'jack-of-all-trades': { path: Path.BARD, tracker: [pool('jack')] },
    wordplay: { path: Path.BARD, tracker: [checkbox('use')] },

    fearsome: { path: Path.BERSERKER },
    'flesh-wounds': { path: Path.BERSERKER, tracker: [{ label: 'wounds', shape: 'square', boxes: 3 }] },
    'into-the-fray': { path: Path.BERSERKER },
    'joyful-warrior': { path: Path.BERSERKER },
    mighty: { path: Path.BERSERKER },
    overkill: { path: Path.BERSERKER },
    warcry: { path: Path.BERSERKER, tracker: [{ label: 'uses', shape: 'square', boxes: 2 }] },

    blessed: { path: Path.CLERIC, tracker: [checkbox('use')] },
    devout: { path: Path.CLERIC },
    healer: { path: Path.CLERIC },
    'iron-will': { path: Path.CLERIC, tracker: [pool('iron-will')] },
    'rings-false': { path: Path.CLERIC },
    sermons: { path: Path.CLERIC },
    shepherd: { path: Path.CLERIC },

    augury: { path: Path.DRUID, tracker: [{ label: 'omens', shape: 'square', boxes: 2, pool: true }] },
    awaken: { path: Path.DRUID },
    'kindred-spirits': { path: Path.DRUID },
    'primal-growth': { path: Path.DRUID, tracker: [checkbox('use')] },
    'primordial-bonds': {
        path: Path.DRUID,
        // One charge per element, as the sheet's A. E. F. W. boxes
        tracker: (['air', 'earth', 'fire', 'water'] as const).map((element) => ({
            label: `${element}-short`,
            shape: 'square' as const,
            boxes: 1,
            cell: true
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
    windcaller: { path: Path.DRUID, tracker: [checkbox('use')] },

    'arcane-training': {
        path: Path.FIGHTER,
        tracker: [{ label: 'spells', shape: 'square', boxes: 3 }, checkbox('potent')],
        step: (): StepModule => import('@/components/steps/talents/ArcaneTrainingStep.vue'),
        defaults: (): D.ArcaneTrainingData => theoremBuilderDefaults(),
        summarize: S.summarizeArcaneTraining
    },
    bulwark: { path: Path.FIGHTER, tracker: [pool('bulwark')] },
    control: { path: Path.FIGHTER, tracker: [checkbox('use')] },
    'got-your-back': { path: Path.FIGHTER, tracker: [checkbox('use')] },
    'measured-tones': { path: Path.FIGHTER, tracker: [PUSH] },
    'swift-recovery': { path: Path.FIGHTER },
    tactician: { path: Path.FIGHTER, tracker: [checkbox('use')] },

    'healing-hands': { path: Path.MONK },
    'lightning-reflexes': { path: Path.MONK },
    'mind-over-matter': { path: Path.MONK },
    redirect: { path: Path.MONK, tracker: [PUSH] },
    resonance: { path: Path.MONK },
    tether: { path: Path.MONK, tracker: [checkbox('tether'), PUSH] },
    'there-is-no-try': { path: Path.MONK },

    aegis: { path: Path.PALADIN },
    authority: { path: Path.PALADIN, tracker: [PUSH] },
    challenge: { path: Path.PALADIN, tracker: [checkbox('use')] },
    dauntless: { path: Path.PALADIN },
    'divine-blessing': {
        path: Path.PALADIN,
        tracker: [pool('rite', { field: true })],
        step: (): StepModule => import('@/components/steps/talents/DivineBlessingStep.vue'),
        defaults: (): D.DivineBlessingData => ({
            god: { name: '', epithet: '' },
            holySymbol: '',
            domain: { name: '', description: '', tenets: '', magic: '' }
        }),
        summarize: S.summarizeDivineBlessing
    },
    guardian: { path: Path.PALADIN, tracker: [PUSH] },
    rebuke: { path: Path.PALADIN },

    'animal-companion': {
        path: Path.RANGER,
        tracker: [checkbox('mark'), checkbox('hurt')],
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
    'scout-ahead': { path: Path.RANGER, tracker: [checkbox('thread', 'circle')] },
    'seasoned-hunter': { path: Path.RANGER, tracker: [checkbox('look-out')] },
    sharpshooter: { path: Path.RANGER, tracker: [PUSH] },
    trophies: {
        path: Path.RANGER,
        step: (): StepModule => import('@/components/steps/talents/TrophiesStep.vue'),
        defaults: (): D.TrophiesData => ({ trophies: [] }),
        summarize: S.summarizeTrophies
    },

    distraction: { path: Path.ROGUE },
    'eldritch-affinity': {
        path: Path.ROGUE,
        step: (): StepModule => import('@/components/steps/talents/EldritchAffinityStep.vue'),
        defaults: (): D.EldritchAffinityData => ({ magicPaths: [], techniques: [] })
    },
    lurker: { path: Path.ROGUE },
    mastermind: { path: Path.ROGUE, tracker: [checkbox('thread', 'circle')] },
    opportunist: { path: Path.ROGUE },
    poisoner: { path: Path.ROGUE, tracker: [pool('poisons')] },
    weasel: { path: Path.ROGUE, tracker: [checkbox('use')] },

    'eldritch-growth': {
        path: Path.SORCERER,
        step: (): StepModule => import('@/components/steps/talents/EldritchGrowthStep.vue'),
        defaults: (): D.EldritchGrowthData => ({ name: '' }),
        summarize: S.summarizeEldritchGrowth
    },
    maelstrom: { path: Path.SORCERER },
    'magic-sense': { path: Path.SORCERER },
    metamagic: { path: Path.SORCERER, tracker: [{ label: 'uses', shape: 'square', boxes: 2 }] },
    spelleater: { path: Path.SORCERER, tracker: [pool('spelleater', { cell: true })] },
    wisps: {
        path: Path.SORCERER,
        tracker: [{ label: 'wisps', shape: 'square', boxes: 2 }],
        step: (): StepModule => import('@/components/steps/talents/WispsStep.vue'),
        defaults: (): D.WispsData => ({ traits: [] }),
        summarize: S.summarizeWisps
    },
    wrath: { path: Path.SORCERER },

    affliction: { path: Path.WARLOCK, tracker: [checkbox('use')] },
    'blood-rituals': { path: Path.WARLOCK },
    'knowing-gaze': { path: Path.WARLOCK },
    magus: { path: Path.WARLOCK, tracker: [checkbox('use')] },
    'otherworldly-form': {
        path: Path.WARLOCK,
        step: (): StepModule => import('@/components/steps/talents/OtherworldlyFormStep.vue'),
        defaults: (): D.OtherworldlyFormData => ({ effects: [] }),
        summarize: S.summarizeOtherworldlyForm
    },
    visions: { path: Path.WARLOCK },
    wayfarer: { path: Path.WARLOCK },

    alchemist: {
        path: Path.WIZARD,
        tracker: [pool('potions')],
        step: (): StepModule => import('@/components/steps/talents/AlchemistStep.vue'),
        defaults: (): D.AlchemistData => theoremBuilderDefaults(),
        summarize: S.summarizeAlchemist
    },
    archivist: { path: Path.WIZARD },
    'component-pouch': { path: Path.WIZARD, tracker: [pool('comp')] },
    colleagues: { path: Path.WIZARD },
    countermagic: { path: Path.WIZARD, tracker: [pool('counter')] },
    'mastered-theorem': {
        path: Path.WIZARD,
        tracker: [checkbox('use')],
        step: (): StepModule => import('@/components/steps/talents/MasteredTheoremStep.vue'),
        defaults: (): D.MasteredTheoremData => ({ theorem: -1 }),
        summarize: S.summarizeMasteredTheorem
    },
    'specialty-school': {
        path: Path.WIZARD,
        step: (): StepModule => import('@/components/steps/talents/SpecialtySchoolStep.vue'),
        defaults: (): D.SpecialtySchoolData => ({ magicSchool: '' }),
        summarize: S.summarizeSpecialtySchool
    },

    'animate-objects': { path: Path.ARTIFICER },
    'artificial-parts': { path: Path.ARTIFICER },
    grenades: { path: Path.ARTIFICER, tracker: [pool('grenades')] },
    'magnum-opus': { path: Path.ARTIFICER },
    'mischief-maker': { path: Path.ARTIFICER, tracker: [checkbox('mischief')] },
    'trap-making': { path: Path.ARTIFICER },
    wandslinger: { path: Path.ARTIFICER, tracker: [checkbox('use')] },

    echo: { path: Path.PSION, tracker: [checkbox('use')] },
    foresight: { path: Path.PSION, tracker: [checkbox('use')] },
    'mind-blast': { path: Path.PSION },
    'psychic-warrior': { path: Path.PSION },
    reader: { path: Path.PSION, tracker: [checkbox('thread', 'circle')] },
    'shift-form': { path: Path.PSION, tracker: [pool('shift')] },
    'tumultuous-mind': { path: Path.PSION, tracker: [checkbox('vex')] },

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
    },

    bailiwick: {
        path: Path.WITCH,
        step: (): StepModule => import('@/components/steps/talents/BailiwickStep.vue'),
        defaults: (): D.BailiwickData => ({ word: '', title: '' }),
        summarize: S.summarizeBailiwick
    },
    'evil-eye': { path: Path.WITCH },
    familiar: {
        path: Path.WITCH,
        step: (): StepModule => import('@/components/steps/talents/FamiliarStep.vue'),
        defaults: (): D.FamiliarData => ({ name: '', description: '' }),
        summarize: S.summarizeFamiliar
    },
    herbalism: {
        path: Path.WITCH,
        tracker: [checkbox('trivial'), checkbox('minor')],
        step: (): StepModule => import('@/components/steps/talents/HerbalismStep.vue'),
        defaults: (): D.HerbalismData => ({ herbs: ['', ''] }),
        summarize: S.summarizeHerbalism
    },
    'homely-hovel': {
        path: Path.WITCH,
        step: (): StepModule => import('@/components/steps/talents/HomelyHovelStep.vue'),
        defaults: (): D.HomelyHovelData => ({ hovel: '', traits: [], customTrait: '' }),
        summarize: S.summarizeHomelyHovel
    },
    soothsayer: { path: Path.WITCH, tracker: [pool('spirits')] },
    'wonder-magnet': { path: Path.WITCH },

    'binding-word': { path: Path.SUMMONER },
    'fierce-protector': { path: Path.SUMMONER, tracker: [checkbox('use')] },
    'ley-magic': { path: Path.SUMMONER, tracker: [checkbox('use')] },
    'monster-menagerie': {
        path: Path.SUMMONER,
        step: (): StepModule => import('@/components/steps/talents/MonsterMenagerieStep.vue'),
        defaults: (): D.MonsterMenagerieData => ({
            creatures: [
                { form: '', aspects: '' },
                { form: '', aspects: '' }
            ]
        }),
        summarize: S.summarizeMonsterMenagerie
    },
    'pocket-plane': { path: Path.SUMMONER },
    'portal-network': {
        path: Path.SUMMONER,
        step: (): StepModule => import('@/components/steps/talents/PortalNetworkStep.vue'),
        defaults: (): D.PortalNetworkData => ({ travel: '', customTravel: '' }),
        summarize: S.summarizePortalNetwork
    },
    'shared-soul': { path: Path.SUMMONER }
} satisfies Record<string, TalentSpec>;
