<template>
    <div class="flex items-center">
        <Button
            v-if="movable"
            icon
            :disabled="first"
            v-tooltip="upLabel"
            :aria-label="upLabel"
            :data-action="`move-${name}-up`"
            @click="emit('move', -1)"
        >
            <i class="fas fa-arrow-up"></i>
        </Button>
        <Button
            v-if="movable"
            icon
            :disabled="last"
            v-tooltip="downLabel"
            :aria-label="downLabel"
            :data-action="`move-${name}-down`"
            @click="emit('move', 1)"
        >
            <i class="fas fa-arrow-down"></i>
        </Button>
        <Button v-if="labeled" danger :full-width="!movable" :data-action="`remove-${name}`" @click="removing = true">
            {{ removeLabel }}
        </Button>
        <Button
            v-else
            icon
            v-tooltip="removeLabel"
            :aria-label="removeLabel"
            :data-action="`remove-${name}`"
            @click="removing = true"
        >
            <i class="fas fa-trash"></i>
        </Button>
        <Modal :open="removing" :title="removeTitle" v-bind="{ [`data-remove-${name}`]: '' }" @close="removing = false">
            <p>{{ removeBody }}</p>
            <template #actions>
                <Button data-action="cancel" @click="removing = false">{{ t('Designer.cancel') }}</Button>
                <Button danger :data-action="`confirm-remove-${name}`" @click="confirmRemove">
                    {{ removeLabel }}
                </Button>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

// Move up, move down and remove (after a confirm) for the item in the drawer header: a block, a path or a talent.
// `name` names the item in the buttons' data attributes (`move-block-up`, `confirm-remove-path`…). With
// `movable` false (blocks, which move by dragging) only remove shows; `labeled` makes that a red text button.
withDefaults(
    defineProps<{
        name: string;
        movable?: boolean;
        labeled?: boolean;
        first?: boolean;
        last?: boolean;
        upLabel?: string;
        downLabel?: string;
        removeLabel: string;
        removeTitle: string;
        removeBody: string;
    }>(),
    { movable: true, labeled: false, first: false, last: false, upLabel: '', downLabel: '' }
);
const emit = defineEmits<{ move: [delta: number]; remove: [] }>();
const { t } = useI18n();
const removing = ref(false);

function confirmRemove() {
    removing.value = false;
    emit('remove');
}
</script>
