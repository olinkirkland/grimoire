<template>
    <CheckboxInput
        :label="t('Designer.Field.required')"
        name="required"
        :hint="t('Designer.Field.required-hint')"
        :value="value"
        @update="emit('update', $event)"
    />
</template>

<script setup lang="ts">
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import { useI18n } from 'vue-i18n';

// The "Required" checkbox of every block that takes the player's input: a required block reminds them while it's open.
defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [value: unknown] }>();
const { t } = useI18n();
</script>
