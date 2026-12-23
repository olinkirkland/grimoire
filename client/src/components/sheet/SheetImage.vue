<template>
    <div class="h-full" data-image>
        <img
            v-if="src && broken !== src"
            class="sheet-image w-full h-full"
            :src="src"
            :alt="content.bind ? t('Sheet.character-image') : ''"
            @error="broken = src"
        />
    </div>
</template>

<script setup lang="ts">
import type { SheetContentOf } from '@/schema/sheet';
import { imageSrc } from '@/utils/ui/images';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { SheetContext } from './sheet-context';

// The character's image or a fixed one, whole and in gray. An empty area (to draw in) when there is none or it
// doesn't load.
const props = defineProps<{ content: SheetContentOf<'image'>; context: SheetContext }>();
const { t } = useI18n();

const src = computed(() => {
    const { bind, image } = props.content;
    return imageSrc(bind === undefined ? image : props.context.fields[bind]);
});
/** The source that failed to load, so another one is tried again. */
const broken = ref<string | null>(null);
</script>

<style scoped lang="scss">
.sheet-image {
    display: block;
    object-fit: contain;
    filter: grayscale(1);
}
</style>
