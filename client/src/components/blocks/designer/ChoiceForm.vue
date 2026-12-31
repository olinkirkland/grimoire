<template>
    <div class="flex flex-col gap-8" data-designer-form="choice">
        <ListEditor
            :label="t('Designer.Field.sources')"
            name="source"
            :items="stringsValue(fields.source)"
            :create="() => ''"
            :add-label="t('Designer.Field.add-source')"
            @update="onSources($event.map(textValue))"
        >
            <template #default="{ item, index, set: setSource }">
                <SourceField
                    :label="`${t('Designer.Field.sources')} ${index + 1}`"
                    :name="`source-${index}`"
                    hide-label
                    :binds="binds"
                    :value="item"
                    @update="setSource"
                />
            </template>
        </ListEditor>
        <NumberInput
            :label="t('Designer.Field.pick')"
            name="pick"
            :min="1"
            :hint="t('Designer.Field.pick-hint')"
            :value="fields.pick"
            @update="set('pick', $event)"
        />
        <CheckboxInput
            :label="t('Designer.Field.required')"
            name="required"
            :hint="t('Designer.Field.required-hint')"
            :value="fields.required"
            @update="set('required', $event)"
        />
        <FieldShell :label="t('Designer.Choice.design')" :label-id="designLabelId">
            <ButtonBar full-width role="group" :aria-labelledby="designLabelId" data-choice-design>
                <Button
                    v-for="option in CHOICE_DESIGNS"
                    :key="option"
                    type="button"
                    :pressed="design === option"
                    :aria-pressed="design === option"
                    :data-design="option"
                    @click="set('design', option)"
                >
                    <i :class="option === 'list' ? 'fas fa-list' : 'fas fa-th-large'"></i>
                    <span>{{ t(`Designer.Choice.designs.${option}`) }}</span>
                </Button>
            </ButtonBar>
        </FieldShell>
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            :hint="t('Designer.Field.bind-hint')"
            :value="fields.bind"
            @update="set('bind', $event)"
        />
        <RefInput
            :label="t('Designer.Field.payload-target')"
            name="payloadTarget"
            optional
            :options="binds"
            :hint="t('Designer.Field.payload-target-hint')"
            :value="fields.payloadTarget"
            @update="set('payloadTarget', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import { CHOICE_DESIGNS } from '@/blocks/choice';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import ListEditor from '@/components/ui/ListEditor.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import RefInput from '@/components/ui/RefInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { stringsValue, textValue } from '@/utils/block-fields';
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import SourceField from './SourceField.vue';
import { useBlockForm, useDraftRefs } from './use-block-form';

// The designer form of a `choice` block: pick up to `pick` options from one source or several offered together. A picked
// list item's payload goes to `payloadTarget`, another block's bind.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { binds } = useDraftRefs(props);
const designLabelId = useId();
const design = computed(() => CHOICE_DESIGNS.find((option) => option === fields.value.design) ?? 'tiles');

/** One source is stored as a string, several as a list; none removes the key (which then shows as a problem). */
function onSources(list: string[]) {
    set('source', list.length === 0 ? undefined : list.length === 1 ? list[0] : list);
}
</script>
