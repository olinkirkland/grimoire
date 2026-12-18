import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { stepDirection, useStepDirection } from './step-direction';

describe('stepDirection', () => {
    it('slides right going forward and left going back', () => {
        expect(stepDirection(0, 2)).toBe('right');
        expect(stepDirection(3, 1)).toBe('left');
    });

    it('has no direction for an unknown place or no move', () => {
        expect(stepDirection(-1, 2)).toBeNull();
        expect(stepDirection(2, -1)).toBeNull();
        expect(stepDirection(1, 1)).toBeNull();
    });
});

describe('useStepDirection', () => {
    it('keeps the direction of the last real move', async () => {
        const position = ref(0);
        const direction = useStepDirection(() => position.value);
        expect(direction.value).toBe('right');
        position.value = 3;
        await nextTick();
        expect(direction.value).toBe('right');
        position.value = 1;
        await nextTick();
        expect(direction.value).toBe('left');
        position.value = -1;
        await nextTick();
        expect(direction.value).toBe('left');
    });
});
