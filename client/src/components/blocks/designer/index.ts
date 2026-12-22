import type { BlockTypeName } from '@/blocks/registry';
import type { Component } from 'vue';
import ChoiceForm from './ChoiceForm.vue';
import FrameForm from './FrameForm.vue';
import ImagePickerForm from './ImagePickerForm.vue';
import PlusMinusForm from './PlusMinusForm.vue';
import StatsForm from './StatsForm.vue';
import TalentPickerForm from './TalentPickerForm.vue';
import TextFieldForm from './TextFieldForm.vue';
import TextForm from './TextForm.vue';
import TextListForm from './TextListForm.vue';
import TrackerForm from './TrackerForm.vue';

/**
 * The designer form of every block type: the properties-drawer form that edits the block's config in the
 * World Designer.
 *
 * A form gets the stored block as its `block` prop (it may be unfinished, so it is `unknown`) and emits
 * `update` with the whole new block, which the designer writes into the draft.
 */
export interface DesignerFormProps {
    block: unknown;
}

export const designerForms: Record<BlockTypeName, Component> = {
    text: TextForm,
    'text-field': TextFieldForm,
    'image-picker': ImagePickerForm,
    'text-list': TextListForm,
    choice: ChoiceForm,
    'plus-minus': PlusMinusForm,
    stats: StatsForm,
    'talent-picker': TalentPickerForm,
    tracker: TrackerForm,
    frame: FrameForm
};

/** The designer form for a block type, or null when the type isn't a known one. */
export function designerFormFor(type: string | null): Component | null {
    if (type === null || !Object.prototype.hasOwnProperty.call(designerForms, type)) return null;
    return designerForms[type as BlockTypeName];
}
