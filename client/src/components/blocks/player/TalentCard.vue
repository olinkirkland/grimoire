<template>
    <div
        class="talent-card flex flex-col gap-1 w-full"
        :class="{ 'talent-card--chosen': chosen, 'talent-card--unavailable': unavailable }"
    >
        <header class="flex items-center gap-4 w-full">
            <button
                type="button"
                class="talent-card__info shrink-0"
                :aria-expanded="open"
                :aria-label="t('Create.Talents.details', { talent: talent.name })"
                @click="open = !open"
            >
                <i class="fas fa-info-circle"></i>
            </button>
            <h3 class="talent-card__title flex items-center gap-2 grow min-w-0">
                <TalentIcon
                    :core="talent.core"
                    :label="t(talent.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                />
                <span class="talent-card__name overflow-hidden">{{ talent.name }}</span>
            </h3>
            <slot name="action"></slot>
        </header>
        <span class="talent-card__source">
            {{ pathName }}<template v-if="talent.core"> · {{ t('Create.Talents.core-line') }}</template>
        </span>
        <div v-if="open" class="talent-card__details flex flex-col gap-2 mt-2">
            <RichText :text="talent.text" />
            <p v-if="talent.growth" class="talent-card__growth">
                <strong>{{ t('Create.Talents.growth') }}</strong> <RichText :text="talent.growth" tag="span" />
            </p>
        </div>
        <div v-if="talent.trackers?.length && (chosen || open)" class="flex flex-wrap gap-4 mt-2">
            <TrackerView v-for="(tracker, index) in talent.trackers" :key="index" :block="tracker" />
        </div>
    </div>
</template>

<script setup lang="ts">
import RichText from '@/components/ui/RichText.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import type { Talent } from '@/schema/world';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import TrackerView from './TrackerView.vue';

/**
 * A talent as the picker shows it: the info button (opens its rules text), the talent or core-talent
 * marker and name, an action slot, and its path as an italic source line. `chosen` is the olive card
 * on top (its trackers always shown); otherwise it is a row of the zebra list. `unavailable`: its
 * prerequisites aren't met, so its name and source are dimmed.
 */
defineProps<{ talent: Talent; pathName: string; chosen?: boolean; unavailable?: boolean }>();
const { t } = useI18n();

const open = ref(false);
</script>

<style scoped lang="scss">
.talent-card--chosen {
    padding: 1.2rem 1.6rem;
    border-radius: var(--radius);
    background-color: var(--primary-light);
    box-shadow: var(--shadow-sm);

    .talent-card__title,
    .talent-card__info {
        color: var(--primary-dark);
    }

    .talent-card__source {
        color: var(--primary);
    }
}

.talent-card__title {
    margin: 0;
    text-align: left;
}

.talent-card__name {
    text-overflow: ellipsis;
    white-space: nowrap;

    @media (max-width: 767px) {
        white-space: normal;
    }
}

.talent-card__info {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--surface-dark);

    i {
        color: inherit;
        font-size: 1.6rem;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.2rem;
    }
}

.talent-card__source {
    font-style: italic;
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.talent-card--unavailable .talent-card__title,
.talent-card--unavailable .talent-card__source {
    opacity: 0.4;
}

.talent-card__growth,
.talent-card__growth * {
    font-size: 1.3rem;
}
</style>
