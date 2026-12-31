<template>
    <div
        v-if="checkable"
        class="image-tile image-tile--checkable panel hover-edge p-2 flex items-center gap-3"
        :class="{ 'image-tile--selected': selected }"
        @click="emit('update', !selected)"
    >
        <CheckboxInput
            class="image-tile__check flex-none"
            :label="label"
            :name="name"
            :value="selected"
            @click.stop
            @update="emit('update', $event === true)"
        />
        <span class="image-tile__image flex-none" aria-hidden="true">
            <ImageFrame :src="src" alt="" />
        </span>
        <span class="image-tile__label secondary" aria-hidden="true">{{ label }}</span>
    </div>
    <button
        v-else
        type="button"
        class="image-tile panel hover-edge block p-1.5"
        :class="{ 'image-tile--selected': selected }"
        :aria-pressed="selected ? 'true' : 'false'"
        :aria-label="label"
        @click="emit('update', !selected)"
    >
        <span class="image-tile__image">
            <ImageFrame :src="src" alt="" />
        </span>
    </button>
</template>

<script setup lang="ts">
import CheckboxInput from './CheckboxInput.vue';
import ImageFrame from './ImageFrame.vue';

// One image to pick. By default a button with just the thumbnail (6x8rem, or the theme's `--image-*` size and shape);
// `label` names it for screen readers only. `checkable` makes it a wide tile in a list, like a file manager's tiles
// view: a checkbox named by the label, a small thumbnail, then `label` (a file name). `selected` outlines it in the
// theme's primary color. A click anywhere emits `update` with the opposite of `selected`.
defineProps<{ src: string | null; label: string; selected?: boolean; checkable?: boolean; name?: string }>();
const emit = defineEmits<{ update: [selected: boolean] }>();
</script>

<style scoped lang="scss">
.image-tile {
    min-width: 0;
    border-radius: var(--image-radius);
    cursor: pointer;
    transition: border-color 0.15s ease-in-out;

    &--selected {
        border-color: var(--primary);
        box-shadow: 0 0 0 2px var(--primary);
    }
}

.image-tile__image {
    display: block;
    width: var(--image-size);
}

.image-tile__label {
    min-width: 0;
    overflow-wrap: anywhere;
}

.image-tile--checkable {
    border-radius: var(--radius);

    &.image-tile--selected {
        box-shadow: none;
    }

    .image-tile__image {
        width: 3.6rem;
    }
}

// The checkbox's own text is kept for screen readers only; the file name beside the thumbnail shows it.
.image-tile__check {
    :deep(.checkbox-input > span) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
}
</style>
