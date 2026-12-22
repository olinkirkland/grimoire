<template>
    <header class="designer-bar flex items-center gap-5 px-5 py-2.5" data-designer-bar>
        <!-- Name and Properties take the space left over (the name shortens with an ellipsis); the mode toggle
             and the actions keep their full width, so nothing overlaps from 1024px up. -->
        <div class="flex items-center gap-3 grow min-w-0">
            <strong class="designer-bar__name min-w-0" data-designer-name>{{ name }}</strong>
            <Button data-action="world-settings" @click="emit('settings')">
                {{ t('Designer.Settings.title') }}
            </Button>
        </div>
        <div class="shrink-0" role="group" :aria-label="t('Designer.mode')">
            <ButtonBar>
                <Button
                    v-for="item in modes"
                    :key="item"
                    :pressed="designer.mode === item"
                    :aria-pressed="designer.mode === item"
                    :data-mode="item"
                    @click="designer.setMode(item)"
                >
                    <i :class="item === 'edit' ? 'fas fa-pen' : 'fas fa-play'"></i>
                    <span>{{ t(`Designer.Mode.${item}`) }}</span>
                </Button>
            </ButtonBar>
        </div>
        <div class="flex items-center justify-end gap-3 shrink-0">
            <Button data-action="show-problems" :disabled="!problems" @click="emit('problems')">
                <i :class="problems ? 'fas fa-exclamation-triangle' : 'fas fa-check-circle'"></i>
                <span>{{ t('Designer.problems', { count: problems }, problems) }}</span>
            </Button>
            <Button data-action="export-world" @click="emit('export')">
                {{ t('Designer.export') }}
            </Button>
            <Button
                primary
                :disabled="!designer.dirty"
                v-tooltip="designer.dirty ? t('Designer.save-unsaved') : undefined"
                :aria-label="designer.dirty ? t('Designer.save-unsaved') : undefined"
                data-action="save-world"
                @click="emit('save')"
            >
                <span data-save-label>{{ designer.dirty ? `${t('Designer.save')}*` : t('Designer.save') }}</span>
            </Button>
            <Button data-action="exit-designer" @click="emit('exit')">
                <i class="fas fa-sign-out-alt"></i>
                <span>{{ t('Designer.exit') }}</span>
            </Button>
        </div>
    </header>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import { useDesignerStore, type DesignerMode } from '@/store/designer-store';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The designer's top bar: the world's name and Properties, the Edit/Test toggle, the problem count, Export, Save
// and Exit. Each button is the page's to carry out (they may need a dialog).
const emit = defineEmits<{ save: []; export: []; exit: []; problems: []; settings: [] }>();
const { t } = useI18n();
const designer = useDesignerStore();
const modes: DesignerMode[] = ['edit', 'test'];

const name = computed(() => designer.loaded?.world.name ?? '');
const problems = computed(() => designer.loaded?.errors.length ?? 0);
</script>

<style scoped lang="scss">
.designer-bar {
    background-color: var(--background);
    border-bottom: 1px solid var(--surface-border);
}

.designer-bar__name {
    font-size: 1.6rem;
    color: var(--ink);
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
</style>
