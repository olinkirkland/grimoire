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
        <ConfirmModal
            :open="removing"
            :title="removeTitle"
            :message="removeBody"
            :cancel-label="t('Designer.cancel')"
            :confirm-label="removeLabel"
            cancel-action="cancel"
            :confirm-action="`confirm-remove-${name}`"
            v-bind="{ [`data-remove-${name}`]: '' }"
            @cancel="removing = false"
            @confirm="confirmRemove"
        />
    </div>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import ConfirmModal from '@/components/ui/ConfirmModal.vue';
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
