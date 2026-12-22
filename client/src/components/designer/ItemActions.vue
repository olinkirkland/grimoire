<template>
    <div class="flex items-center">
        <Button v-if="labeled" danger full-width :data-action="`remove-${name}`" @click="removing = true">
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

// Remove (after a confirm) for the item in the drawer header: a block, a path or a talent.
// `name` names the item in the buttons' data attributes (`confirm-remove-path`…). With
// `labeled` makes the button a red text button.
withDefaults(
    defineProps<{
        name: string;
        labeled?: boolean;
        removeLabel: string;
        removeTitle: string;
        removeBody: string;
    }>(),
    { labeled: false }
);
const emit = defineEmits<{ remove: [] }>();
const { t } = useI18n();
const removing = ref(false);

function confirmRemove() {
    removing.value = false;
    emit('remove');
}
</script>
