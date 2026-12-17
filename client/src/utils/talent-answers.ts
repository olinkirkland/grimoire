import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';
import { syncTalentPicks } from './talent-picks';

/** The ids of the talents a character holds: each talent picker's synced value (core talent first, then picks). */
export function heldTalentIds(world: World, fields: Readonly<Record<string, FieldValue>>): Set<string> | null {
    const held = new Set<string>();
    let found = false;
    for (const step of world.steps) {
        for (const block of step.blocks) {
            if (block.type !== 'talent-picker') continue;
            found = true;
            const path = fields[block.pathFrom];
            const stored = fields[block.bind];
            const current = Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
            for (const id of syncTalentPicks(block, world, typeof path === 'string' ? path : undefined, current))
                held.add(id);
        }
    }
    return found ? held : null;
}

/**
 * The fields without the answers of talents the character no longer has: binds written by the blocks
 * and trackers of a talent that is neither the path's core talent nor picked. Other fields are untouched.
 */
export function withoutStaleTalentAnswers(
    fields: Readonly<Record<string, FieldValue>>,
    world: World
): Record<string, FieldValue> {
    const held = heldTalentIds(world, fields);
    if (!held) return { ...fields };
    const stale = new Set<string>();
    for (const talent of world.talents) {
        if (held.has(talent.id)) continue;
        for (const block of [...(talent.blocks ?? []), ...(talent.trackers ?? [])]) {
            if ('bind' in block && block.bind) stale.add(block.bind);
        }
    }
    // A bind shared with a held talent's block stays.
    for (const talent of world.talents) {
        if (!held.has(talent.id)) continue;
        for (const block of [...(talent.blocks ?? []), ...(talent.trackers ?? [])]) {
            if ('bind' in block && block.bind) stale.delete(block.bind);
        }
    }
    return Object.fromEntries(Object.entries(fields).filter(([bind]) => !stale.has(bind)));
}
