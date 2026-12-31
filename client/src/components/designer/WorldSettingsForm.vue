<template>
    <form class="world-settings flex flex-col gap-8" data-world-settings @submit.prevent>
        <label class="flex flex-col gap-1.5">
            <span class="small-heading">{{ t('Designer.Settings.name') }}</span>
            <input
                class="world-settings__field px-2.5"
                :value="setting('name')"
                data-setting="name"
                v-bind="NO_AUTOFILL"
                @input="onInput('name', $event)"
                @blur="settled.done"
            />
        </label>
        <label class="flex flex-col gap-1.5">
            <span class="small-heading">{{ t('Designer.Settings.description') }}</span>
            <textarea
                class="world-settings__field px-2.5 py-2"
                rows="6"
                :value="setting('description')"
                data-setting="description"
                v-bind="NO_AUTOFILL"
                @input="onInput('description', $event)"
            ></textarea>
        </label>
        <div class="flex flex-col gap-1.5">
            <span class="small-heading">{{ t('Designer.Settings.theme') }}</span>
            <div
                class="world-settings__themes grid grid-cols-2 gap-3"
                role="group"
                :aria-label="t('Designer.Settings.theme')"
            >
                <ThemeCard
                    v-for="id in THEME_IDS"
                    :key="id"
                    :theme="id"
                    :name="t(`Themes.${id}`)"
                    :selected="theme === id"
                    @select="designer.setTheme"
                />
            </div>
        </div>
        <Button full-width data-action="export-world" @click="emit('export')">
            {{ t('Designer.export') }}
        </Button>
        <p class="world-settings__id">
            <small>{{ t('Designer.Settings.id', { id: designer.worldId ?? '' }) }}</small>
        </p>
    </form>
</template>

<script setup lang="ts">
import ThemeCard from '@/components/ui/ThemeCard.vue';
import Button from '@/components/ui/Button.vue';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { useSettledName } from '@/composables/use-settled-name';
import { useDesignerStore } from '@/store/designer-store';
import { worldSetting, type WorldSettingKey } from '@/utils/designer/designer-draft';
import { documentTheme, THEME_IDS, type ThemeId } from '@/utils/ui/theme';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// Properties: the world's name, description and theme, written into the draft as they change.
// A changed name is made unique in the library once typing is done.
// The id is shown but not edited: the library and saved characters know the world by it.
const { t } = useI18n();
const emit = defineEmits<{ export: [] }>();
const designer = useDesignerStore();

function setting(key: WorldSettingKey): string {
    return designer.draft ? worldSetting(designer.draft, key) : '';
}

const theme = computed((): ThemeId => (designer.draft ? documentTheme(designer.draft) : 'grimwild-light'));

const settled = useSettledName(() => setting('name'), designer.settleWorldName);

function onInput(key: WorldSettingKey, event: Event) {
    const target = event.target;
    if (key === 'name') settled.typing();
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
        designer.setSetting(key, target.value);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/focus-ring' as *;

.world-settings__field {
    font: inherit;
    color: var(--primary);
    background-color: var(--background);
    border: 1px solid var(--surface-dark);
    border-radius: var(--radius);
    resize: vertical;

    &:focus {
        @include focus-ring;
    }
}

input.world-settings__field {
    height: var(--control-height);
}

.world-settings__id {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
