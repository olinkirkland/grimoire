<template>
    <section class="path-panel">
        <header class="path-panel__bar">
            <h2>{{ pathName }}</h2>
            <span>{{ t('Sheet.Path.trackers') }}</span>
        </header>
        <h3 class="path-panel__subhead">{{ t('Sheet.Path.core-talent') }}</h3>
        <div class="path-panel__talents">
            <TalentEntry
                v-if="coreTalent"
                :name="t(`${coreKey}.title`)"
                :description="wording(coreKey)"
                :growth="hasSheet(coreKey) ? '' : t(`${coreKey}.growth`)"
                :growth-label="t('Step.Core-talent.growth')"
                :marks="1"
                :trackers="TALENT_TRACKERS[coreTalent]"
                :color="color"
                :seed="300"
            />
        </div>
        <h3 class="path-panel__subhead">{{ t('Sheet.Path.path-talents') }}</h3>
        <div class="path-panel__talents">
            <TalentEntry
                v-for="(talent, i) in pathTalents"
                :key="talent.id"
                :name="t(`Step.Talents.${capitalizeFirstLetter(talent.id)}.name`)"
                :description="wording(`Step.Talents.${capitalizeFirstLetter(talent.id)}`)"
                :marks="talent.marks"
                :trackers="TALENT_TRACKERS[talent.id]"
                :color="color"
                :seed="400 + 20 * i"
            />
        </div>
        <div class="path-panel__notes">
            <span class="path-panel__notes-label">{{ t('Sheet.Path.notes') }}</span>
            <p v-for="(line, i) in notes" :key="i">{{ line }}</p>
        </div>
    </section>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import i18n, { t } from '@/i18n/locale';
import { CORE_TALENT_BY_PATH, getTalentSpec, TALENT_IDS } from '@/talents';
import { buildTalentNotes } from '@/talents/notes';
import { talentBubbleKeys } from '@/utils/adventurer-util';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed } from 'vue';
import TalentEntry from './TalentEntry.vue';
import { TALENT_TRACKERS } from './trackers';

const props = defineProps<{ adventurer: Adventurer; color: string }>();

const path = computed(() => props.adventurer.path ?? '');
const pathName = computed(() => (path.value ? t(`Step.Path.${capitalizeFirstLetter(path.value)}.name`) : ''));
const coreTalent = computed(() => CORE_TALENT_BY_PATH[path.value]);
const coreKey = computed(() => `Step.${capitalizeFirstLetter(coreTalent.value ?? '')}`);

/** Does this talent have the official sheet's condensed wording (`<key>.sheet`)? */
function hasSheet(key: string) {
    return i18n.global.te(`${key}.sheet`);
}

/** The condensed sheet wording when there is one, else the app's full rules text. */
function wording(key: string) {
    return t(hasSheet(key) ? `${key}.sheet` : `${key}.description`);
}

/** The path's non-core talents in registry order, each with how many bubbles the adventurer fills. */
const pathTalents = computed(() =>
    TALENT_IDS.filter((id) => {
        const spec = getTalentSpec(id);
        return spec?.path === path.value && !spec.core;
    }).map((id) => ({
        id,
        marks: props.adventurer.talents.includes(id) ? talentBubbleKeys(id, props.adventurer.talentsData).length : 0
    }))
);

const notes = computed(() => buildTalentNotes(props.adventurer));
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
    background: var(--sheet-black);
    color: white;
    padding: 0.03in 0.1in;

    h2 {
        font-family: var(--sheet-heading);
        font-size: 2.3em;
        line-height: 1;
        text-transform: uppercase;
    }

    span {
        font-family: var(--sheet-bar);
        font-weight: 700;
        font-size: 1.3em;
        text-transform: uppercase;
    }
}

.path-panel__subhead {
    background: var(--sheet-subhead);
    padding: 0.02in 0.08in;
    font-size: 1.1em;
    font-weight: bold;
    text-transform: uppercase;
}

.path-panel__talents {
    display: flex;
    flex-direction: column;
    gap: 0.045in;
    padding: 0.05in 0.08in;
}

.path-panel__notes {
    flex: 1;
    margin: 0 0.08in 0.08in;
    padding: 0.05in 0.06in;
    min-height: 0.45in;
    background: white;
    border-radius: 0.04in;
    color: var(--sheet-ink);
    overflow-wrap: anywhere;

    p {
        line-height: 1.25;
    }
}

.path-panel__notes-label {
    display: block;
    color: var(--sheet-text);
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}
</style>
