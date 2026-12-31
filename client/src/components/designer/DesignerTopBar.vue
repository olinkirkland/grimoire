<template>
    <header class="designer-bar px-5 py-2.5 gap-x-8" data-designer-bar>
        <!-- Three columns, `1fr auto 1fr`: the mode toggle sits in the middle of the whole header, whatever the sides hold. -->
        <div class="designer-bar__side flex items-center gap-5 min-w-0">
            <Button data-action="exit-designer" @click="emit('exit')">
                <i class="fas fa-door-open"></i>
            </Button>
            <p class="designer-bar__name min-w-0" data-designer-name>{{ name }}</p>
            <p />
        </div>
        <div role="group" :aria-label="t('Designer.mode')">
            <ButtonBar>
                <span
                    v-for="item in modes"
                    :key="item"
                    class="designer-bar__mode"
                    v-tooltip="isOff(item) ? t('Designer.Mode.test-off') : ''"
                >
                    <Button
                        :pressed="designer.mode === item"
                        :disabled="isOff(item)"
                        :aria-pressed="designer.mode === item"
                        :data-mode="item"
                        @click="designer.setMode(item)"
                    >
                        <i :class="item === 'edit' ? 'fas fa-pen' : 'fas fa-play'"></i>
                        <span>{{ t(`Designer.Mode.${item}`) }}</span>
                    </Button>
                </span>
            </ButtonBar>
        </div>
        <div class="designer-bar__side flex items-center justify-end gap-3 min-w-0">
            <!-- The tooltips sit on the wrappers: a disabled button gets no pointer events (see the style). -->
            <span class="designer-bar__undo flex items-center gap-2">
                <span class="designer-bar__history" v-tooltip="t('Designer.undo')">
                    <Button
                        :disabled="!designer.canUndo"
                        :aria-label="t('Designer.undo')"
                        data-action="undo"
                        @click="designer.undo()"
                    >
                        <i class="fas fa-undo" aria-hidden="true"></i>
                    </Button>
                </span>
                <span class="designer-bar__history" v-tooltip="t('Designer.redo')">
                    <Button
                        :disabled="!designer.canRedo"
                        :aria-label="t('Designer.redo')"
                        data-action="redo"
                        @click="designer.redo()"
                    >
                        <i class="fas fa-redo" aria-hidden="true"></i>
                    </Button>
                </span>
            </span>
            <Button
                v-tooltip="t('Designer.Settings.title')"
                :aria-label="t('Designer.Settings.title')"
                data-action="world-settings"
                @click="emit('settings')"
            >
                <i class="fas fa-tools" aria-hidden="true"></i>
            </Button>
            <span class="designer-bar__problems" v-tooltip="problemsTooltip">
                <Button
                    :disabled="!problems"
                    :aria-label="problemsTooltip"
                    data-action="show-problems"
                    @click="emit('problems')"
                >
                    <i v-if="problems" class="fas fa-exclamation-triangle"></i>
                    <i v-else class="fas fa-check"></i>
                    <span v-if="problems">{{ problems }}</span>
                </Button>
            </span>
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
        </div>
    </header>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import { useDesignerStore } from '@/store/designer-store';
import type { DesignerMode } from '@/store/designer-types';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The designer's top bar: Exit and the world's name, the Edit/Test toggle (centered; Test is off in Data), then Undo and Redo and Properties (icon-only),
// the problem count and Save. Each button is the page's to carry out (they may need a dialog).
const emit = defineEmits<{ save: []; exit: []; problems: []; settings: [] }>();
const { t } = useI18n();
const designer = useDesignerStore();
const modes: DesignerMode[] = ['edit', 'test'];
const isOff = (item: DesignerMode) => item === 'test' && !designer.canTest;

const name = computed(() => designer.loaded?.world.name ?? '');
const problems = computed(() => designer.loaded?.errors.length ?? 0);

const SHOWN_PROBLEMS = 3;
/** "No problems", or up to three problem messages (one per line) and "+N other problems". */
const problemsTooltip = computed(() => {
    const errors = designer.loaded?.errors ?? [];
    if (!errors.length) return t('Designer.no-problems');
    const lines = errors.slice(0, SHOWN_PROBLEMS).map((error) => error.message);
    const more = errors.length - SHOWN_PROBLEMS;
    if (more > 0) lines.push(t('Designer.more-problems', { count: more }, more));
    return lines.join('\n');
});
</script>

<style scoped lang="scss">
.designer-bar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    background-color: var(--background);
    border-bottom: 1px solid var(--surface-border);
}

.designer-bar__mode,
.designer-bar__problems,
.designer-bar__history {
    display: inline-flex;

    // A disabled button takes no pointer events, so the wrapper (which has the tooltip) sees the pointer.
    :deep(button:disabled) {
        pointer-events: none;
    }
}

.designer-bar__name {
    color: var(--ink);
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
</style>
