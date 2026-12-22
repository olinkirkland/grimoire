<template>
    <Modal
        :open="open"
        :title="t('Portraits.Choose.title')"
        class="choose-portraits"
        data-choose-portraits
        @close="emit('close')"
    >
        <p class="choose-portraits__hint">{{ t('Designer.Field.portraits-hint') }}</p>
        <div class="choose-portraits__tree flex flex-col gap-3">
            <CollapsibleSection
                v-for="group in groups"
                :key="group.category.id"
                :heading="group.category.label"
                :data-portrait-category="group.category.id"
            >
                <template #header>
                    <CheckboxInput
                        :label="t('Portraits.Choose.category', { name: group.category.label, ...counts(group) })"
                        :name="`category-${group.category.id}`"
                        :value="state(group) === 'all'"
                        :indeterminate="state(group) === 'some'"
                        :data-category-state="state(group)"
                        @update="setCategory(group, $event === true)"
                    />
                </template>
                <ul class="choose-portraits__tiles flex flex-wrap gap-2">
                    <li v-for="portrait in group.portraits" :key="portrait.id">
                        <PortraitCheckTile
                            :src="portraitUrl(portrait)"
                            :label="portrait.label"
                            :name="`portrait-${portrait.id}`"
                            :value="ticked.includes(portrait.id)"
                            :data-portrait="portrait.id"
                            @update="setPortrait(portrait.id, $event)"
                        />
                    </li>
                </ul>
            </CollapsibleSection>
        </div>
        <template #actions>
            <Button primary data-action="done" @click="emit('close')">{{ t('Portraits.Choose.done') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// The Designer's portrait chooser, laid out like a folder tree: each category is a collapsible row with a tri-state
// checkbox (all, none, some) that ticks or unticks the whole category, and inside it small tiles with their own
// checkboxes. Every change is emitted at once (the ticked built-in ids, in catalog order); Done closes it.
import Button from '@/components/ui/Button.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import CollapsibleSection from '@/components/ui/CollapsibleSection.vue';
import Modal from '@/components/ui/Modal.vue';
import PortraitCheckTile from '@/components/ui/PortraitCheckTile.vue';
import {
    groupPortraits,
    PORTRAIT_IDS,
    portraitUrl,
    setGroup,
    triState,
    type PortraitGroup,
    type TriState
} from '@/utils/portraits';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ open: boolean; offered: readonly string[] }>();
const emit = defineEmits<{ close: []; update: [ids: string[]] }>();
const { t } = useI18n();

// What is ticked here. It starts from `offered` each time the modal opens, and stays as the designer leaves it even
// when that is nothing (which the block stores as "all offered").
const ticked = ref<string[]>([...props.offered]);
watch(
    () => props.open,
    (open) => {
        if (open) ticked.value = [...props.offered];
    }
);

function apply(ids: string[]) {
    ticked.value = ids;
    emit('update', ids);
}

const groups = groupPortraits(PORTRAIT_IDS);
const idsOf = (group: PortraitGroup) => group.portraits.map((portrait) => portrait.id);

function state(group: PortraitGroup): TriState {
    return triState(idsOf(group), ticked.value);
}

function counts(group: PortraitGroup) {
    const ids = idsOf(group);
    return { count: ids.filter((id) => ticked.value.includes(id)).length, total: ids.length };
}

function setCategory(group: PortraitGroup, on: boolean) {
    apply(setGroup(idsOf(group), ticked.value, on));
}

function setPortrait(id: string, on: boolean) {
    apply(setGroup([id], ticked.value, on));
}
</script>

<style scoped lang="scss">
:global(.modal.choose-portraits[role='dialog']) {
    max-width: 64rem;
}

.choose-portraits__hint {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--surface-dark);
}

.choose-portraits__tree {
    max-height: 60vh;
    overflow-y: auto;
}

.choose-portraits__tiles {
    list-style: none;
}
</style>
