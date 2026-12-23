import type { ListItem } from '@/schema/list';
import type { JsonPathSegment } from '@/utils/json-path';
import type { z } from 'zod';
import type { DraftRefs } from './default-refs';

/**
 * The parts of a world a value check reads. Structural, so block modules don't depend on the World
 * type (which is built from them).
 */
export interface WorldLookup {
    lists: Readonly<Record<string, { items: readonly ListItem[] }>>;
    paths: readonly { id: string }[];
    talents: readonly { id: string }[];
}

/** What a value check can see besides the block's own config. */
export interface ValueContext {
    world: WorldLookup;
    /** The character's answers so far; empty when a world is checked on its own. */
    fields: Readonly<Record<string, unknown>>;
}

/** One reference inside a block's config: its key path within the block and the referenced string. */
export interface RefSite {
    key: JsonPathSegment[];
    ref: string;
}

/** The links a block declares, checked against the rest of the world. */
export interface BlockRefs {
    /** Where the block writes its answer. */
    bind?: string;
    /** Option sources: `lists.<id>`, `paths` or another block's bind. */
    sources?: RefSite[];
    /** References that must name a world list. */
    lists?: RefSite[];
    /** References that must name another block's bind. */
    binds?: RefSite[];
}

/**
 * A block type is one module: its config schema, its default, its links and the schema of the value it binds.
 * Its views are listed per surface, keyed by block type (`components/blocks/player/index.ts`,
 * later the designer forms).
 */
export interface BlockType<C extends { type: string }> {
    type: C['type'];
    config: z.ZodType<C>;
    /**
     * The block the palette adds: valid by `config`, with a bind no other block of the draft uses, and references to
     * the draft's first list or bind where it has one. Its texts are world content, written into the world, not app
     * text.
     */
    defaultBlock(refs: DraftRefs): C;
    refs(config: C): BlockRefs;
    /** Schema for the value stored at `config.bind`. Omitted for blocks that store nothing. */
    value?(config: C, ctx: ValueContext): z.ZodType;
    /**
     * When a stored value fails `value`, remove just that answer on load or import instead of rejecting the
     * character. For answers that can go stale outside the world, like a built-in image that was renamed.
     */
    dropInvalid?: boolean;
}
