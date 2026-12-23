<template>
    <div class="flex flex-col gap-8" :data-sheet-kind-form="kind ?? 'unknown'">
        <TextInput
            v-if="kind === 'text'"
            :label="t('Designer.Sheet.Box.body')"
            name="body"
            multiline
            :value="content.body"
            @update="set('body', $event)"
        />
        <SelectInput
            v-else-if="kind === 'answer' || kind === 'choices' || kind === 'stats'"
            :label="t('Designer.Sheet.Box.bind')"
            name="bind"
            :options="options"
            :value="content.bind"
            @update="set('bind', $event)"
        />
        <NumberInput
            v-if="kind === 'write-in'"
            :label="t('Designer.Sheet.Box.lines')"
            name="lines"
            optional
            :min="0"
            :max="60"
            :value="content.lines"
            @update="set('lines', $event)"
        />
        <NumberInput
            v-if="kind === 'choices'"
            :label="t('Designer.Sheet.Box.columns')"
            name="columns"
            optional
            :min="1"
            :max="8"
            :value="content.columns"
            @update="set('columns', $event)"
        />
        <SheetMarksField v-if="kind === 'marks'" :rows="listValue(content.rows)" @update="set('rows', $event)" />
        <template v-if="kind === 'image'">
            <FieldShell :label="t('Designer.Sheet.Box.source')">
                <ButtonBar full-width data-image-source>
                    <Button
                        v-for="option in SOURCES"
                        :key="option"
                        :pressed="source === option"
                        :aria-pressed="source === option"
                        :data-source="option"
                        @click="setSource(option)"
                    >
                        <span>{{ t(`Designer.Sheet.Box.${option === 'bind' ? 'from-bind' : 'fixed'}`) }}</span>
                    </Button>
                </ButtonBar>
            </FieldShell>
            <SelectInput
                v-if="source === 'bind'"
                :label="t('Designer.Sheet.Box.bind')"
                name="bind"
                :options="options"
                :value="content.bind"
                @update="set('bind', $event)"
            />
            <template v-else>
                <TextInput
                    :label="t('Designer.Sheet.Box.fixed-image')"
                    name="image"
                    optional
                    :value="content.image"
                    @update="set('image', $event)"
                />
                <Button data-action="choose-image" @click="choosing = true">
                    <i class="fas fa-images"></i>
                    <span>{{ t('Designer.Sheet.Box.choose') }}</span>
                </Button>
                <PickImageModal
                    :open="choosing"
                    :offered="IMAGE_IDS"
                    :value="textValue(content.image)"
                    @close="choosing = false"
                    @pick="onPick"
                />
            </template>
        </template>
        <p v-if="kind === 'talents'" class="sheet-kind__note" data-no-box-fields>
            {{ t('Designer.Sheet.Box.no-fields') }}
        </p>
    </div>
</template>

<script setup lang="ts">
import PickImageModal from '@/components/modals/PickImageModal.vue';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import type { SheetContentKind } from '@/schema/sheet';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, listValue, textValue } from '@/utils/block-fields';
import { IMAGE_IDS } from '@/utils/images';
import { SHEET_KINDS } from '@/utils/sheet-box-name';
import { setContentField, setContentFields } from '@/utils/sheet-box-edit';
import { firstBind } from '@/utils/sheet-box-new';
import { sheetBindOptions } from '@/utils/sheet-binds';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SheetMarksField from './SheetMarksField.vue';

// The fields of one box's own content, by kind: the text, the answer to show (a select of only the questions that
// fit, named by their label), the write-in lines, the choices' columns, the marks rows, or the image (the
// character's answer or a fixed one). It takes the stored box and emits the whole new box. A box of an unknown kind
// shows nothing here.
const props = defineProps<{ box: unknown }>();
const emit = defineEmits<{ update: [box: unknown] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const SOURCES = ['bind', 'image'] as const;
const content = computed(() => blockRecord(blockRecord(props.box).content));
const kind = computed((): SheetContentKind | null => {
    const value = content.value.kind;
    return (SHEET_KINDS as readonly unknown[]).includes(value) ? (value as SheetContentKind) : null;
});
const options = computed(() => {
    const world = designer.loaded?.world;
    return world && kind.value ? sheetBindOptions(world, kind.value) : [];
});
/** Fixed when the image names a fixed one and no answer; else from the character's answer. */
const source = computed(() =>
    content.value.image !== undefined && content.value.bind === undefined ? 'image' : 'bind'
);
const choosing = ref(false);

function set(key: string, value: unknown) {
    emit('update', setContentField(props.box, key, value));
}

function setSource(next: (typeof SOURCES)[number]) {
    if (next === source.value) return;
    const bind = firstBind(designer.loaded?.world, 'image');
    emit(
        'update',
        next === 'image'
            ? setContentFields(props.box, { bind: undefined, image: IMAGE_IDS[0] })
            : setContentFields(props.box, { image: undefined, bind: bind ?? '' })
    );
}

function onPick(id: string) {
    choosing.value = false;
    set('image', id);
}
</script>

<style scoped lang="scss">
.sheet-kind__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
