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
            </form>
            <p class="data-properties__note" data-item-id>{{ t('Designer.Data.id', { id }) }}</p>
            <ItemActions
                v-if="kind !== 'list'"
                :name="kind"
                :movable="false"
                labeled
                :remove-label="t(kind === 'path' ? 'Designer.Path.remove' : 'Designer.Talent.remove')"
                :remove-title="t(kind === 'path' ? 'Designer.Path.remove-title' : 'Designer.Talent.remove-title')"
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
import { rawLists, type DataKind } from '@/utils/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';
import ItemActions from './ItemActions.vue';

// The drawer's Properties for the selected Data item, laid out like Step Properties: its kind, its name (written
// as it is typed; made unique within its kind on blur, so a second "Countermagic" becomes "Countermagic (2)"), its
// id, and Remove (paths and talents, after a confirm). The rest of its form is on the canvas (`DataCanvas`).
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
const id = computed(() => (props.kind === 'list' ? String(props.at) : fields.value.id));
const removeBody = computed(() =>
    props.kind === 'path'
        ? t('Designer.Path.remove-body', { name: rawItemName(raw.value) || t('Designer.Catalog.untitled-path') })
        : t('Designer.Talent.remove-body', { name: rawItemName(raw.value) || t('Designer.Catalog.untitled-talent') })
);

function rename(value: string) {
    if (props.kind === 'list') designer.renameList(String(props.at), value);
    else if (props.kind === 'path') designer.setPathField(Number(props.at), 'name', value);
    else designer.setTalentField(Number(props.at), 'name', value);
}

function remove() {
    if (props.kind === 'path') designer.removePath(Number(props.at));
    else if (props.kind === 'talent') designer.removeTalent(Number(props.at));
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
