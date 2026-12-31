import type { Block, BlockTypeName } from '@/blocks/registry';
import { getImage, isHttpsUrl } from '@/utils/ui/images';
import type { JsonPathSegment } from '@/utils/json-path';
import { markupVariables } from '@/utils/markup';
import { variableProblem, variableTarget } from '@/utils/character/text-variables';
import type { CrossRefIssue } from './cross-refs';
import type { SheetContent } from './sheet';
import { indexBinds } from './world-index';
import type { World } from './world';

/** The block types whose answers a kind of content can show, for those that need a certain one. */
const ANSWERED_BY: Partial<Record<SheetContent['kind'], BlockTypeName[]>> = {
    choices: ['choice', 'plus-minus', 'path-picker'],
    stats: ['stats'],
    image: ['image-picker']
};

/**
 * Every answer the sheet shows must be one a block of the world writes, of a type its box can show, and a fixed
 * image must exist. Each issue points inside its box, so the lenient loader leaves out only that box.
 */
export function checkSheetRefs(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);

    const checkMarkup = (path: JsonPathSegment[], text: string) => {
        for (const variable of new Set(markupVariables(text))) {
            const message = variableProblem(world, variable, binds);
            if (message) errors.push({ path, message });
        }
    };

    const bindProblem = (kind: SheetContent['kind'], bind: string): string | null => {
        if (kind === 'answer') {
            if (!variableTarget(binds, bind)) return `"${bind}" is not an existing bind`;
            return variableProblem(world, bind, binds);
        }
        const block: Block | undefined = binds.get(bind)?.block;
        if (!block) return `"${bind}" is not an existing bind`;
        const types = ANSWERED_BY[kind];
        if (!types || types.includes(block.type)) return null;
        return `"${bind}" is answered by a ${block.type} block; "${kind}" needs one from a block of type ${types.join(' or ')}`;
    };

    world.sheet?.pages.forEach((page, p) => {
        page.boxes.forEach(({ title, content }, b) => {
            const path = ['sheet', 'pages', p, 'boxes', b];
            if (title !== undefined) checkMarkup([...path, 'title'], title);
            if (content.kind === 'text') checkMarkup([...path, 'content', 'body'], content.body);
            if ('bind' in content && content.bind !== undefined) {
                const message = bindProblem(content.kind, content.bind);
                if (message) errors.push({ path: [...path, 'content', 'bind'], message });
            }
            if (content.kind === 'image' && content.image !== undefined) {
                if (!isHttpsUrl(content.image) && !getImage(content.image))
                    errors.push({
                        path: [...path, 'content', 'image'],
                        message: `"${content.image}" is not a built-in image`
                    });
            }
        });
    });
    return errors;
}
