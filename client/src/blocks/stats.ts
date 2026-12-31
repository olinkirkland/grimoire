import { bindPathSchema, gameTextSchema, idSchema, requiredSchema } from '@/schema/primitives';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';

const statSchema = z.strictObject({
    id: idSchema,
    label: gameTextSchema,
    description: gameTextSchema.optional()
});

/** Every stat starts at `base`; spend `points` more, up to `max` in any one stat. */
export const statsConfig = z
    .strictObject({
        type: z.literal('stats'),
        stats: z.array(statSchema).min(1),
        base: z.int().min(0),
        points: z.int().min(0),
        max: z.int().min(0),
        required: requiredSchema,
        bind: bindPathSchema
    })
    .superRefine((config, ctx) => {
        if (config.max < config.base) ctx.addIssue({ code: 'custom', path: ['max'], message: 'max is below base' });
        const seen = new Set<string>();
        config.stats.forEach((stat, index) => {
            if (seen.has(stat.id))
                ctx.addIssue({ code: 'custom', path: ['stats', index, 'id'], message: `Duplicate stat "${stat.id}"` });
            seen.add(stat.id);
        });
    });

export type StatsBlock = z.infer<typeof statsConfig>;

export const statsBlock = {
    type: 'stats',
    config: statsConfig,
    defaultBlock: (refs) => ({
        type: 'stats',
        stats: [
            { id: 'strength', label: 'Strength' },
            { id: 'wits', label: 'Wits' }
        ],
        base: 1,
        points: 2,
        max: 3,
        bind: freshBind('stats', refs.binds)
    }),
    refs: (config) => ({ bind: config.bind }),
    value: (config) => {
        const rating = z.int().min(config.base).max(config.max);
        const shape = Object.fromEntries(config.stats.map((stat) => [stat.id, rating]));
        const budget = config.base * config.stats.length + config.points;
        return z
            .strictObject(shape)
            .partial()
            .refine((value) => Object.values(value).reduce<number>((sum, n) => sum + (n ?? 0), 0) <= budget, {
                error: `Spends more than ${config.points} points`
            });
    }
} satisfies BlockType<StatsBlock>;
