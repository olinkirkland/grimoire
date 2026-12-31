<template>
    <Modal :open="open" :title="t('Images.Pick.title')" class="pick-image" data-pick-image @close="emit('close')">
        <div class="pick-image__list flex flex-col gap-3">
            <CollapsibleSection
                v-for="group in groups"
                :key="group.category.id"
                :heading="group.category.label"
                collapsed
                wide
                :data-image-category="group.category.id"
            >
                <ul class="pick-image__tiles flex flex-wrap gap-2" :aria-label="group.category.label">
                    <li v-for="image in group.images" :key="image.id">
                        <ImageTile
                            :src="imageUrl(image)"
                            :label="image.fileName"
                            :selected="picked === image.id"
                            :data-image="image.id"
                            @update="picked = image.id"
                        />
                    </li>
                </ul>
            </CollapsibleSection>
        </div>
        <template #actions>
            <Button data-action="cancel" @click="emit('close')">{{ t('Images.Pick.cancel') }}</Button>
            <Button primary :disabled="!picked" data-action="use" @click="use">{{ t('Images.Pick.use') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// The player's image chooser: the offered images under collapsible category rows, all collapsed at first. A click
// only highlights an image; Use emits it (the parent writes it and closes) and Cancel closes without a change. It
// opens with the current value highlighted when that is one of the offered images, so Use is disabled until
// something is highlighted.
import Button from '@/components/ui/Button.vue';
import CollapsibleSection from '@/components/ui/CollapsibleSection.vue';
import ImageTile from '@/components/ui/ImageTile.vue';
import Modal from '@/components/ui/Modal.vue';
import { groupImages, imageUrl } from '@/utils/ui/images';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ open: boolean; offered: readonly string[]; value: string }>();
const emit = defineEmits<{ close: []; pick: [id: string] }>();
const { t } = useI18n();

const groups = computed(() => groupImages(props.offered));

const current = () => (props.offered.includes(props.value) ? props.value : '');
const picked = ref(current());
watch(
    () => props.open,
    (open) => {
        if (open) picked.value = current();
    }
);

function use() {
    if (picked.value) emit('pick', picked.value);
}
</script>

<style scoped lang="scss">
:global(.modal.pick-image[role='dialog']) {
    max-width: 64rem;
}

.pick-image__list {
    max-height: 60vh;
    overflow-y: auto;
}

.pick-image__tiles {
    list-style: none;
}
</style>
