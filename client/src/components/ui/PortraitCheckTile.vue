<template>
    <div
        class="portrait-check-tile p-1.5 flex flex-col items-center gap-1.5"
        :class="{ 'portrait-check-tile--on': value }"
    >
        <span class="portrait-check-tile__image relative">
            <span aria-hidden="true" @click="emit('update', !value)">
                <PortraitImage :src="src" alt="" />
            </span>
            <CheckboxInput
                class="portrait-check-tile__check absolute top-1 left-1"
                :label="label"
                :name="name"
                :value="value"
                @update="emit('update', $event === true)"
            />
        </span>
        <span class="portrait-check-tile__label" aria-hidden="true" @click="emit('update', !value)">{{ label }}</span>
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from './CheckboxInput.vue';
import PortraitImage from './PortraitImage.vue';

// A small 3:4 portrait (6rem wide) with a checkbox in its top-left corner and its name under it, sized like a
// PortraitTile. The checkbox is named by the label; clicking the picture or the name toggles it too.
defineProps<{ src: string | null; label: string; value: boolean; name?: string }>();
const emit = defineEmits<{ update: [value: boolean] }>();
</script>

<style scoped lang="scss">
.portrait-check-tile {
    width: 7.2rem;
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);

    &--on {
        border-color: var(--primary);
    }
}

.portrait-check-tile__image {
    display: block;
    width: 6rem;
    cursor: pointer;
}

// The checkbox's own text is kept for screen readers only; the caption below shows the name.
.portrait-check-tile__check {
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

    :deep(input) {
        width: 1.8rem;
        height: 1.8rem;
        margin: 0;
        box-shadow: var(--shadow-sm);
    }
}

.portrait-check-tile__label {
    width: 100%;
    font-size: 1.1rem;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: normal;
    word-break: normal;
    hyphens: auto;
    cursor: pointer;
}
</style>
