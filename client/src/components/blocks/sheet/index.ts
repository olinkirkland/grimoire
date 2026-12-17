import type { Component } from 'vue';
import ChoiceSheet from './ChoiceSheet.vue';
import CrucibleSheet from './CrucibleSheet.vue';
import PlusMinusSheet from './PlusMinusSheet.vue';
import StatsSheet from './StatsSheet.vue';
import TalentPickerSheet from './TalentPickerSheet.vue';
import TextFieldSheet from './TextFieldSheet.vue';
import TextListSheet from './TextListSheet.vue';
import TextSheet from './TextSheet.vue';
import TrackerSheet from './TrackerSheet.vue';

/** Sheet views keyed by block type. A test keeps this in step with the block registry. */
export const sheetViews: Record<string, Component> = {
    text: TextSheet,
    'text-field': TextFieldSheet,
    'text-list': TextListSheet,
    choice: ChoiceSheet,
    'plus-minus': PlusMinusSheet,
    crucible: CrucibleSheet,
    stats: StatsSheet,
    'talent-picker': TalentPickerSheet,
    tracker: TrackerSheet
};
