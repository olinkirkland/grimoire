<template>
    <section class="flex flex-col gap-5" data-data-properties :data-kind="kind">
        <div class="flex items-center justify-between gap-3">
            <h3 class="data-properties__title">{{ t(`${SECTIONS[kind]}.title`) }}</h3>
            <CloseButton @click="designer.clearSelection()" />
        </div>
        <p v-if="!exists" class="data-properties__note" data-item-missing>{{ t(`${SECTIONS[kind]}.missing`) }}</p>
        <template v-else>
            <form class="flex flex-col gap-5" @submit.prevent>
                <TextInput
                    :label="t(`${SECTIONS[kind]}.name`)"
                    name="name"
                    :value="name"
                    @update="rename($event ?? '')"
                    @blur="designer.settleDataName(kind, at)"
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
                :movable="false"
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
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { itemRecord, rawItemName, rawItems } from '@/utils/designer-catalog';
import { dataIdProblem } from '@/utils/data-id';
import { countListReferences, dataIds } from '@/utils/data-refs';
import { rawListName, rawLists, type DataKind } from '@/utils/designer-data';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';
import ItemActions from './ItemActions.vue';

// The drawer's Properties for the selected Data item, laid out like Step Properties: its kind, its name (written
// as it is typed; made unique within its kind on blur, so a second "Countermagic" becomes "Countermagic (2)"), its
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
const exists = computed(() => typeof raw.value === 'object' && raw.value !== null && !Array.isArray(raw.value));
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

function rename(value: string) {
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

<style scoped lang="scss">
.data-properties__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.data-properties__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
