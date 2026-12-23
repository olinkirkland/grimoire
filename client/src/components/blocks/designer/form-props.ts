/**
 * The props of every block form. A form gets the stored block as its `block` prop (it may be unfinished, so it is
 * `unknown`) and emits `update` with the whole new block, which the designer writes into the draft.
 */
export interface DesignerFormProps {
    block: unknown;
}
