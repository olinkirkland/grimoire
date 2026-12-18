type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function withoutPage(item: unknown): unknown {
    if (!isRecord(item) || !('page' in item)) return item;
    const { page: _page, ...rest } = item;
    return rest;
}

/** A block list with the book page left off its `text` blocks. */
function cleanBlocks(blocks: unknown): unknown {
    if (!Array.isArray(blocks)) return blocks;
    return blocks.map((block) => (isRecord(block) && block.type === 'text' ? withoutPage(block) : block));
}

function cleanList(list: unknown, each: (item: Json) => unknown): unknown {
    return Array.isArray(list) ? list.map((item) => (isRecord(item) ? each(item) : item)) : list;
}

/**
 * A world document, or a character's world snapshot (same `steps` / `talents` / `paths` lists), without the
 * book page numbers old documents carry: `page` on paths, talents and `text` blocks (those of steps and talent
 * pages too). The format no longer has the field and its schemas are strict, so this runs before validating
 * anything stored, imported or shared. Returns a new value; anything that isn't an object comes back as it is.
 */
export function stripBookPages<T>(input: T): T {
    if (!isRecord(input)) return input;
    const next: Json = { ...input };
    if ('paths' in next) next.paths = cleanList(next.paths, withoutPage);
    if ('talents' in next)
        next.talents = cleanList(next.talents, (talent) => {
            const clean = withoutPage(talent) as Json;
            return 'blocks' in clean ? { ...clean, blocks: cleanBlocks(clean.blocks) } : clean;
        });
    if ('steps' in next)
        next.steps = cleanList(next.steps, (step) =>
            'blocks' in step ? { ...step, blocks: cleanBlocks(step.blocks) } : step
        );
    return next as T;
}
