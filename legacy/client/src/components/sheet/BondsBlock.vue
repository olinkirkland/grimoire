<template>
    <SheetSection
        class="bonds-block"
        :title="t('Sheet.Bonds.title')"
        :rule="`${t('Sheet.Bonds.rule-change')} | ${t('Sheet.Bonds.rule-quarrel')}`"
    >
        <div class="bonds-block__table">
            <span class="bonds-block__label">{{ t('Sheet.Bonds.pc') }}</span>
            <span class="bonds-block__label">{{ t('Sheet.Bonds.bond') }}</span>
            <template v-for="(bond, i) in rows" :key="i">
                <span class="bonds-block__cell bonds-block__name">{{ bond.name }}</span>
                <span class="bonds-block__cell">
                    <em v-if="bond.kind">{{ bond.kind }}</em>
                    <template v-if="bond.kind && bond.description"> — </template>
                    {{ bond.description }}
                </span>
            </template>
        </div>
    </SheetSection>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import i18n, { t } from '@/i18n/locale';
import { capitalizeFirstLetter, joinStrings } from '@/utils/string-util';
import { computed } from 'vue';
import SheetSection from './SheetSection.vue';

const props = defineProps<{ adventurer: Adventurer }>();

// The printed sheet has room for four PCs; more bonds add rows
const MIN_ROWS = 4;

/** Intensity and nature are ids from the bonds step or free text the player typed. */
function label(group: 'Intensity' | 'Nature', value: string): string {
    const key = `Step.Bonds.${group}.${value}`;
    return value && i18n.global.te(key) ? t(key) : capitalizeFirstLetter(value);
}

const rows = computed(() => {
    const bonds = props.adventurer.bonds.map((bond) => ({
        name: bond.name,
        kind: joinStrings([label('Intensity', bond.intensity), label('Nature', bond.nature).toLowerCase()], ' '),
        description: bond.description
    }));
    while (bonds.length < MIN_ROWS) bonds.push({ name: '', kind: '', description: '' });
    return bonds;
});
</script>

<style scoped lang="scss">
.bonds-block__table {
    flex: 1;
    display: grid;
    grid-template-columns: 0.32fr 1fr;
    grid-auto-rows: auto;
    grid-template-rows: auto;
    align-content: start;
    gap: 0 0.1in;
    background: white;
    border-radius: 0.04in;
    padding: 0.05in 0.06in;
}

.bonds-block__label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}

.bonds-block__cell {
    color: var(--sheet-ink);
    border-bottom: 1px solid #c8c8c8;
    padding: 0.04in 0;
    min-height: 0.28in;
    overflow-wrap: anywhere;
}

.bonds-block__name {
    font-size: 1.15em;
}
</style>
