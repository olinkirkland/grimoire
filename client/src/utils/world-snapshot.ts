import { getBlockType, type Block } from '@/blocks/registry';
import type { Character, FieldValue } from '@/schema/character';
import { PATHS_SOURCE, TABLE_PREFIX } from '@/schema/primitives';
import { entryId, tableSchema, type Table } from '@/schema/table';
import { indexBinds } from '@/schema/world-index';
import { pathSchema, stepSchema, talentSchema, type World } from '@/schema/world';
import { z } from 'zod';
import { stripBookPages } from './strip-book-pages';

/**
 * The part of a world one character needs to be read without that world: the world's name,
 * the steps (only the blocks the character fills), the talents it took or filled in,
 * and the paths and table entries its answers name.
 */
export const worldSnapshotSchema = z.strictObject({
    world: z.strictObject({ id: z.string().min(1), name: z.string().min(1), version: z.string().optional() }),
    steps: z.array(stepSchema),
    talents: z.array(talentSchema),
    paths: z.array(pathSchema),
    tables: z.record(z.string(), tableSchema)
});

export type WorldSnapshot = z.infer<typeof worldSnapshotSchema>;

/** A snapshot as read back: older ones also carry the sheet layout the app no longer has, which is ignored. */
const storedSnapshotSchema = worldSnapshotSchema.extend({ sheet: z.unknown().optional() });

/** A field value as a string list, ignoring anything of another shape. */
function asStrings(value: unknown): string[] {
    if (typeof value === 'string') return value ? [value] : [];
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** Every string inside a field value (option ids, list entries, plus/minus words). */
function strings(value: FieldValue | undefined): string[] {
    if (value === undefined) return [];
    if (typeof value === 'object' && !Array.isArray(value) && 'plus' in value && 'minus' in value)
        return [...asStrings(value.plus), ...asStrings(value.minus)];
    return asStrings(value);
}

/** The table and path options `block`'s answer names, added to `tables` and `paths`. */
function collectOptions(block: Block, value: FieldValue | undefined, world: World, snapshot: WorldSnapshot) {
    const picked = new Set(strings(value));
    if (!picked.size) return;
    const refs = getBlockType(block.type)?.refs(block);
    for (const { ref } of refs?.sources ?? []) {
        if (ref === PATHS_SOURCE) {
            for (const path of world.paths) {
                if (picked.has(path.id) && !snapshot.paths.includes(path)) snapshot.paths.push(path);
            }
        } else if (ref.startsWith(TABLE_PREFIX)) {
            const id = ref.slice(TABLE_PREFIX.length);
            const table = world.tables[id];
            if (!table) continue;
            const kept = snapshot.tables[id]?.entries ?? [];
            const entries = table.entries.filter((entry) => kept.includes(entry) || picked.has(entryId(entry)));
            if (entries.length) snapshot.tables[id] = { ...(table.label ? { label: table.label } : {}), entries };
        }
    }
}

/** The snapshot of `world` that `character` needs. Kept small: unused blocks, talents and options are left out. */
export function buildSnapshot(character: Pick<Character, 'fields'>, world: World): WorldSnapshot {
    const fields = character.fields;
    const binds = indexBinds(world);
    const snapshot: WorldSnapshot = {
        world: { id: world.id, name: world.name, ...(world.version ? { version: world.version } : {}) },
        steps: [],
        talents: [],
        paths: [],
        tables: {}
    };

    for (const step of world.steps) {
        const blocks = step.blocks.filter(
            (block) => 'bind' in block && block.bind !== undefined && block.bind in fields
        );
        if (blocks.length) snapshot.steps.push({ ...step, blocks });
    }

    // Talents the character took (any talent-picker answer) or answered a talent block for.
    const talentIds = new Set<string>();
    for (const block of world.steps.flatMap((step) => step.blocks)) {
        if (block.type === 'talent-picker') asStrings(fields[block.bind]).forEach((id) => talentIds.add(id));
    }
    for (const bind of Object.keys(fields)) {
        const match = binds.get(bind)?.path;
        if (match?.[0] === 'talents' && typeof match[1] === 'number') talentIds.add(world.talents[match[1]]?.id ?? '');
    }
    snapshot.talents = world.talents.filter((talent) => talentIds.has(talent.id));

    for (const [bind, value] of Object.entries(fields)) {
        const block = binds.get(bind)?.block;
        if (block) collectOptions(block, value, world, snapshot);
    }
    // A path's own talents the character doesn't hold are left out with the rest; its core talent is held.
    const kept = new Set(snapshot.talents.map((talent) => talent.id));
    snapshot.paths = snapshot.paths.map(({ talents, ...path }) => {
        const own = talents?.filter((id) => kept.has(id)) ?? [];
        return own.length ? { ...path, talents: own } : path;
    });
    return snapshot;
}

/** A world rebuilt from a character's snapshot, or null when it has none or it isn't valid. */
export function snapshotWorld(character: Pick<Character, 'worldId' | 'worldSnapshot'>): World | null {
    const result = storedSnapshotSchema.safeParse(stripBookPages(character.worldSnapshot));
    if (!result.success || result.data.world.id !== character.worldId) return null;
    const { world, steps, talents, paths, tables } = result.data;
    const tableMap: Record<string, Table> = tables;
    return { schemaVersion: 1, ...world, steps, talents, paths, tables: tableMap };
}
