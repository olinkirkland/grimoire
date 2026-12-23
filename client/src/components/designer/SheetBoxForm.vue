<template>
    <div class="flex flex-col gap-8" data-designer-form="sheet-box">
        <TextInput
            :label="t('Designer.Sheet.Box.title')"
            name="title"
            optional
            :hint="t('Designer.Sheet.Box.title-hint')"
            :value="fields.title"
            @update="set('title', $event)"
        />
        <SelectInput
            :label="t('Designer.Sheet.Box.style')"
            name="style"
            :options="styles"
            :value="fields.style"
            @update="set('style', $event)"
        />
        <CheckboxInput
            :label="t('Designer.Sheet.Box.fill')"
            name="fill"
            :value="fields.fill"
            @update="set('fill', $event)"
        />
        <FieldShell
            :label="t('Designer.Sheet.Box.position')"
            :hint="t('Designer.Sheet.Box.position-hint', { max: SHEET_GRID })"
        >
            <div class="grid grid-cols-2 gap-4" data-box-rect>
                <NumberInput
                    v-for="key in CELL_KEYS"
                    :key="key"
                    :label="t(`Designer.Sheet.Box.${LABELS[key]}`)"
                    :name="key"
                    commit
                    :min="0"
                    :max="SHEET_GRID"
                    :value="cellsOf(fields[key]) ?? undefined"
                    @update="onCell(key, $event)"
                />
            </div>
        </FieldShell>
        <SheetBoxKindFields :box="box" @update="emit('update', $event)" />
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { SHEET_BOX_STYLES, SHEET_GRID } from '@/schema/sheet';
import { blockRecord, setField } from '@/utils/block-fields';
import { cellsOf, setBoxCell, type CellKey } from '@/utils/sheet/sheet-box-edit';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SheetBoxKindFields from './SheetBoxKindFields.vue';

// The form of one sheet box in the drawer, on the stored box (which may be broken, or hold keys this form doesn't
// know, which stay): its title, frame style, gray fill, position and size in whole grid cells (held on the page when
// the entry is finished, not while it is typed), then the fields of its kind. It emits the whole new box. The drawer
// keys it by page and box, so what was typed in one box is never written to another.
const props = defineProps<{ box: unknown }>();
const emit = defineEmits<{ update: [box: unknown] }>();
const { t } = useI18n();

const CELL_KEYS: CellKey[] = ['x', 'y', 'w', 'h'];
const LABELS: Record<CellKey, string> = { x: 'left', y: 'top', w: 'width', h: 'height' };

const fields = computed(() => blockRecord(props.box));
const styles = SHEET_BOX_STYLES.map((value) => ({ value, label: t(`Designer.Sheet.Box.styles.${value}`) }));

function set(key: string, value: unknown) {
    emit('update', setField(props.box, key, value));
}

/** A finished entry; an emptied or invalid one leaves the box as it was (the field shows the stored number again). */
function onCell(key: CellKey, value: number | undefined) {
    if (value !== undefined) emit('update', setBoxCell(props.box, key, value));
}
</script>
