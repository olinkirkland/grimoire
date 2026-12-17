import type Adventurer from '@/adventurer';
import type { Component } from 'vue';

/** Marks a talent that any path may take (none do yet). */
export const ANY_PATH = 'any';

/** A step component module, as a dynamic `import()` of a .vue file resolves. */
export type StepModule = Promise<{ default: Component }>;

/**
 * Lazily loads a talent's step component, so the registry can be imported without pulling in Vue files.
 * Write each loader with an explicit `(): StepModule` return type: inferring it from the `import()` would make the
 * registry's type depend on the component's, which depends on the registry (via `AdventurerWithTalent`), and
 * vue-tsc overflows its stack on that cycle.
 */
export type StepLoader = () => StepModule;

/**
 * Everything the app knows about one talent. The talent's id is its key in the registry.
 * @typeParam D - The shape of this talent's entry in `Adventurer.talentsData`.
 */
export interface TalentSpec<D = unknown> {
    /** Path id (see `Path`) the talent belongs to, or `ANY_PATH`. */
    path: string;
    /** True for the path's core talent, which every adventurer on that path gets. */
    core?: boolean;
    /** Step shown in the adventurer wizard after the talents step (or after the path step for core talents). */
    step?: StepLoader;
    /** Fresh default `talentsData` entry; talents without one store no data. */
    defaults?: () => D;
    /**
     * Lines for the sheet's notes section, from this talent's data. Gets the whole adventurer too, since some talents
     * read the path or other talents' data. Talents without it add no notes.
     * Method syntax on purpose: it makes `data` bivariant, so specs with a concrete `D` satisfy `TalentSpec`.
     */
    summarize?(data: D, adventurer: Adventurer): string[];
    /** What the character sheet prints beside the talent for players to tick off during play, in print order. */
    tracker?: TrackerSpec[];
}

/** How a tracker's boxes are drawn. Diamonds are the paladin's smite. */
export type TrackerShape = 'square' | 'circle' | 'diamond';

/**
 * One tracker printed in the sheet's trackers column beside a talent: castings, pools, push boxes, growth boxes.
 * Mirrors the official Grimwild v1.4 path sheets.
 */
export interface TrackerSpec {
    /** Key under `Sheet.Trackers` in the translations. */
    label: string;
    shape: TrackerShape;
    /** Boxes available from the start, drawn in black. */
    boxes: number;
    /** Boxes unlocked later (growth), drawn in gray after the black ones. */
    extra?: number;
    /** Big boxes for a die pool (e.g. Alchemist's potions), written in rather than ticked. */
    pool?: boolean;
    /** Label beside the boxes instead of above them. */
    inline?: boolean;
    /** Boxes per row; all on one row when omitted. */
    perRow?: number;
    /** Shares a row with neighbouring `cell` trackers instead of taking a row of its own. */
    cell?: boolean;
    /** Printed under the talent text as a pool box with a labelled write-in field beside it (e.g. cleric domains). */
    field?: boolean;
}
