/** How a list reorders by dragging (`useSortableList`). */
export interface SortableListOptions {
    /** The attribute every row that moves carries (e.g. `data-canvas-block`); other children stay put. */
    rowAttribute: string;
    /** Where a row is grabbed (a selector inside it); the whole row when left out. */
    handle?: string;
    /** Turns dragging off while it returns true. */
    disabled?: () => boolean;
    /** Called once a row is dropped somewhere else: its place before and after, among the rows that move. */
    onReorder: (from: number, to: number) => void;
    /**
     * Lets rows move between the lists that share this group's `name` (a block into or out of a frame). `accepts`
     * says whether a row may be dropped into this list.
     */
    group?: { name: string; accepts?: (row: HTMLElement) => boolean };
    /** Called once a row is dropped into another list of the group: the two lists and its place in each. */
    onTransfer?: Transfer;
    /** Whether rows reorder within this list (default true); off for a list rows are only dragged out of. */
    sort?: boolean;
    /** The selector of rows that hold a list of their own (frames): they stay put while a row is dragged into them. */
    nests?: string;
    /** Whether the rows run left to right (default: top to bottom); only used with `nests`. */
    horizontal?: () => boolean;
    /**
     * The selector of the rows of the lists rows are dropped into, when they differ from this list's (palette tiles
     * dropped among canvas blocks); a transfer's target place counts those.
     */
    targetRow?: string;
    /**
     * Keeps a normal-looking tile in the list where the dragged row was, and hides the row itself while it is still
     * in this list (palette tiles, which are only dropped elsewhere: the palette never loses or doubles a tile).
     */
    standIn?: boolean;
    /**
     * Moves the row itself in the list (chips): no translucent copy is left behind and the copy that follows the
     * pointer is invisible, so only the row slides to where it will land, the others making room.
     */
    inline?: boolean;
}

/** A row moved from one list to another: the lists, and its place among the rows that move in each. */
export type Transfer = (fromList: HTMLElement, from: number, toList: HTMLElement, to: number) => void;
