import { bindPathSchema, gameTextSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';

/**
 * Boxes, a die pool or a counter.
 * - boxes: `count` boxes plus `growth` boxes unlocked by levelling up; the value is how many are marked.
 * - pool: a `count`d pool; the value is the dice left.
 * - counter: starts at `count`; the value is the current number.
 */
export const trackerConfig = z.strictObject({
    type: z.literal('tracker'),
    label: gameTextSchema,
    kind: z.enum(['boxes', 'pool', 'counter']),
    count: z.int().min(0),
    growth: z.int().min(0).optional(),
    bind: bindPathSchema.optional()
});

export type TrackerBlock = z.infer<typeof trackerConfig>;

export const trackerBlock = {
    type: 'tracker',
    config: trackerConfig,
    defaultBlock: () => ({ type: 'tracker', label: 'Tracker', kind: 'boxes', count: 3 }),
    refs: (config) => ({ bind: config.bind }),
    value: (config) => {
        if (config.kind === 'counter') return z.int().min(0);
        return z
            .int()
            .min(0)
            .max(config.count + (config.growth ?? 0));
    }
} satisfies BlockType<TrackerBlock>;
