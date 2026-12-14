<template>
    <SheetSection class="details-block" :title="t('Sheet.Details.title')" :rule="t('Sheet.Details.rule')">
        <div class="details-block__table">
            <span class="details-block__label">{{ t('Sheet.Details.backgrounds') }}</span>
            <span class="details-block__label">{{ t('Sheet.Details.wises') }}</span>
            <template v-for="(row, i) in backgrounds" :key="i">
                <span class="details-block__cell">{{ row.name }}</span>
                <span class="details-block__cell">{{ joinStrings(row.wises, ', ') }}</span>
            </template>
        </div>
        <div class="details-block__choices">
            <PersonalityChoices
                :heading="t('Sheet.Details.traits')"
                :chosen-hint="t('Sheet.Details.traits-are')"
                :rejected-hint="t('Sheet.Details.traits-not')"
                :options="traitOptions"
                :chosen="adventurer.traits"
                :rejected="adventurer.notTraits"
                :color="color"
                :seed="100"
            />
            <PersonalityChoices
                :heading="t('Sheet.Details.desires')"
                :chosen-hint="t('Sheet.Details.desires-want')"
                :rejected-hint="t('Sheet.Details.desires-not')"
                :options="desireOptions"
                :chosen="adventurer.desires"
                :rejected="adventurer.notDesires"
                :color="color"
                :seed="200"
            />
        </div>
    </SheetSection>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import desires from '@/assets/data/desires.json';
import traits from '@/assets/data/traits.json';
import { t } from '@/i18n/locale';
import { joinStrings } from '@/utils/string-util';
import { computed } from 'vue';
import PersonalityChoices from './PersonalityChoices.vue';
import SheetSection from './SheetSection.vue';

const props = defineProps<{ adventurer: Adventurer; color: string }>();

const backgrounds = computed(() => [props.adventurer.background, props.adventurer.heritage]);

const traitOptions = computed(() => traits.map((id) => ({ id, label: t(`Step.Personality.Traits.${id}`) })));
const desireOptions = computed(() => desires.map((id) => ({ id, label: t(`Step.Personality.Desires.${id}`) })));
</script>

<style scoped lang="scss">
.details-block__table {
    display: grid;
    grid-template-columns: 0.32fr 1fr;
    gap: 0.02in 0.1in;
    background: white;
    border-radius: 0.04in;
    padding: 0.05in 0.06in;
}

.details-block__label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}

.details-block__cell {
    color: var(--sheet-ink);
    border-top: 1px solid #c8c8c8;
    padding: 0.04in 0;
    min-height: 0.22in;
    overflow-wrap: anywhere;
}

.details-block__choices {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: space-between;
    gap: 0.06in;
}
</style>
