<template>
    <form class="world-settings flex flex-col gap-8" data-world-settings @submit.prevent>
        <TextInput
            :label="t('Designer.Settings.name')"
            name="name"
            :value="setting('name')"
            @update="onName($event ?? '')"
            @blur="settled.done"
        />
        <TextInput
            :label="t('Designer.Settings.description')"
            name="description"
            multiline
            markdown
            :value="setting('description')"
            @update="designer.setSetting('description', $event ?? '')"
        />
        <FieldShell :label="t('Designer.Settings.theme')">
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
        </FieldShell>
        <Button full-width data-action="export-world" @click="emit('export')">
            {{ t('Designer.export') }}
        </Button>
        <p class="world-settings__id">
            <small>{{ t('Designer.Settings.id', { id: designer.worldId ?? '' }) }}</small>
        </p>
    </form>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import TextInput from '@/components/ui/TextInput.vue';
import ThemeCard from '@/components/ui/ThemeCard.vue';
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

function onName(name: string) {
    settled.typing();
    designer.setSetting('name', name);
}
</script>

<style scoped lang="scss">
.world-settings__id {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
