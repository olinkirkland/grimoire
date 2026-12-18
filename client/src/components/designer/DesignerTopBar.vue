<template>
    <header class="designer-bar flex items-center gap-5 px-5 py-2.5" data-designer-bar>
        <div class="flex flex-col grow basis-0 overflow-hidden">
            <span class="designer-bar__crumb">{{ t('Designer.world') }}</span>
            <strong class="designer-bar__name" data-designer-name>{{ name }}</strong>
        </div>
        <div class="designer-bar__modes flex" role="group" :aria-label="t('Designer.mode')">
            <button
                v-for="item in modes"
                :key="item"
                class="designer-bar__mode flex items-center gap-2 px-5 py-1.5"
                :class="{ 'designer-bar__mode--active': designer.mode === item }"
                :aria-pressed="designer.mode === item"
                :data-mode="item"
                @click="designer.setMode(item)"
            >
                <i :class="item === 'edit' ? 'fas fa-pen' : 'fas fa-play'"></i>
                <span>{{ t(`Designer.Mode.${item}`) }}</span>
            </button>
        </div>
        <div class="flex items-center justify-end gap-3 grow basis-0">
            <button
                class="designer-bar__problems flex items-center gap-1.5 px-2.5 py-1"
                :class="{ 'designer-bar__problems--none': !problems }"
                data-action="show-problems"
                @click="emit('problems')"
            >
                <i :class="problems ? 'fas fa-exclamation-triangle' : 'fas fa-check-circle'"></i>
                <span>{{ t('Designer.problems', { count: problems }, problems) }}</span>
            </button>
            <span v-if="designer.dirty" class="designer-bar__unsaved" data-unsaved>{{ t('Designer.unsaved') }}</span>
            <Button mini data-action="export-world" @click="emit('export')">
                <i class="fas fa-file-download"></i>
                <span>{{ t('Designer.export') }}</span>
            </Button>
            <Button mini primary :disabled="!designer.dirty" data-action="save-world" @click="emit('save')">
                <i class="fas fa-save"></i>
                <span>{{ t('Designer.save') }}</span>
            </Button>
            <Button mini data-action="exit-designer" @click="emit('exit')">
                <i class="fas fa-sign-out-alt"></i>
                <span>{{ t('Designer.exit') }}</span>
            </Button>
        </div>
    </header>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useDesignerStore, type DesignerMode } from '@/store/designer-store';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The designer's top bar: the world's name, the Edit/Test toggle, the problem count, Export, Save and Exit.
// Save, Export and Exit are the page's to carry out (they may need a dialog).
const emit = defineEmits<{ save: []; export: []; exit: []; problems: [] }>();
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

.designer-bar__crumb {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.designer-bar__name {
    font-size: 1.6rem;
    color: var(--primary-dark);
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}

.designer-bar__modes {
    border: 1px solid var(--primary-dark);
    border-radius: var(--radius);
    overflow: hidden;
}

// A segmented toggle: the active mode is filled olive and looks pressed in; the other stays on paper.
.designer-bar__mode {
    font-size: 1.4rem;
    color: var(--primary-dark);
    background-color: var(--background);

    i {
        color: inherit;
    }

    & + & {
        border-left: 1px solid var(--primary-dark);
    }

    &:hover:not(.designer-bar__mode--active) {
        background-color: var(--primary-light);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: -4px;
    }
}

.designer-bar__mode--active {
    font-weight: bold;
    color: var(--background);
    background-color: var(--primary);
    box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.3);
}

.designer-bar__problems {
    font-size: 1.4rem;
    color: var(--color-gold);
    border-radius: var(--radius);

    i {
        color: inherit;
    }

    &:hover,
    &:focus-visible {
        background-color: var(--overlay);
    }
}

.designer-bar__problems--none {
    color: var(--primary);
}

.designer-bar__unsaved {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
