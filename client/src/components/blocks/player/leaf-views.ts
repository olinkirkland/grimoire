import type { LeafBlock } from '@/blocks/registry';
import type { Component } from 'vue';
import ChoiceView from './ChoiceView.vue';
import CrucibleView from './CrucibleView.vue';
import PlusMinusView from './PlusMinusView.vue';
import StatsView from './StatsView.vue';
import TalentPickerView from './TalentPickerView.vue';
import TextFieldView from './TextFieldView.vue';
import TextListView from './TextListView.vue';
import TextView from './TextView.vue';
import TrackerView from './TrackerView.vue';

/** The player view of every block type a frame can hold (all but `frame`), apart so `FrameView` can use it. */
export const leafViews: Record<LeafBlock['type'], Component> = {
    text: TextView,
    'text-field': TextFieldView,
    'text-list': TextListView,
    choice: ChoiceView,
    'plus-minus': PlusMinusView,
    crucible: CrucibleView,
    stats: StatsView,
    'talent-picker': TalentPickerView,
    tracker: TrackerView
};
