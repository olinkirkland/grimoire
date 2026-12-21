<template>
    <div class="flex flex-col gap-5" data-path-form>
        <div class="flex items-center justify-between gap-3">
            <h3 class="path-form__title">{{ t('Designer.Path.title') }}</h3>
            <div class="flex items-center gap-1.5">
                <ItemActions
                    name="path"
                    :movable="false"
                    :remove-label="t('Designer.Path.remove')"
                    :remove-title="t('Designer.Path.remove-title')"
                    :remove-body="removeBody"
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
                :label="t('Designer.Path.tagline')"
                name="tagline"
                optional
                :hint="t('Designer.Path.tagline-hint')"
                :value="fields.tagline"
                @update="set('tagline', $event)"
            />
            <TextInput
                :label="t('Designer.Path.description')"
                name="description"
                multiline
                :hint="t('Designer.Field.markup-hint')"
                :value="fields.description"
                @update="set('description', $event)"
            />
            <p class="path-form__note" data-item-id>{{ t('Designer.Data.id', { id: fields.id }) }}</p>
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
            <TagPicker
                :label="t('Designer.Path.tags')"
                name="tags"
                optional
                :suggestions="tags"
                :hint="t('Designer.Path.tags-hint')"
                :placeholder="t('Designer.Tags.placeholder')"
                :remove-label="t('Designer.Tags.remove')"
                :chip-title="t('Designer.Tags.chip-title')"
                :value="fields.tags"
                @update="set('tags', $event.length ? $event : undefined)"
                @select="designer.setDataQuery($event)"
            />
        </form>
        <BlockProblems :issues="issues" />
    </div>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { catalogIssues } from '@/utils/catalog-issues';
import { allTags } from '@/utils/designer-data';
import { itemRecord, rawItemName, rawItems, talentIdsByCore } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import CloseButton from './DrawerCloseButton.vue';
import ItemActions from './ItemActions.vue';
import RefInput from '@/components/ui/RefInput.vue';
import TagPicker from '@/components/ui/TagPicker.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';

// The drawer form of a path (by its place in the draft's `paths`): every field the path schema allows (its core
// talent picked from the core talents, its other talents from the rest), its actions (move, remove after a
// confirm) and its problems.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const paths = computed(() => (designer.draft ? rawItems(designer.draft, 'paths') : []));
const raw = computed(() => paths.value[props.index]);
const exists = computed(() => typeof raw.value === 'object' && raw.value !== null && !Array.isArray(raw.value));
const fields = computed(() => itemRecord(raw.value));
const tags = computed(() => (designer.draft ? allTags(designer.draft) : []));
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
