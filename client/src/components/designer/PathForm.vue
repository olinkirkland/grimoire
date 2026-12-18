<template>
    <div class="flex flex-col gap-5" data-path-form>
        <div class="flex items-center justify-between gap-3">
            <h3 class="path-form__title">{{ t('Designer.Path.title') }}</h3>
            <div class="flex items-center gap-1.5">
                <ItemActions
                    name="path"
                    :first="index === 0"
                    :last="index === count - 1"
                    :up-label="t('Designer.Path.up')"
                    :down-label="t('Designer.Path.down')"
                    :remove-label="t('Designer.Path.remove')"
                    :remove-title="t('Designer.Path.remove-title')"
                    :remove-body="removeBody"
                    @move="(delta) => designer.movePath(index, delta)"
                    @remove="designer.removePath(index)"
                />
                <CloseButton @click="designer.clearSelection()" />
            </div>
        </div>
        <p v-if="!exists" class="path-form__note" data-item-missing>{{ t('Designer.Path.missing') }}</p>
        <form v-else class="flex flex-col gap-5" @submit.prevent>
            <TextInput
                :label="t('Designer.Path.name')"
                name="name"
                :value="fields.name"
                @update="set('name', $event)"
            />
            <TextInput
                :label="t('Designer.Path.id')"
                name="id"
                :hint="t('Designer.Path.id-hint')"
                :value="fields.id"
                @update="set('id', $event)"
            />
            <TextInput
                :label="t('Designer.Path.also')"
                name="also"
                optional
                :hint="t('Designer.Path.also-hint')"
                :value="fields.also"
                @update="set('also', $event)"
            />
            <TextInput
                :label="t('Designer.Path.description')"
                name="description"
                multiline
                :hint="t('Designer.Field.markup-hint')"
                :value="fields.description"
                @update="set('description', $event)"
            />
            <RefInput
                :label="t('Designer.Path.core-talent')"
                name="coreTalent"
                :hint="t('Designer.Path.core-talent-hint')"
                :options="coreTalents"
                :value="fields.coreTalent"
                @update="set('coreTalent', $event ?? '')"
            />
            <StringListInput
                :label="t('Designer.Path.talents')"
                name="talents"
                optional
                :options="otherTalents"
                :hint="t('Designer.Path.talents-hint')"
                :add-label="t('Designer.Path.add-talent')"
                :value="fields.talents"
                @update="set('talents', $event.length ? $event : undefined)"
            />
            <StringListInput
                :label="t('Designer.Path.tags')"
                name="tags"
                optional
                :options="tags"
                :hint="t('Designer.Path.tags-hint')"
                :add-label="t('Designer.Path.add-tag')"
                :value="fields.tags"
                @update="set('tags', $event.length ? $event : undefined)"
            />
        </form>
        <BlockProblems :issues="issues" />
    </div>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { catalogIssues } from '@/utils/catalog-issues';
import { draftTags, itemRecord, rawItemName, rawItems, talentIdsByCore } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import CloseButton from './DrawerCloseButton.vue';
import ItemActions from './ItemActions.vue';
import RefInput from '@/components/ui/RefInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';

// The drawer form of a path (by its place in the draft's `paths`): every field the path schema allows (its core
// talent picked from the core talents, its other talents from the rest), its actions (move, remove after a
// confirm) and its problems.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const paths = computed(() => (designer.draft ? rawItems(designer.draft, 'paths') : []));
const count = computed(() => paths.value.length);
const raw = computed(() => paths.value[props.index]);
const exists = computed(() => typeof raw.value === 'object' && raw.value !== null && !Array.isArray(raw.value));
const fields = computed(() => itemRecord(raw.value));
const tags = computed(() => (designer.draft ? draftTags(designer.draft) : []));
const issues = computed(() => (designer.draft ? (catalogIssues(designer.draft).paths.get(props.index) ?? []) : []));

const coreTalents = computed(() => (designer.draft ? talentIdsByCore(designer.draft, true) : []));
const otherTalents = computed(() => (designer.draft ? talentIdsByCore(designer.draft, false) : []));

const removeBody = computed(() =>
    t('Designer.Path.remove-body', { name: rawItemName(raw.value) || t('Designer.Catalog.untitled-path') })
);

function set(field: string, value: unknown) {
    designer.setPathField(props.index, field, value);
}
</script>

<style scoped lang="scss">
.path-form__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.path-form__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
