import { CORE_TALENT_BY_PATH, Talent, TALENT_IDS, TALENTS, type CoreTalentId, type TalentSpec } from '@/talents';
import { defineAsyncComponent, type Component } from 'vue';
import ArcsStep from './components/steps/regular/ArcsStep.vue';
import BackgroundStep from './components/steps/regular/BackgroundStep.vue';
import BondsStep from './components/steps/regular/BondsStep.vue';
import HeritageStep from './components/steps/regular/HeritageStep.vue';
import PathStep from './components/steps/regular/PathStep.vue';
import PersonalityStep from './components/steps/regular/PersonalityStep.vue';
import ReviewStep from './components/steps/regular/ReviewStep.vue';
import StatsStep from './components/steps/regular/StatsStep.vue';
import TalentsStep from './components/steps/regular/TalentsStep.vue';

// Not `as const`: callers build string[] step lists from these
const MainStep = {
    PERSONALITY: 'personality',
    HERITAGE: 'heritage',
    BACKGROUND: 'background',
    BACKGROUND_2: 'background-2',
    PATH: 'path',
    TALENTS: 'talents',
    STATS: 'stats',
    ARCS: 'arcs',
    BONDS: 'bonds',
    REVIEW: 'review'
};

/** Wizard step ids: the main steps plus one per talent (talent ids come from the registry in `@/talents`). */
export const Step = { ...MainStep, ...Talent };

/** Each path's core talent id, keyed by path id. */
export const CoreTalentsByPath: Record<string, CoreTalentId> = CORE_TALENT_BY_PATH;

export const StepType = {
    MAIN: 'main',
    CORE_TALENT: 'core-talent',
    TALENT: 'talent',
    OTHER: 'other'
};

export const StepDefinitions: Record<string, { component: Component; type: string }> = {
    [Step.PERSONALITY]: {
        component: PersonalityStep,
        type: StepType.MAIN
    },
    [Step.HERITAGE]: {
        component: HeritageStep,
        type: StepType.MAIN
    },
    [Step.BACKGROUND]: {
        component: BackgroundStep,
        type: StepType.MAIN
    },
    [Step.BACKGROUND_2]: {
        component: BackgroundStep,
        type: StepType.MAIN
    },
    [Step.PATH]: {
        component: PathStep,
        type: StepType.MAIN
    },
    [Step.TALENTS]: {
        component: TalentsStep,
        type: StepType.MAIN
    },
    [Step.STATS]: {
        component: StatsStep,
        type: StepType.MAIN
    },
    [Step.ARCS]: {
        component: ArcsStep,
        type: StepType.MAIN
    },
    [Step.BONDS]: {
        component: BondsStep,
        type: StepType.MAIN
    },
    [Step.REVIEW]: {
        component: ReviewStep,
        type: StepType.MAIN
    }
};

// Talent steps, loaded on first use
for (const id of TALENT_IDS) {
    const spec: TalentSpec = TALENTS[id];
    if (!spec.step) continue;
    StepDefinitions[id] = {
        component: defineAsyncComponent(spec.step),
        type: spec.core ? StepType.CORE_TALENT : StepType.TALENT
    };
}
