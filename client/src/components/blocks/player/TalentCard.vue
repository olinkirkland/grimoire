<template>
    <div
        class="talent-card flex flex-col gap-1 w-full"
        :class="{ 'talent-card--chosen px-6.5 py-5': chosen, 'talent-card--unavailable': unavailable }"
    >
        <header class="flex items-center gap-4 w-full">
            <Button
                icon
                type="button"
                class="talent-card__info"
                :aria-expanded="open"
                :aria-label="t('Create.Talents.details', { talent: talent.name })"
                @click="open = !open"
            >
                <i class="fas fa-info-circle"></i>
            </Button>
            <h3 class="talent-card__title flex items-center gap-2 grow min-w-0" :class="{ disabled: unavailable }">
                <TalentIcon
                    :core="talent.core"
                    :label="t(talent.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                />
                <span class="talent-card__name overflow-hidden">{{ talent.name }}</span>
            </h3>
            <slot name="action"></slot>
        </header>
        <span class="talent-card__source secondary" :class="{ disabled: unavailable }">
            {{ pathName }}<template v-if="talent.core"> · {{ t('Create.Talents.core-line') }}</template>
        </span>
        <div v-if="open" class="talent-card__details flex flex-col gap-2 mt-2">
            <RichText :text="talent.text" :variable="variable" />
            <p v-if="talent.growth" class="secondary">
                <strong>{{ t('Create.Talents.growth') }}</strong>{{ ' ' }}
                <RichText :text="talent.growth" :variable="variable" tag="span" />
            </p>
        </div>
        <div v-if="talent.trackers?.length && (chosen || open)" class="flex flex-wrap gap-4 mt-2">
            <TrackerView v-for="(tracker, index) in talent.trackers" :key="index" :block="tracker" />
        </div>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import RichText from '@/components/ui/RichText.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import type { Talent } from '@/schema/world';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import TrackerView from './TrackerView.vue';
import { useVariables } from './use-variables';

/**
 * A talent as the picker shows it: the info button (opens its rules text), the talent or core-talent
 * marker and name, an action slot, and its path as an italic source line. `chosen` is the olive card
 * on top (its trackers always shown); otherwise it is a row of the zebra list. `unavailable`: its
 * prerequisites aren't met, so its name and source are dimmed.
 */
defineProps<{ talent: Talent; pathName: string; chosen?: boolean; unavailable?: boolean }>();
const { t } = useI18n();
const variable = useVariables();

const open = ref(false);
</script>

<style scoped lang="scss">
.talent-card--chosen {
    border-radius: var(--radius);
    background-color: var(--primary-light);
    box-shadow: var(--shadow-sm);

    .talent-card__title,
    .talent-card__source {
        color: var(--primary);
    }
}

.talent-card__title {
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
    }
}

.talent-card__source {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
