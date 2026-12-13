import { Path } from '@/path';
import type * as D from './data-types';
import type { StepModule, TalentSpec } from './types';

const emptyDomain = (): D.Domain => ({ name: '', description: '', tenets: '', magic: '' });

/** Shared defaults of spellcraft, arcane training and alchemist. */
export const theoremBuilderDefaults = (): D.TheoremBuilderData => ({
    spellCrucibles: { style: '', essence: '', focus: '' },
    builder: { theorem: '', magicSchool: '' },
    theorems: []
});

/** Each path's core talent, keyed by talent id. */
export const CORE_TALENTS = {
    custom: {
        path: Path.ADVENTURER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/CustomStep.vue'),
        defaults: (): D.CustomData => ({ name: '', description: '', growth: '' })
    },
    bardsong: {
        path: Path.BARD,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/BardsongStep.vue'),
        defaults: (): D.BardsongData => ({ bardicInstrument: '' })
    },
    frenzy: {
        path: Path.BERSERKER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/FrenzyStep.vue'),
        defaults: (): D.FrenzyData => ({ frenzySources: [], notFrenzySources: [], scars: ['', '', ''] })
    },
    'channel-divinity': {
        path: Path.CLERIC,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/ChannelDivinityStep.vue'),
        defaults: (): D.ChannelDivinityData => ({
            god: { name: '', epithet: '' },
            holySymbol: '',
            domains: [emptyDomain(), emptyDomain(), emptyDomain()]
        })
    },
    'wild-shape': {
        path: Path.DRUID,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/WildShapeStep.vue'),
        defaults: (): D.WildShapeData => ({ druidicTells: '' })
    },
    'weapon-mastery': {
        path: Path.FIGHTER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/WeaponMasteryStep.vue'),
        defaults: (): D.WeaponMasteryData => ({ origin: '', originCrucible: '', style: '' })
    },
    discipline: {
        path: Path.MONK,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/DisciplineStep.vue'),
        defaults: (): D.DisciplineData => ({
            martialArtsStyle: { concepts: '', stances: '', weapons: '' },
            martialArtsCrucibles: { concepts: '', stances: '', weapons: '' }
        })
    },
    oathsworn: {
        path: Path.PALADIN,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/OathswornStep.vue'),
        defaults: (): D.OathswornData => ({ builder: '', tenets: ['', '', ''] })
    },
    'hunters-mark': {
        path: Path.RANGER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/HuntersMarkStep.vue'),
        defaults: (): D.HuntersMarkData => ({ traps: ['', ''] })
    },
    expertise: {
        path: Path.ROGUE,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/ExpertiseStep.vue'),
        defaults: (): D.ExpertiseData => ({
            skillset: '',
            guildTraits: [],
            notGuildTraits: [],
            crimeBuilder: '',
            crime: ''
        })
    },
    sorcery: {
        path: Path.SORCERER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/SorceryStep.vue'),
        defaults: (): D.SorceryData => ({ magicPaths: [], techniques: [], wildSurgeCrucibles: { a: '', b: '' } })
    },
    pact: {
        path: Path.WARLOCK,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/PactStep.vue'),
        defaults: (): D.PactData => ({
            patron: {
                name: '',
                communication: '',
                followerSize: 'some',
                details: '',
                color: '',
                patronCrucibles: { nature: '', desires: '' }
            }
        })
    },
    spellcraft: {
        path: Path.WIZARD,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/SpellcraftStep.vue'),
        defaults: (): D.SpellcraftData => theoremBuilderDefaults()
    },
    'awakened-mind': {
        path: Path.PSION,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/AwakenedMindStep.vue')
    },
    ingenuity: {
        path: Path.ARTIFICER,
        core: true,
        step: (): StepModule => import('@/components/steps/core-talents/IngenuityStep.vue'),
        defaults: (): D.IngenuityData => ({ babble: '', babbleCrucibles: { prefix: '', suffix: '' } })
    }
} satisfies Record<string, TalentSpec>;
