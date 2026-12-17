<template>
    <div class="tracker-view flex flex-wrap items-center gap-3">
        <span class="tracker-view__label">{{ block.label }}</span>
        <span v-if="block.kind === 'pool'" class="tracker-view__pool">
            {{ t('Create.Tracker.pool', { count: value }) }}
        </span>
        <span v-else-if="block.kind === 'counter'" class="tracker-view__counter">{{ value }}</span>
        <span v-else class="flex items-center gap-1">
            <component
                :is="block.bind ? 'button' : 'span'"
                v-for="index in total"
                :key="index"
                class="tracker-view__box"
                :type="block.bind ? 'button' : undefined"
                :aria-label="block.bind ? t('Create.Tracker.mark', { index, label: block.label }) : undefined"
                @click="block.bind && onBox(index)"
            >
                <Bubble
                    shape="square"
                    :size="16"
                    :state="index <= value ? 'marked' : 'empty'"
                    :faded="index > block.count"
                />
            </component>
            <span v-if="block.growth" class="muted tracker-view__growth">
                {{ t('Create.Tracker.growth', { count: block.growth }, block.growth) }}
            </span>
        </span>
    </div>
</template>

<script setup lang="ts">
import type { TrackerBlock } from '@/blocks/tracker';
import Bubble from '@/components/ui/Bubble.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields } from './use-field';

// During creation a tracker mostly shows what the talent gives. With a bind, the player can mark it.
const props = defineProps<{ block: TrackerBlock }>();
const { t } = useI18n();
const { fields, write } = useCharacterFields();

const total = computed(() => props.block.count + (props.block.growth ?? 0));

const value = computed(() => {
    const stored = props.block.bind ? fields.value[props.block.bind] : undefined;
    if (typeof stored === 'number') return stored;
    return props.block.kind === 'boxes' ? 0 : props.block.count;
});

function onBox(index: number) {
    if (!props.block.bind) return;
    write(props.block.bind, value.value === index ? index - 1 : index);
}
</script>

<style scoped lang="scss">
.tracker-view__label {
    text-transform: uppercase;
    letter-spacing: 0.1rem;
    font-size: 1.2rem;
}

.tracker-view__box {
    display: inline-flex;
    background: none;
    border: none;
    padding: 0;

    &:is(button) {
        cursor: pointer;
    }
}

.tracker-view__growth {
    font-size: 1.2rem;
}
</style>
