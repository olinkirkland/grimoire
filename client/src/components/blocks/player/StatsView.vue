<template>
    <div class="stats-view flex flex-col gap-4 w-full">
        <p class="w-full text-center" :class="{ 'stats-view__over': left < 0 }">
            {{ t('Create.Stats.points-left', { left, total: block.points }, left) }}
        </p>
        <ul class="grid grid-cols-2 gap-4 max-md:grid-cols-1">
            <li v-for="stat in block.stats" :key="stat.id">
                <Card class="stats-view__stat">
                    <div class="flex items-center justify-between gap-4 w-full">
                        <Button
                            square
                            :disabled="rating(stat.id) <= block.base"
                            :aria-label="t('Create.Stats.lower', { stat: stat.label })"
                            @click="change(stat.id, -1)"
                        >
                            <i class="fas fa-minus"></i>
                        </Button>
                        <div class="flex flex-col items-center grow">
                            <strong class="stats-view__value" aria-live="polite">{{ total(stat.id) }}</strong>
                            <span class="stats-view__name">{{ stat.label }}</span>
                            <small
                                v-for="(bonus, index) in bonuses?.get(stat.id)"
                                :key="index"
                                class="muted text-center"
                                data-stat-bonus
                            >
                                {{ t('Create.Stats.bonus', { amount: signed(bonus.amount), from: bonus.from }) }}
                            </small>
                            <RichText
                                v-if="stat.description"
                                :text="stat.description"
                                :variable="variable"
                                class="muted text-center"
                            />
                        </div>
                        <Button
                            square
                            :disabled="rating(stat.id) >= block.max || left <= 0"
                            :aria-label="t('Create.Stats.raise', { stat: stat.label })"
                            @click="change(stat.id, 1)"
                        >
                            <i class="fas fa-plus"></i>
                        </Button>
                    </div>
                </Card>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { StatsBlock } from '@/blocks/stats';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import RichText from '@/components/ui/RichText.vue';
import { bonusTotal, statBonuses } from '@/utils/character/effects';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields } from './use-field';
import { useVariables } from './use-variables';

// Shows each stat's total: the player's own rating plus what their path and talents add, with a note for each
// bonus. Points, limits and the saved answer use the player's own rating only.
const props = defineProps<{ block: StatsBlock }>();
const { t } = useI18n();
const { fields, world, write } = useCharacterFields();
const variable = useVariables();

const ratings = computed((): Record<string, number> => {
    const stored = fields.value[props.block.bind];
    // Not `record()`: a list counts too, so a stat with the id `0` reads its first item.
    const record = typeof stored === 'object' && stored !== null ? (stored as Record<string, unknown>) : {};
    return Object.fromEntries(
        props.block.stats.map((stat) => {
            const value = record[stat.id];
            return [stat.id, typeof value === 'number' ? value : props.block.base];
        })
    );
});

const left = computed(
    () => props.block.points - Object.values(ratings.value).reduce((sum, value) => sum + (value - props.block.base), 0)
);

function rating(id: string): number {
    return ratings.value[id] ?? props.block.base;
}

const bonuses = computed(() => (world.value ? statBonuses(world.value, fields.value, props.block.bind) : null));

function total(id: string): number {
    return rating(id) + bonusTotal(bonuses.value?.get(id));
}

function signed(amount: number): string {
    return amount < 0 ? `−${-amount}` : `+${amount}`;
}

function change(id: string, delta: number) {
    const next = Math.min(props.block.max, Math.max(props.block.base, rating(id) + delta));
    write(props.block.bind, { ...ratings.value, [id]: next });
}
</script>

<style scoped lang="scss">
.stats-view__value {
    font-size: 3.2rem;
    color: var(--primary-dark);
}

.stats-view__name {
    text-transform: uppercase;
    letter-spacing: 0.1rem;
}

.stats-view__over {
    color: var(--danger);
}
</style>
