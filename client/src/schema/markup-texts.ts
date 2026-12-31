import type { JsonPathSegment } from '@/utils/json-path';
import { isRecord, record } from '@/utils/record';

type Node = Record<string, unknown>;

/** One text of a world that players see as markup: `owner[key]`, at `path` in the document. */
export interface MarkupText {
    owner: Node;
    key: string;
    text: string;
    path: JsonPathSegment[];
}

function* records(value: unknown, path: JsonPathSegment[]): Generator<{ node: Node; path: JsonPathSegment[] }> {
    if (!Array.isArray(value)) return;
    for (const [index, item] of (value as unknown[]).entries())
        if (isRecord(item)) yield { node: item, path: [...path, index] };
}

function* textsOf(owner: Node, path: JsonPathSegment[], keys: readonly string[]): Generator<MarkupText> {
    for (const key of keys) {
        const text = owner[key];
        if (typeof text === 'string') yield { owner, key, text, path: [...path, key] };
    }
}

function* blockTexts(blocks: unknown, at: JsonPathSegment[]): Generator<MarkupText> {
    for (const { node, path } of records(blocks, at)) {
        if (node.type === 'frame') yield* blockTexts(node.blocks, [...path, 'blocks']);
        if (node.type === 'text') yield* textsOf(node, path, ['body']);
        if (node.type === 'plus-minus') yield* textsOf(node, path, ['prompt', 'example']);
        if (node.type === 'stats')
            for (const stat of records(node.stats, [...path, 'stats']))
                yield* textsOf(stat.node, stat.path, ['description']);
        const suggestion = record(node.suggestion);
        if (suggestion?.type === 'markov') yield* textsOf(suggestion, [...path, 'suggestion'], ['text']);
    }
}

/**
 * Every text outside the sheet that shows markup, and so fills in `{{bind.path}}` variables: the system's
 * description, texts in blocks, and the descriptions of list items, paths and talents. Reads a document as stored,
 * which may be unfinished, and passes over anything of the wrong shape.
 */
export function* markupTexts(document: Readonly<Node>): Generator<MarkupText> {
    yield* textsOf(document, [], ['description']);
    for (const [id, list] of Object.entries(record(document.lists) ?? {}))
        for (const { node, path } of records(record(list)?.items, ['lists', id, 'items']))
            yield* textsOf(node, path, ['description']);
    for (const { node, path } of records(document.paths, ['paths'])) yield* textsOf(node, path, ['description']);
    for (const { node, path } of records(document.talents, ['talents'])) {
        yield* textsOf(node, path, ['text', 'growth']);
        yield* blockTexts(node.blocks, [...path, 'blocks']);
    }
    for (const { node, path } of records(document.steps, ['steps']))
        yield* blockTexts(node.blocks, [...path, 'blocks']);
}
