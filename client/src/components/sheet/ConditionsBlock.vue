<template>
    <div class="conditions-block">
        <SheetSection class="conditions-block__notes" :title="t('Sheet.Conditions.title')">
            <div class="conditions-block__box">
                <div class="conditions-block__space"></div>
                <p class="conditions-block__vex">
                    <strong>{{ t('Sheet.Conditions.vex-label') }}</strong
                    >: {{ t('Sheet.Conditions.vex') }}
                </p>
            </div>
        </SheetSection>
        <div class="conditions-block__pools">
            <div class="conditions-block__pool">
                <span>{{ t('Sheet.Conditions.story') }}</span>
                <RoughMark
                    v-for="i in POOL_SIZE"
                    :key="i"
                    shape="circle"
                    :size="15"
                    :seed="20 + i"
                    :color="color"
                    :filled="i <= adventurer.storyPoints"
                />
            </div>
            <div class="conditions-block__pool">
                <span>{{ t('Sheet.Conditions.spark') }}</span>
                <RoughMark
                    v-for="i in POOL_SIZE"
                    :key="i"
                    shape="square"
                    :size="15"
                    :seed="30 + i"
                    :color="color"
                    :filled="i <= adventurer.sparkPoints"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import RoughMark from './RoughMark.vue';
import SheetSection from './SheetSection.vue';

defineProps<{ adventurer: Adventurer; color: string }>();

// Story and spark each hold at most 2
const POOL_SIZE = 2;
</script>

<style scoped lang="scss">
.conditions-block {
    display: flex;
    flex-direction: column;
    gap: 0.08in;
}

.conditions-block__notes {
    flex: 1;
    border: 2px solid var(--sheet-black);
    background: white;

    :deep(.sheet-section__body) {
        padding: 0.04in 0.06in;
    }
}

.conditions-block__box {
    flex: 1;
    display: flex;
    flex-direction: column;
}

.conditions-block__space {
    flex: 1;
    min-height: 0.6in;
}

.conditions-block__vex {
    border-top: 1px solid #bbbbbb;
    padding-top: 0.03in;
    font-size: 0.8em;
    text-align: center;
    text-transform: uppercase;
}

.conditions-block__pools {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0.06in;
}

.conditions-block__pool {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.03in;
    background: var(--sheet-panel);
    border-radius: 0.04in;
    padding: 0.03in 0.04in;

    span {
        font-family: var(--sheet-bar);
        font-weight: 700;
        font-size: 1.1em;
        text-transform: uppercase;
        margin-right: 0.01in;
    }
}
</style>
