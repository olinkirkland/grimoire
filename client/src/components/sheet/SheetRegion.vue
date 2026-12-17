<template>
    <section class="sheet-region" :class="`sheet-region--${region}`" :data-region="region">
        <h3 class="sheet-region__title">{{ t(`Sheet.Regions.${region}`) }}</h3>
        <div class="sheet-region__body">
            <SheetItem v-for="(item, index) in items" :key="index" :item="item" :world="world" :fields="fields" />
        </div>
    </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { FieldValue } from '@/schema/character';
import type { SheetItem as SheetItemData, SheetRegion, World } from '@/schema/world';
import SheetItem from './SheetItem.vue';

const { t } = useI18n();
defineProps<{
    region: SheetRegion;
    items: readonly SheetItemData[];
    world: World;
    fields: Readonly<Record<string, FieldValue>>;
}>();
</script>

<style scoped lang="scss">
.sheet-region {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border: 1.5px solid #111;
    border-radius: 6px;
    overflow: hidden;
}

.sheet-region__title {
    margin: 0;
    padding: 2px 8px;
    background: #111;
    color: #fff;
    font-size: 10px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
}

.sheet-region__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
}
</style>
