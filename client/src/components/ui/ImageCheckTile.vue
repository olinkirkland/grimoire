<template>
    <div
        class="image-check-tile p-2 flex items-center gap-3"
        :class="{ 'image-check-tile--on': value }"
        @click="emit('update', !value)"
    >
        <CheckboxInput
            class="image-check-tile__check flex-none"
            :label="label"
            :name="name"
            :value="value"
            @click.stop
            @update="emit('update', $event === true)"
        />
        <span class="image-check-tile__image flex-none" aria-hidden="true">
            <ImageFrame :src="src" alt="" />
        </span>
        <span class="image-check-tile__label" aria-hidden="true">{{ label }}</span>
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from './CheckboxInput.vue';
import ImageFrame from './ImageFrame.vue';

// A wide tile in a list, like a file manager's tiles view: a checkbox on the left, a small 3:4 thumbnail, then `label`
// (a file name). The checkbox is named by the label; a click anywhere on the tile toggles it.
defineProps<{ src: string | null; label: string; value: boolean; name?: string }>();
const emit = defineEmits<{ update: [value: boolean] }>();
</script>

<style scoped lang="scss">
.image-check-tile {
    min-width: 0;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    cursor: pointer;
    transition: border-color 0.15s ease-in-out;

    &:hover {
        border-color: var(--primary);
    }

    &--on {
        border-color: var(--primary);
    }
}

// The checkbox's own text is kept for screen readers only; the file name beside the thumbnail shows it.
.image-check-tile__check {
    :deep(.checkbox-input) {
        padding: 0;
    }

    :deep(.checkbox-input > span) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
}

.image-check-tile__image {
    display: block;
    width: 3.6rem;
}

.image-check-tile__label {
    min-width: 0;
    font-size: 1.3rem;
    overflow-wrap: anywhere;
}
</style>
