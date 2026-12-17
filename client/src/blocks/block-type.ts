import type { TableEntry } from '@/schema/table';
import type { JsonPathSegment } from '@/utils/json-path';
import type { Component } from 'vue';
import type { z } from 'zod';

/**
 * The parts of a world a value check reads. Structural, so block modules don't depend on the World
 * type (which is built from them).
 */
export interface WorldLookup {
    tables: Readonly<Record<string, { entries: readonly TableEntry[] }>>;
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
    /** Option sources: `tables.<id>`, `paths` or another block's bind. */
    sources?: RefSite[];
    /** References that must name a world table. */
    tables?: RefSite[];
    /** References that must name another block's bind (`filterBy`, crucible `target`…). */
    binds?: RefSite[];
}

/**
 * A block type is one module: its config schema, its links, the schema of the value it binds, and
 * (filled in by later tasks) its player view, designer form and sheet view.
 */
export interface BlockType<C extends { type: string }> {
    type: C['type'];
    config: z.ZodType<C>;
    refs(config: C): BlockRefs;
    /** Schema for the value stored at `config.bind`. Omitted for blocks that store nothing. */
    value?(config: C, ctx: ValueContext): z.ZodType;
    playerView?: Component;
    designerForm?: Component;
    sheetView?: Component;
}
