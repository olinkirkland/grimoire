import { getBlockType } from '@/blocks/registry';
import type { FieldValue } from '@/schema/character';
import { indexBinds } from '@/schema/world-index';
import type { World } from '@/schema/world';
import { withEffects } from './effects';
import { withoutStaleTalentAnswers } from './talent-answers';

/** True when an answer this empty should be removed rather than stored. */
export function isEmptyValue(value: FieldValue | undefined): value is undefined {
    return value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
}

/**
 * The fields that pass their block's value check, so a saved character always loads. Answers that
 * went stale (a Mastered Theorem whose theorem was renamed) are left out, and so are the answers of talents the
 * character no longer has (Spellcraft theorems after switching to Fighter). Repeats until stable,
 * since dropping one answer can change the options of another.
 */
export function validFields(fields: Readonly<Record<string, FieldValue>>, world: World): Record<string, FieldValue> {
    const binds = indexBinds(world);
    let current = withoutStaleTalentAnswers(fields, world);
    for (let pass = 0; pass < 10; pass++) {
        const next: Record<string, FieldValue> = {};
        // A pick may be an entry an effect adds to its source.
        const context = { world, fields: withEffects(world, current, binds) };
        for (const [bind, value] of Object.entries(current)) {
            const site = binds.get(bind);
            const schema = site && getBlockType(site.block.type)?.value?.(site.block, context);
            if (schema?.safeParse(value).success) next[bind] = value;
        }
        if (Object.keys(next).length === Object.keys(current).length) return next;
        current = next;
    }
    return current;
}
