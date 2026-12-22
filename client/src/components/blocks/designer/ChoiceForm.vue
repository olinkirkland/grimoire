<template>
    <div class="flex flex-col gap-5" data-designer-form="choice">
        <StringListInput
            :label="t('Designer.Field.sources')"
            name="source"
            :options="sources"
            :add-label="t('Designer.Field.add-source')"
            :value="fields.source"
            @update="onSources"
        />
        <NumberInput
            :label="t('Designer.Field.pick')"
            name="pick"
            optional
            :min="1"
            :hint="t('Designer.Field.pick-hint')"
            :value="fields.pick"
            @update="set('pick', $event)"
        />
        <CheckboxInput
            :label="t('Designer.Field.allow-custom')"
            name="allowCustom"
            :value="fields.allowCustom"
            @update="set('allowCustom', $event)"
        />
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
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import RefInput from '@/components/ui/RefInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm, useDraftRefs } from './use-block-form';

// The designer form of a `choice` block: pick `pick` options from one source or several offered together. A picked
// list item's payload goes to `payloadTarget`, another block's bind.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { binds, sources } = useDraftRefs(props);

/** One source is stored as a string, several as a list; none removes the key (which then shows as a problem). */
function onSources(list: string[]) {
    set('source', list.length === 0 ? undefined : list.length === 1 ? list[0] : list);
}
</script>
