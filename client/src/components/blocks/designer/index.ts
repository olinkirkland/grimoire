import type { BlockTypeName } from '@/blocks/registry';
import type { Component } from 'vue';

/**
 * The designer form of every block type: the properties-drawer form that edits the block's config in the
 * World Designer. Filled in by #64; until a type has one, the drawer shows its config as read-only JSON.
 *
 * A form gets the stored block as its `block` prop (it may be unfinished, so it is `unknown`) and emits
 * `update` with the whole new block, which the designer writes into the draft. When every type has a form,
 * this becomes a full `Record` and a test checks it like `playerViews`.
 */
export interface DesignerFormProps {
    block: unknown;
}

export const designerForms: Partial<Record<BlockTypeName, Component>> = {};

/** The designer form for a block type, if it has one yet. */
export function designerFormFor(type: string | null): Component | null {
    if (type === null || !Object.prototype.hasOwnProperty.call(designerForms, type)) return null;
    return designerForms[type as BlockTypeName] ?? null;
}
