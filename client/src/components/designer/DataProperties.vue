<template>
    <section class="flex flex-col gap-8" data-data-properties :data-kind="kind">
        <div class="flex items-center justify-between gap-3">
            <h3 class="small-heading">{{ t(`${SECTIONS[kind]}.title`) }}</h3>
            <CloseButton data-action="close-drawer" @click="designer.clearSelection()" />
        </div>
        <EmptyMessage v-if="!exists" data-item-missing>{{ t(`${SECTIONS[kind]}.missing`) }}</EmptyMessage>
        <template v-else>
            <form class="flex flex-col gap-8" @submit.prevent>
                <TextInput
                    :label="t(`${SECTIONS[kind]}.name`)"
                    name="name"
                    :value="name"
                    @update="rename($event ?? '')"
                    @blur="settled.done"
                />
                <TextInput
                    :label="t('Designer.Data.id-label')"
                    name="id"
                    :value="idText"
                    :hint="t('Designer.Data.id-hint')"
                    :error="idError"
                    data-item-id
                    @update="idText = $event ?? ''"
                    @blur="commitId"
                />
            </form>
            <ItemActions
                :name="kind"
                labeled
                :remove-label="t(`${SECTIONS[kind]}.remove`)"
                :remove-title="t(`${SECTIONS[kind]}.remove-title`)"
                :remove-body="removeBody"
                @remove="remove"
            />
        </template>
    </section>
</template>

<script setup lang="ts">
import EmptyMessage from '@/components/ui/EmptyMessage.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useSettledName } from '@/composables/use-settled-name';
import { useDesignerStore } from '@/store/designer-store';
import { itemRecord, rawItemName, rawItems } from '@/utils/designer/designer-catalog';
import { textValue } from '@/utils/block-fields';
import { dataIdProblem } from '@/utils/designer/data-id';
import { countListReferences, dataIds } from '@/utils/designer/data-refs';
import { rawListName, rawLists, type DataKind } from '@/utils/designer/designer-data';
import { isRecord } from '@/utils/record';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from '@/components/ui/CloseButton.vue';
import ItemActions from './ItemActions.vue';

// The drawer's Properties for the selected Data item, laid out like Step Properties: its kind, its name (written
// as it is typed; when changed, made unique within its kind on blur, so a second "Countermagic" becomes "Countermagic (2)"), its
// id (checked as it is typed; on blur a valid new id is given to the item and to every reference in the world, any
// other text goes back to the old id), and Remove (after a confirm; a list's says how many places still use it).
// The rest of its form is on the canvas (`DataCanvas`).
const props = defineProps<{ kind: DataKind; at: number | string }>();
const { t } = useI18n();
const designer = useDesignerStore();

/** Where each kind's strings live in the translations (title, name, missing). */
const SECTIONS: Record<DataKind, string> = {
    path: 'Designer.Path',
    talent: 'Designer.Talent',
    list: 'Designer.ListData'
};
const raw = computed(() => {
    if (!designer.draft) return undefined;
    if (props.kind === 'list') return rawLists(designer.draft)[String(props.at)];
    return rawItems(designer.draft, props.kind === 'path' ? 'paths' : 'talents')[Number(props.at)];
});
const exists = computed(() => isRecord(raw.value));
const fields = computed(() => itemRecord(raw.value));
const name = computed(() => (props.kind === 'list' ? fields.value.label : fields.value.name));
const id = computed(() => {
    const stored = props.kind === 'list' ? String(props.at) : fields.value.id;
    return typeof stored === 'string' ? stored : '';
});
const removeBody = computed(() => {
    if (props.kind === 'list') {
        const name = rawListName(String(props.at), raw.value);
        const uses = designer.draft ? countListReferences(designer.draft, String(props.at)) : 0;
        return t('Designer.ListData.remove-body', { name, n: uses }, uses);
    }
    return props.kind === 'path'
        ? t('Designer.Path.remove-body', { name: rawItemName(raw.value) || t('Designer.Catalog.untitled-path') })
        : t('Designer.Talent.remove-body', { name: rawItemName(raw.value) || t('Designer.Catalog.untitled-talent') });
});

/** The id as typed; it follows the stored id whenever that changes (another item, a commit, an undo). */
const idText = ref(id.value);
watch([id, () => props.at], ([stored]) => (idText.value = stored));
const idError = computed(() => {
    if (idText.value === id.value || !designer.draft) return undefined;
    const problem = dataIdProblem(idText.value, dataIds(designer.draft, props.kind, props.at));
    return problem ? t(`Designer.Data.id-problem.${problem}`) : undefined;
});

/** Gives the item the typed id when it can be used; otherwise the field shows the old id again. */
function commitId() {
    if (idText.value !== id.value && !designer.renameDataId(props.kind, props.at, idText.value))
        idText.value = id.value;
}

const settled = useSettledName(
    () => textValue(name.value),
    () => designer.settleDataName(props.kind, props.at)
);

function rename(value: string) {
    settled.typing();
    if (props.kind === 'list') designer.renameList(String(props.at), value);
    else if (props.kind === 'path') designer.setPathField(Number(props.at), 'name', value);
    else designer.setTalentField(Number(props.at), 'name', value);
}

function remove() {
    if (props.kind === 'path') designer.removePath(Number(props.at));
    else if (props.kind === 'talent') designer.removeTalent(Number(props.at));
    else designer.removeList(String(props.at));
}
</script>
