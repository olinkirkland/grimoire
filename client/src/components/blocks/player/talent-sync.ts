import { flatBlocks, type Block } from '@/blocks/registry';
import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';
import { syncTalentPicks } from '@/utils/character/talent-picks';

type Write = (bind: string, value: FieldValue | undefined) => void;

function pickers(world: World) {
    return world.steps.flatMap((step) =>
        flatBlocks(step.blocks).filter(
            (block): block is Extract<Block, { type: 'talent-picker' }> => block.type === 'talent-picker'
        )
    );
}

/**
 * Keeps every talent picker's value in step with the chosen path: the path's core talent is given
 * first, and picks that no longer fit are dropped. Writes only when something changed.
 */
export function syncTalentPickers(world: World, fields: Readonly<Record<string, unknown>>, write: Write) {
    for (const picker of pickers(world)) {
        const path = fields[picker.pathFrom];
        const stored = fields[picker.bind];
        const current = Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
        const next = syncTalentPicks(picker, world, typeof path === 'string' ? path : undefined, current);
        if (JSON.stringify(next) !== JSON.stringify(current)) write(picker.bind, next);
    }
}
