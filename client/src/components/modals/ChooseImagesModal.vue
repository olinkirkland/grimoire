<template>
    <Modal
        :open="open"
        :title="t('Images.Choose.title')"
        class="choose-images"
        data-choose-images
        @close="emit('close')"
    >
        <p class="choose-images__hint secondary">{{ t('Designer.Field.images-hint') }}</p>
        <div class="choose-images__tree flex flex-col gap-3">
            <CollapsibleSection
                v-for="group in groups"
                :key="group.category.id"
                :heading="group.category.label"
                :data-image-category="group.category.id"
            >
                <template #header>
                    <CheckboxInput
                        :label="t('Images.Choose.category', { name: group.category.label, ...counts(group) })"
                        :name="`category-${group.category.id}`"
                        :value="state(group) === 'all'"
                        :indeterminate="state(group) === 'some'"
                        :data-category-state="state(group)"
                        @update="setCategory(group, $event === true)"
                    />
                </template>
                <ul class="choose-images__tiles grid grid-cols-2 gap-2 max-md:grid-cols-1">
                    <li v-for="image in group.images" :key="image.id" class="flex">
                        <ImageTile
                            class="grow"
                            :src="imageUrl(image)"
                            :label="image.fileName"
                            :name="`image-${image.id}`"
                            :selected="ticked.includes(image.id)"
                            checkable
                            :data-image="image.id"
                            @update="setImage(image.id, $event)"
                        />
                    </li>
                </ul>
            </CollapsibleSection>
        </div>
        <template #actions>
            <Button primary data-action="done" @click="emit('close')">{{ t('Images.Choose.done') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// The Designer's image chooser, laid out like a folder tree: each category is a collapsible row with a tri-state
// checkbox (all, none, some) that ticks or unticks the whole category, and inside it a two-column list of wide tiles
// (checkbox, thumbnail, file name). Every change is emitted at once (the ticked built-in ids, in catalog order); Done
// closes it.
import Button from '@/components/ui/Button.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import CollapsibleSection from '@/components/ui/CollapsibleSection.vue';
import ImageTile from '@/components/ui/ImageTile.vue';
import Modal from '@/components/ui/Modal.vue';
import {
    groupImages,
    IMAGE_IDS,
    imageUrl,
    setGroup,
    triState,
    type ImageGroup,
    type TriState
} from '@/utils/ui/images';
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

const groups = groupImages(IMAGE_IDS);
const idsOf = (group: ImageGroup) => group.images.map((image) => image.id);

function state(group: ImageGroup): TriState {
    return triState(idsOf(group), ticked.value);
}

function counts(group: ImageGroup) {
    const ids = idsOf(group);
    return { count: ids.filter((id) => ticked.value.includes(id)).length, total: ids.length };
}

function setCategory(group: ImageGroup, on: boolean) {
    apply(setGroup(idsOf(group), ticked.value, on));
}

function setImage(id: string, on: boolean) {
    apply(setGroup([id], ticked.value, on));
}
</script>

<style scoped lang="scss">
:global(.modal.choose-images[role='dialog']) {
    max-width: 64rem;
}

.choose-images__hint {
    font-style: italic;
    color: var(--surface-dark);
}

.choose-images__tree {
    max-height: 60vh;
    overflow-y: auto;
}

.choose-images__tiles {
    list-style: none;
}
</style>
