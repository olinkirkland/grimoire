<template>
    <div class="flex flex-col gap-5" data-designer-form="frame">
        <SelectInput
            :label="t('Designer.Frame.style')"
            name="style"
            :options="styles"
            :value="fields.style"
            @update="set('style', $event)"
        />
        <FieldShell :label="t('Designer.Frame.layout')">
            <ButtonBar full-width data-frame-layout>
                <Button
                    v-for="option in FRAME_LAYOUTS"
                    :key="option"
                    :pressed="layout === option"
                    :aria-pressed="layout === option"
                    :data-layout="option"
                    @click="set('layout', option)"
                >
                    <i :class="option === 'horizontal' ? 'fas fa-columns' : 'fas fa-bars'"></i>
                    <span>{{ t(`Designer.Frame.layouts.${option}`) }}</span>
                </Button>
            </ButtonBar>
        </FieldShell>
        <FieldShell :label="t('Designer.Frame.blocks')">
            <p v-if="!inner.length" class="frame-form__empty" data-frame-blocks-empty>
                {{ t('Designer.Frame.no-blocks') }}
            </p>
            <ul v-else class="flex flex-col gap-2">
                <li v-for="(block, index) in inner" :key="index">
                    <ListButton :data-frame-block="index" @click="select(index)">
                        <i class="frame-form__icon fas fa-arrow-right"></i>
                        <span class="flex flex-col">
                            <strong>{{ typeName(block) }}</strong>
                            <span v-if="summary(block)" class="frame-form__summary">{{ summary(block) }}</span>
                        </span>
                    </ListButton>
                </li>
            </ul>
        </FieldShell>
    </div>
</template>

<script setup lang="ts">
import { FRAME_LAYOUTS, FRAME_STYLES } from '@/blocks/frame';
import { getBlockType } from '@/blocks/registry';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import ListButton from '@/components/ui/ListButton.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, listValue } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `frame` block: its style (no panel, plain card or glass), its layout (Vertical or
// Horizontal columns) and the blocks inside it, each a button that selects that block. Blocks (frames too) go into
// and out of a frame by dragging them on the canvas. Frames have no name.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const designer = useDesignerStore();

const styles = computed(() => FRAME_STYLES.map((value) => ({ value, label: t(`Designer.Frame.styles.${value}`) })));
const inner = computed(() => listValue(fields.value.blocks));
/** The stored layout; a frame without one is vertical. */
const layout = computed(() => (fields.value.layout === 'horizontal' ? 'horizontal' : 'vertical'));

function typeName(block: unknown): string {
    const type = blockRecord(block).type;
    if (typeof type !== 'string') return t('Designer.unknown-type');
    return getBlockType(type) ? t(`Designer.Blocks.${type}.name`) : type;
}

/** A short line naming the block: its label, else the start of its text. */
function summary(block: unknown): string {
    const { label, body } = blockRecord(block);
    if (typeof label === 'string' && label.trim()) return label;
    return typeof body === 'string' ? body.split('\n')[0].slice(0, 60) : '';
}

/** Selects a block inside this frame (the frame is the selected block). */
function select(index: number) {
    const selection = designer.selection;
    if (selection?.kind === 'block') designer.selectBlock([...selection.path, index]);
}
</script>

<style scoped lang="scss">
.frame-form__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}

.frame-form__icon {
    color: var(--primary);
}

.frame-form__summary {
    font-size: 1.2rem;
    color: var(--surface-dark);
}
</style>
