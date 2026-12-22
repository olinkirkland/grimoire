<template>
    <div class="flex flex-col gap-5" data-designer-form="image-picker">
        <FieldShell :label="t('Designer.Field.portraits')">
            <div class="flex items-center justify-between gap-3">
                <span class="image-picker-form__count" data-portraits-count>
                    {{ t('Designer.Field.portraits-count', { count: offered.length, total: PORTRAIT_IDS.length }) }}
                </span>
                <Button data-action="choose-portraits" @click="choosing = true">
                    <i class="fas fa-images"></i>
                    <span>{{ t('Designer.Field.choose-portraits') }}</span>
                </Button>
            </div>
        </FieldShell>
        <ChoosePortraitsModal :open="choosing" :offered="offered" @update="setOffered" @close="choosing = false" />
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
import ChoosePortraitsModal from '@/components/modals/ChoosePortraitsModal.vue';
import Button from '@/components/ui/Button.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { offeredPortraits } from '@/blocks/image-picker';
import { stringsValue } from '@/utils/block-fields';
import { PORTRAIT_IDS } from '@/utils/portraits';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of an `image-picker` block: how many built-in portraits are offered (all when none are named),
// with a button opening the folder-tree chooser; whether a custom image URL is allowed; and the bind. Ticking every
// portrait, or none, removes the `portraits` key. Ids that name no portrait are kept (the Problems panel flags them).
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const named = computed(() => stringsValue(fields.value.portraits));
const offered = computed(() => offeredPortraits({ portraits: named.value }));

const choosing = ref(false);

/** Offers the built-in portraits `ids` (in catalog order), keeping unknown ids. */
function setOffered(ids: readonly string[]) {
    const unknown = named.value.filter((name) => !PORTRAIT_IDS.includes(name));
    const known = PORTRAIT_IDS.filter((portrait) => ids.includes(portrait));
    const allKnown = known.length === PORTRAIT_IDS.length || known.length === 0;
    const next = allKnown ? unknown : [...known, ...unknown];
    set('portraits', next.length ? next : undefined);
}
</script>

<style scoped lang="scss">
.image-picker-form__count {
    font-size: 1.4rem;
}
</style>
