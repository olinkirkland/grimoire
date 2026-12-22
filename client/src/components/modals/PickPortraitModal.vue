<template>
    <Modal
        :open="open"
        :title="t('Portraits.Pick.title')"
        class="pick-portrait"
        data-pick-portrait
        @close="emit('close')"
    >
        <div class="pick-portrait__list flex flex-col gap-3">
            <CollapsibleSection
                v-for="group in groups"
                :key="group.category.id"
                :heading="group.category.label"
                :data-portrait-category="group.category.id"
            >
                <ul class="pick-portrait__tiles flex flex-wrap gap-2" :aria-label="group.category.label">
                    <li v-for="portrait in group.portraits" :key="portrait.id">
                        <PortraitTile
                            :src="portraitUrl(portrait)"
                            :label="portrait.label"
                            :selected="value === portrait.id"
                            :data-portrait="portrait.id"
                            @click="emit('pick', portrait.id)"
                        />
                    </li>
                </ul>
            </CollapsibleSection>
        </div>
    </Modal>
</template>

<script setup lang="ts">
// The player's portrait chooser: the offered portraits under collapsible category headings. A click picks one (the
// parent writes it and closes); the current one is outlined and pressed.
import CollapsibleSection from '@/components/ui/CollapsibleSection.vue';
import Modal from '@/components/ui/Modal.vue';
import PortraitTile from '@/components/ui/PortraitTile.vue';
import { groupPortraits, portraitUrl } from '@/utils/portraits';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ open: boolean; offered: readonly string[]; value: string }>();
const emit = defineEmits<{ close: []; pick: [id: string] }>();
const { t } = useI18n();

const groups = computed(() => groupPortraits(props.offered));
</script>

<style scoped lang="scss">
:global(.modal.pick-portrait[role='dialog']) {
    max-width: 64rem;
}

.pick-portrait__list {
    max-height: 60vh;
    overflow-y: auto;
}

.pick-portrait__tiles {
    list-style: none;
}
</style>
