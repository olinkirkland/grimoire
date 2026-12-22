<template>
    <div class="flex flex-col gap-5" data-designer-form="image-picker">
        <FieldShell :label="t('Designer.Field.portraits')" :hint="t('Designer.Field.portraits-hint')">
            <div class="flex flex-col">
                <CheckboxInput
                    v-for="portrait in PORTRAITS"
                    :key="portrait.id"
                    :label="portrait.label"
                    :name="`portrait-${portrait.id}`"
                    :value="offered.includes(portrait.id)"
                    @update="setPortrait(portrait.id, $event === true)"
                />
            </div>
        </FieldShell>
        <CheckboxInput
            :label="t('Designer.Field.allow-url')"
            name="allowUrl"
            :value="fields.allowUrl"
            @update="set('allowUrl', $event)"
        />
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            :hint="t('Designer.Field.bind-hint')"
            :value="fields.bind"
            @update="set('bind', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { offeredPortraits } from '@/blocks/image-picker';
import { stringsValue } from '@/utils/block-fields';
import { PORTRAIT_IDS, PORTRAITS } from '@/utils/portraits';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of an `image-picker` block: which built-in portraits to offer (all when none are named, so
// all start ticked), whether a custom image URL is allowed, and the bind. Ticking every portrait, or none, removes
// the `portraits` key. Ids that name no portrait are kept (the Problems panel flags them).
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const named = computed(() => stringsValue(fields.value.portraits));
const offered = computed(() => offeredPortraits({ portraits: named.value }));

function setPortrait(id: string, ticked: boolean) {
    const unknown = named.value.filter((name) => !PORTRAIT_IDS.includes(name));
    const known = PORTRAIT_IDS.filter((portrait) => (portrait === id ? ticked : offered.value.includes(portrait)));
    const allKnown = known.length === PORTRAIT_IDS.length || known.length === 0;
    const next = allKnown ? unknown : [...known, ...unknown];
    set('portraits', next.length ? next : undefined);
}
</script>
