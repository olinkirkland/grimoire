<template>
    <SheetSection class="experience-block" :title="t('Sheet.Experience.title')">
        <p class="experience-block__hint">{{ t('Sheet.Experience.each-session') }}</p>
        <div v-for="(row, r) in rows" :key="r" class="experience-block__row">
            <span
                v-for="box in row"
                :key="box.index"
                class="experience-block__box"
                :class="{ 'experience-block__box--talent': box.talent && box.index >= experience }"
            >
                <Bubble shape="square" :size="14" :color="color" :state="box.index < experience ? 'filled' : 'empty'" />
            </span>
        </div>
        <p class="experience-block__hint">{{ t('Sheet.Experience.new-talent') }}</p>
    </SheetSection>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import Bubble from './Bubble.vue';
import SheetSection from './SheetSection.vue';

const props = defineProps<{ experience: number; color: string }>();

// Rows of 1 to 6 XP boxes, each ending in a "+" box where the adventurer takes a new talent
const ROW_LENGTHS = [1, 2, 3, 4, 5, 6];

const rows = computed(() => {
    let index = 0;
    return ROW_LENGTHS.map((length) =>
        Array.from({ length: length + 1 }, (_, i) => ({ index: index++, talent: i === length }))
    );
});

const experience = computed(() => Math.max(0, props.experience));
</script>

<style scoped lang="scss">
.experience-block :deep(.sheet-section__body) {
    gap: 0.03in;
}

.experience-block__hint {
    font-weight: bold;
}

// The last box of each row, where the adventurer takes a new talent, carries a printed "+"
.experience-block__box {
    position: relative;
    display: inline-flex;
}

.experience-block__box--talent::after {
    content: '+';
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    font-size: 11px;
    line-height: 1;
    padding-bottom: 1px;
}

.experience-block__row {
    display: flex;
    border-bottom: 1px dashed #c4c4c4;
    padding-bottom: 0.02in;
}
</style>
