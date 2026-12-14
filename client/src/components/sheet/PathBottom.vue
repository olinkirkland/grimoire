<template>
    <div class="path-bottom" :class="`path-bottom--${path}`">
        <div v-if="path === Path.PALADIN" class="path-bottom__box path-bottom__tenets">
            <span class="path-bottom__label">
                <strong>{{ t('Sheet.Path.tenets') }}</strong
                >: {{ t('Sheet.Path.tenets-rule') }}
            </span>
            <div v-for="(tenet, i) in tenets" :key="i" class="path-bottom__tenet">
                <RoughMark shape="square" :size="13" :seed="900 + i" />
                <span>{{ tenet }}</span>
            </div>
        </div>
        <div class="path-bottom__box path-bottom__notes" :class="{ 'path-bottom__notes--ruled': !notesLabel }">
            <span v-if="notesLabel" class="path-bottom__label">{{ t(notesLabel) }}</span>
            <p v-for="(line, i) in notes" :key="i">{{ line }}</p>
        </div>
        <table v-if="path === Path.BARD" class="path-bottom__compositions">
            <thead>
                <tr>
                    <th>{{ t('Sheet.Path.style') }}</th>
                    <th class="path-bottom__joiner">+</th>
                    <th>{{ t('Sheet.Path.tune') }}</th>
                    <th class="path-bottom__joiner">{{ t('Sheet.Path.of') }}</th>
                    <th>{{ t('Sheet.Path.impact') }}</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="(style, i) in bardsong.style" :key="style">
                    <td>{{ t(`Step.Bardsong.Style.${style}`) }}</td>
                    <td></td>
                    <td>{{ t(`Step.Bardsong.Tune.${bardsong.tune[i]}`) }}</td>
                    <td></td>
                    <td>{{ t(`Step.Bardsong.Impact.${bardsong.impact[i]}`) }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import bardsong from '@/assets/data/bardsong.json';
import { t } from '@/i18n/locale';
import { Path } from '@/path';
import { buildTalentNotes } from '@/talents/notes';
import { computed } from 'vue';
import RoughMark from './RoughMark.vue';
import { paladinTenets, SHOWN_IN_WRITE_INS } from './talent-fields';

const props = defineProps<{ adventurer: Adventurer }>();

const path = computed(() => props.adventurer.path ?? '');

/** The official sheets name the notes box after what goes in it; the adventurer's is an unlabelled ruled box. */
const notesLabel = computed(() => {
    switch (path.value) {
        case Path.ADVENTURER:
            return '';
        case Path.WIZARD:
        case Path.PSION:
        case Path.PALADIN:
            return 'Sheet.Path.notes';
        case Path.WARLOCK:
            return 'Sheet.Path.notes-patron';
        default:
            return 'Sheet.Path.notes-non-path';
    }
});

const tenets = computed(() => paladinTenets(props.adventurer));

/**
 * The talents' notes, minus what the panel already prints elsewhere: write-in boxes, and on the adventurer sheet the
 * chosen talents (each has its own entry there).
 */
const notes = computed(() => {
    const adventurer = props.adventurer;
    const talentsData = Object.fromEntries(
        Object.entries(adventurer.talentsData).filter(
            ([id]) => !SHOWN_IN_WRITE_INS.includes(id) && !(path.value === Path.ADVENTURER && id === 'custom')
        )
    );
    const talents = path.value === Path.ADVENTURER ? [] : adventurer.talents;
    return buildTalentNotes({ ...adventurer, talents, talentsData });
});
</script>

<style scoped lang="scss">
.path-bottom {
    flex: 1;
    display: flex;
    gap: 0.1in;
    padding: 0.03in 0.08in 0.06in;
}

.path-bottom__box {
    background: white;
    border-radius: 0.04in;
    padding: 0.05in 0.06in;
}

.path-bottom__label {
    display: block;
    font-size: 0.8em;
    text-transform: uppercase;
    font-weight: bold;
}

.path-bottom__notes {
    flex: 1;
    min-height: 0.4in;
    color: var(--sheet-ink);
    overflow-wrap: anywhere;

    p {
        line-height: 1.25;
    }

    .path-bottom__label {
        color: var(--sheet-text);
    }
}

// Ruled lines for handwriting, like the adventurer sheet's blank talents box
.path-bottom__notes--ruled {
    min-height: 1.2in;
    background-image: repeating-linear-gradient(
        to bottom,
        transparent 0,
        transparent calc(0.5in - 1px),
        #c4c4c4 calc(0.5in - 1px),
        #c4c4c4 0.5in
    );
}

.path-bottom__tenets {
    flex: 1.3;
    display: flex;
    flex-direction: column;

    .path-bottom__label {
        font-weight: normal;
        text-transform: none;

        strong {
            text-transform: uppercase;
        }
    }
}

.path-bottom__tenet {
    display: flex;
    align-items: center;
    gap: 0.06in;
    min-height: 0.26in;
    color: var(--sheet-ink);

    & + & {
        border-top: 1px solid #c4c4c4;
    }
}

.path-bottom__compositions {
    align-self: flex-start;
    border-collapse: collapse;
    background: var(--sheet-subhead-light, #d6d4d1);
    border-radius: 0.04in;
    font-style: italic;
    text-align: center;
    line-height: 1.05;
    font-size: 1.05em;

    th {
        font-style: normal;
        font-weight: bold;
        text-transform: uppercase;
        padding: 0.03in 0.05in 0.01in;
        border-bottom: 1px solid #888888;
    }

    td {
        text-transform: lowercase;
        padding: 0 0.05in;
    }

    .path-bottom__joiner {
        font-size: 0.8em;
        padding: 0;
    }
}
</style>
