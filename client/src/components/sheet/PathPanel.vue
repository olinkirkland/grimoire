<template>
    <section class="path-panel" :class="{ 'path-panel--continued': continued }">
        <header class="path-panel__bar">
            <h2>{{ pathName }}</h2>
            <span v-if="continued">{{ t('Sheet.Path.continued', { name: adventurer.name }) }}</span>
            <div v-else-if="path === Path.CLERIC" class="path-panel__god">
                <span class="path-panel__god-label">{{ t('Sheet.Path.god') }}</span>
                <span class="path-panel__god-value">{{ god }}</span>
            </div>
            <span v-else-if="path !== Path.ADVENTURER">{{ t('Sheet.Path.trackers') }}</span>
        </header>
        <div ref="body" class="path-panel__body">
            <div
                v-for="{ item, index } in shown"
                :key="index"
                data-sheet-item
                class="path-panel__item"
                :class="[
                    `path-panel__item--${item.kind}`,
                    {
                        'path-panel__item--boxed': boxed && item.kind === 'talent',
                        'path-panel__item--first': items[index - 1]?.kind === 'subhead',
                        'path-panel__item--last': items[index + 1]?.kind !== 'talent'
                    }
                ]"
            >
                <h3 v-if="item.kind === 'subhead'" class="path-panel__subhead">{{ t(`Sheet.Path.${item.label}`) }}</h3>
                <CustomTalent v-else-if="item.kind === 'custom'" :adventurer="adventurer" :color="color" />
                <TalentEntry
                    v-else-if="item.kind === 'talent'"
                    v-bind="talentProps(item.id, item.core)"
                    :color="color"
                    :seed="300 + 20 * index"
                />
                <PathBottom v-else :adventurer="adventurer" />
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import i18n, { t } from '@/i18n/locale';
import { Path } from '@/path';
import { getTalentSpec } from '@/talents';
import { talentBubbleKeys } from '@/utils/adventurer-util';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed, ref } from 'vue';
import CustomTalent from './CustomTalent.vue';
import type { PathItem } from './path-items';
import PathBottom from './PathBottom.vue';
import { clericGod, fieldValues, TALENT_WRITE_INS } from './talent-fields';
import TalentEntry from './TalentEntry.vue';

const props = withDefaults(
    defineProps<{
        adventurer: Adventurer;
        color: string;
        /** The whole panel's items; this panel shows `items[from, to)`. */
        items: PathItem[];
        from?: number;
        to?: number;
        /** Page 2: the bar says "continued" instead of "Trackers". */
        continued?: boolean;
    }>(),
    { from: 0, to: Infinity, continued: false }
);

const body = ref<HTMLElement | null>(null);
defineExpose({ body });

const path = computed(() => props.adventurer.path ?? '');
const pathName = computed(() => (path.value ? t(`Step.Path.${capitalizeFirstLetter(path.value)}.name`) : ''));
const god = computed(() => clericGod(props.adventurer));
/** The adventurer sheet prints its talents in a white box. */
const boxed = computed(() => path.value === Path.ADVENTURER);

const shown = computed(() =>
    props.items.map((item, index) => ({ item, index })).filter(({ index }) => index >= props.from && index < props.to)
);

/** Does this talent have the official sheet's condensed wording (`<key>.sheet`)? */
function hasSheet(key: string) {
    return i18n.global.te(`${key}.sheet`);
}

/** The condensed sheet wording when there is one, else the app's full rules text. */
function wording(key: string) {
    return t(hasSheet(key) ? `${key}.sheet` : `${key}.description`);
}

function talentProps(id: string, core: boolean) {
    const key = core ? `Step.${capitalizeFirstLetter(id)}` : `Step.Talents.${capitalizeFirstLetter(id)}`;
    const taken = core || props.adventurer.talents.includes(id);
    return {
        name: t(core ? `${key}.title` : `${key}.name`),
        description: wording(key),
        growth: core && !hasSheet(key) ? t(`${key}.growth`) : '',
        growthLabel: t('Step.Core-talent.growth'),
        marks: core ? 1 : taken ? talentBubbleKeys(id, props.adventurer.talentsData).length : 0,
        trackers: getTalentSpec(id)?.tracker,
        fieldValues: taken ? fieldValues(id, props.adventurer) : [],
        writeIns: (TALENT_WRITE_INS[id] ?? []).map((field) => ({
            label: t(`Sheet.Fields.${field.label}`),
            value: taken ? field.value(props.adventurer) : ''
        }))
    };
}
</script>

<style scoped lang="scss">
.path-panel {
    display: flex;
    flex-direction: column;
    background: var(--sheet-panel);
    border-radius: 0.06in;
    overflow: hidden;
}

.path-panel__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.3in;
    background: var(--sheet-black);
    color: white;
    padding: 0.03in 0.1in;
    min-height: 0.36in;

    h2 {
        font-family: var(--sheet-heading);
        font-weight: 700;
        font-size: 2.3em;
        line-height: 1;
        text-transform: uppercase;
        white-space: nowrap;
    }

    > span {
        font-family: var(--sheet-bar);
        font-weight: 700;
        font-size: 1.3em;
        text-transform: uppercase;
    }
}

.path-panel__god {
    flex: 1;
    align-self: stretch;
    display: flex;
    flex-direction: column;
    background: white;
    color: var(--sheet-text);
    border-radius: 0.04in;
    padding: 0.03in 0.06in;
}

.path-panel__god-label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}

.path-panel__god-value {
    color: var(--sheet-ink);
}

.path-panel__body {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
}

.path-panel__item--talent,
.path-panel__item--custom {
    padding: 0.03in 0.08in;
}

.path-panel__item--first {
    padding-top: 0.05in;
}

.path-panel__item--last {
    padding-bottom: 0.05in;
}

.path-panel__item--boxed {
    margin: 0 0.08in;
    padding: 0.03in 0.06in;
    background: white;

    &.path-panel__item--first {
        margin-top: 0.06in;
        border-radius: 0.04in 0.04in 0 0;
    }
}

.path-panel__item--bottom {
    flex: 1;
    display: flex;
}

.path-panel__subhead {
    background: var(--sheet-subhead);
    padding: 0.02in 0.08in;
    font-size: 1.1em;
    font-weight: bold;
    text-transform: uppercase;
}

// Page 2 lays the continued items out in two columns
.path-panel--continued .path-panel__body {
    flex: 1 0 auto;
    display: block;
    column-count: 2;
    column-gap: 0.2in;
    column-fill: balance;
    padding-bottom: 0.08in;
}

.path-panel--continued .path-panel__item {
    break-inside: avoid;
}

.path-panel--continued .path-panel__item--subhead {
    break-after: avoid;
}
</style>
