// The types `designer-store` shares with its action files and the designer's components.

/** Edit shows outlines and Edit badges; Test runs the draft like the player flow. */
export type DesignerMode = 'edit' | 'test';

/** What the left panel lists: the steps (with talent pages), the world's data (paths, talents, lists) or the sheet's pages. */
export type DesignerPanel = 'steps' | 'data' | 'sheet';

/** What the canvas shows: a step, the selected data item (`catalog`, in Data mode), a talent's page or a sheet page. */
export type DesignerView = 'step' | 'catalog' | 'talent' | 'sheet';

/**
 * What the properties drawer shows: one block of the step or talent page on the canvas (by its `path`: its index in
 * the page's blocks, then in each frame down to it), a path or a talent (by its
 * place in the draft's `paths` or `talents`), a box of a sheet page (by the page's and the box's place in the stored
 * sheet, which counts boxes with problems too), a list (by its id; with `item`, the item at that place in it), or nothing (the step's properties). World
 * Settings open in a dialog from the top bar.
 */
export type DesignerSelection =
    | { kind: 'block'; path: number[] }
    | { kind: 'path'; index: number }
    | { kind: 'talent'; index: number }
    | { kind: 'box'; page: number; box: number }
    | { kind: 'list'; id: string; item?: number }
    | null;

/** Why a world can't be opened in the designer. */
export type DesignerOpenResult = 'ok' | 'read-only' | 'missing';
