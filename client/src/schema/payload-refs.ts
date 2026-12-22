import { sourceList } from '@/blocks/options';
import { getBlockType } from '@/blocks/registry';
import { formatJsonPath } from '@/utils/json-path';
import type { CrossRefIssue } from './cross-refs';
import { itemId } from './list';
import { LIST_PREFIX } from './primitives';
import { indexBinds, walkBlocks } from './world-index';
import type { World } from './world';

/**
 * A Choice block's `payloadTarget` must name another block's bind, and every payload on the lists it offers must
 * be a value that block accepts (a string array for an Input Text List). Every issue points at the block's
 * `payloadTarget`, so the lenient loader drops only the payload write, never the block.
 */
export function checkPayloadTargets(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);
    for (const { block, path } of walkBlocks(world)) {
        if (block.type !== 'choice' || block.payloadTarget === undefined) continue;
        const at = [...path, 'payloadTarget'];
        const target = block.payloadTarget;
        if (target === block.bind) {
            errors.push({ path: at, message: `"${target}" is this block's own bind` });
            continue;
        }
        const site = binds.get(target);
        if (!site) {
            errors.push({ path: at, message: `"${target}" is not an existing bind` });
            continue;
        }
        const schema = getBlockType(site.block.type)?.value?.(site.block, { world, fields: {} });
        if (!schema) continue;
        for (const ref of sourceList(block.source)) {
            if (!ref.startsWith(LIST_PREFIX)) continue;
            const listId = ref.slice(LIST_PREFIX.length);
            for (const item of world.lists[listId]?.items ?? []) {
                if (typeof item === 'string' || item.payload === undefined) continue;
                const result = schema.safeParse(item.payload);
                if (result.success) continue;
                const [issue] = result.error.issues;
                const where = issue.path.length ? ` at ${formatJsonPath(issue.path)}` : '';
                errors.push({
                    path: at,
                    message: `The payload of "${itemId(item)}" in list "${listId}" doesn't fit "${target}"${where}: ${issue.message}`
                });
            }
        }
    }
    return errors;
}
