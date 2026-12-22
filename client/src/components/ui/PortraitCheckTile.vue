<template>
    <div
        class="portrait-check-tile p-1.5 flex flex-col items-center gap-1"
        :class="{ 'portrait-check-tile--on': value }"
    >
        <span class="portrait-check-tile__image" aria-hidden="true" @click="emit('update', !value)">
            <PortraitImage :src="src" alt="" />
        </span>
        <CheckboxInput :label="label" :name="name" :value="value" @update="emit('update', $event === true)" />
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from './CheckboxInput.vue';
import PortraitImage from './PortraitImage.vue';

// A small 3:4 portrait with a checkbox under it, named by its label. Clicking the picture toggles it too.
defineProps<{ src: string | null; label: string; value: boolean; name?: string }>();
const emit = defineEmits<{ update: [value: boolean] }>();
</script>

<style scoped lang="scss">
.portrait-check-tile {
    width: 9.6rem;
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);

    &--on {
        border-color: var(--primary);
    }

    :deep(.checkbox-input) {
        font-size: 1.1rem;
        line-height: 1.2;
        gap: 0.5rem;
    }
}

.portrait-check-tile__image {
    display: block;
    width: 6rem;
    cursor: pointer;
}
</style>
