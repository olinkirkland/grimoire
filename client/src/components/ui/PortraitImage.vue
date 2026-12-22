<template>
    <span class="portrait-image" data-portrait-image>
        <img v-if="src && !broken" :src="src" :alt="alt" loading="lazy" @error="broken = true" />
        <i v-else class="portrait-image__placeholder fas fa-user" aria-hidden="true" data-portrait-placeholder></i>
    </span>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

// A square portrait that fills its box: the image at `src`, or a neutral person icon when there is none or it
// fails to load. Presentational only; the parent sizes it.
const props = defineProps<{ src: string | null; alt: string }>();
const broken = ref(false);
watch(
    () => props.src,
    () => (broken.value = false)
);
</script>

<style scoped lang="scss">
.portrait-image {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 1;
    overflow: hidden;
    background-color: var(--surface);
    border-radius: var(--radius);

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
}

.portrait-image__placeholder {
    font-size: 2.4rem;
    color: var(--surface-dark);
    opacity: 0.6;
}
</style>
