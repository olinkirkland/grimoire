import { ref, watch, type Ref } from 'vue';

/** Which way a step transition slides: `right` going forward (to a later place), `left` going back. */
export type StepDirection = 'right' | 'left';

/** The direction from one place in an ordered row to another, or null when either is unknown (-1) or they match. */
export function stepDirection(from: number, to: number): StepDirection | null {
    if (from < 0 || to < 0 || from === to) return null;
    return to > from ? 'right' : 'left';
}

/**
 * Follows a place in an ordered row (a step row, a rail) and keeps the direction of the last move, for
 * `<Transition :name="`step-transition--${direction}`">`. The watcher runs before the render that swaps the
 * content, so the new direction is in place when the transition starts.
 */
export function useStepDirection(position: () => number): Ref<StepDirection> {
    const direction = ref<StepDirection>('right');
    watch(position, (to, from) => {
        const next = stepDirection(from, to);
        if (next) direction.value = next;
    });
    return direction;
}
