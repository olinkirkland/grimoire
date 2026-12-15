<template>
    <section class="stats-block">
        <div class="stats-block__stats">
            <div v-for="(stat, i) in STATS" :key="stat" class="stats-block__stat">
                <h3>{{ t(`Step.Stats.${capitalizeFirstLetter(stat)}.name`) }}</h3>
                <div class="stats-block__box">{{ adventurer.stats[stat] }}</div>
                <RoughMark class="stats-block__mark" shape="diamond" :size="13" :seed="i + 1" />
            </div>
        </div>
        <div class="stats-block__harms">
            <div v-for="(harm, i) in HARMS" :key="harm" class="stats-block__harm">
                <span class="stats-block__bracket"></span>
                <RoughMark shape="diamond" :size="13" :seed="i + 11" />
                <span class="stats-block__harm-label">{{ t(`Sheet.Stats.${harm}`) }}</span>
            </div>
        </div>
        <div class="stats-block__dropped">{{ t('Sheet.Stats.dropped') }}</div>
        <p class="stats-block__rules">
            <strong>{{ t('Sheet.Stats.mark-label') }}</strong
            >: {{ t('Sheet.Stats.mark') }} &nbsp;|&nbsp; <strong>{{ t('Sheet.Stats.harm-label') }}</strong
            >: {{ t('Sheet.Stats.harm') }}
            <br />
            <strong>{{ t('Sheet.Stats.critical-label') }}</strong
            >: {{ t('Sheet.Stats.critical') }}
        </p>
    </section>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { capitalizeFirstLetter } from '@/utils/string-util';
import RoughMark from './RoughMark.vue';

defineProps<{ adventurer: Adventurer }>();

const STATS = ['brawn', 'agility', 'wits', 'presence'] as const;
const HARMS = ['bloodied', 'rattled'] as const;
</script>

<style scoped lang="scss">
.stats-block {
    display: flex;
    flex-direction: column;
    background: var(--sheet-panel);
    border-left: 0.05in solid var(--sheet-black);
    border-right: 0.05in solid var(--sheet-black);
    border-radius: 0.04in;
    padding: 0.08in 0.06in 0.04in;
}

.stats-block__stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
}

.stats-block__stat {
    display: flex;
    flex-direction: column;
    align-items: center;

    h3 {
        font-family: var(--sheet-heading);
        // Alegreya SC's small caps run wide: 1.4em keeps 5px+ between Brawn and Agility
        font-size: 1.4em;
        line-height: 1.1;
    }
}

.stats-block__box {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 0.42in;
    height: 0.38in;
    border: 2px solid var(--sheet-black);
    border-radius: 0.05in;
    background: white;
    color: var(--sheet-ink);
    font-size: 2.4em;
    font-weight: bold;
}

.stats-block__mark {
    margin-top: -0.07in;
    background: white;
}

.stats-block__harms {
    display: grid;
    grid-template-columns: 1fr 1fr;
}

.stats-block__harm {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.stats-block__bracket {
    width: 50%;
    height: 0.06in;
    border: 1px solid #8a8a8a;
    border-top: none;
    margin-bottom: 0.01in;
}

.stats-block__harm-label {
    font-weight: bold;
    text-transform: uppercase;
}

.stats-block__dropped {
    margin: 0.03in -0.06in 0;
    background: #8f8f8f;
    color: white;
    text-align: center;
    text-transform: uppercase;
    font-size: 1.05em;
}

.stats-block__rules {
    margin-top: 0.04in;
    font-size: 0.78em;
    text-align: center;
    text-transform: uppercase;
}
</style>
