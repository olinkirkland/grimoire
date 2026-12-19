<template>
    <form class="world-settings flex flex-col gap-5" data-world-settings @submit.prevent>
        <label class="flex flex-col gap-1.5">
            <span class="world-settings__label">{{ t('Designer.Settings.name') }}</span>
            <input
                class="world-settings__field px-2.5 py-2"
                :value="setting('name')"
                data-setting="name"
                v-bind="NO_AUTOFILL"
                @input="onInput('name', $event)"
            />
        </label>
        <label class="flex flex-col gap-1.5">
            <span class="world-settings__label">{{ t('Designer.Settings.description') }}</span>
            <textarea
                class="world-settings__field px-2.5 py-2"
                rows="6"
                :value="setting('description')"
                data-setting="description"
                v-bind="NO_AUTOFILL"
                @input="onInput('description', $event)"
            ></textarea>
        </label>
        <fieldset class="flex flex-col gap-3" data-setting="theme">
            <legend class="world-settings__label mb-1.5">{{ t('Designer.Settings.theme') }}</legend>
            <p class="world-settings__hint">{{ t('Designer.Settings.theme-hint') }}</p>
            <div class="flex flex-wrap gap-4">
                <ThemeCard
                    v-for="id in THEME_IDS"
                    :key="id"
                    :theme="id"
                    :name="t(`Themes.${id}`)"
                    :selected="theme === id"
                    @select="onTheme"
                />
            </div>
        </fieldset>
        <p class="world-settings__id">{{ t('Designer.Settings.id', { id: designer.worldId ?? '' }) }}</p>
    </form>
</template>

<script setup lang="ts">
import ThemeCard from '@/components/ui/ThemeCard.vue';
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { useDesignerStore } from '@/store/designer-store';
import { worldSetting, type WorldSettingKey } from '@/utils/designer-draft';
import { documentTheme, THEME_IDS, withDocumentTheme, type ThemeId } from '@/utils/theme';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// World Settings: the world's name, description and Default Theme, written into the draft as they change.
// The id is shown but not edited: the library and saved characters know the world by it.
const { t } = useI18n();
const designer = useDesignerStore();

function setting(key: WorldSettingKey): string {
    return designer.draft ? worldSetting(designer.draft, key) : '';
}

const theme = computed((): ThemeId => (designer.draft ? documentTheme(designer.draft) : 'grimwild-light'));

function onTheme(id: ThemeId) {
    if (designer.draft) designer.draft = withDocumentTheme(designer.draft, id);
}

function onInput(key: WorldSettingKey, event: Event) {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
        designer.setSetting(key, target.value);
}
</script>

<style scoped lang="scss">
.world-settings__label {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.world-settings__field {
    font: inherit;
    color: var(--primary);
    background-color: var(--background);
    border: 1px solid var(--surface-dark);
    border-radius: var(--radius);
    resize: vertical;

    &:focus {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.world-settings__hint {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}

.world-settings__id {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
