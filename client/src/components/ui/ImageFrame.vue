<template>
    <span class="image-frame" data-image-frame>
        <img
            v-if="shown"
            :src="shown"
            :alt="alt"
            loading="lazy"
            :data-image-anonymous="shown === anonymous || undefined"
            @error="onError"
        />
        <i v-else class="image-frame__placeholder fas fa-user" aria-hidden="true" data-image-placeholder></i>
    </span>
</template>

<script setup lang="ts">
import { anonymousUrl } from '@/utils/ui/images';
import { computed, ref, watch } from 'vue';

// A 3:4 image (or the theme's `--image-*` shape) that fills its box, cropped from the top: the image at `src`, or Anonymous when there is none or it
// fails to load (and a neutral person icon if even Anonymous fails). Presentational only; the parent sets its width.
const props = defineProps<{ src: string | null; alt: string }>();
const anonymous = anonymousUrl();
const broken = ref(false);
const anonymousBroken = ref(false);
watch(
    () => props.src,
    () => (broken.value = false)
);

const shown = computed(() => {
    if (props.src && !broken.value) return props.src;
    return anonymousBroken.value ? null : anonymous;
});

function onError() {
    if (shown.value === anonymous) anonymousBroken.value = true;
    else broken.value = true;
}
</script>

<style scoped lang="scss">
.image-frame {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: var(--image-ratio);
    overflow: hidden;
    background-color: var(--surface);
    border-radius: var(--image-radius);

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: top;
    }
}

.image-frame__placeholder {
    font-size: 2.4rem;
    color: color-mix(in srgb, var(--surface-dark) 60%, transparent);
}
</style>
