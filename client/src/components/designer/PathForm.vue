<template>
    <div class="flex flex-col gap-5" data-path-form>
        <form v-if="exists" class="flex flex-col gap-5" @submit.prevent>
            <TextInput
                :label="t('Designer.Path.tagline')"
                name="tagline"
                optional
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
            <RefInput
                :label="t('Designer.Path.core-talent')"
                name="coreTalent"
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
            <ComboBox
                :label="t('Designer.Path.tags')"
                name="tags"
                optional
                :options="tags"
                allow-custom
                :hint="t('Designer.Path.tags-hint')"
                :placeholder="t('Designer.Tags.placeholder')"
                :remove-label="t('Designer.Tags.remove')"
                :chip-action="t('Designer.Tags.chip-action')"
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
import { itemRecord, rawItems, talentIdsByCore } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import RefInput from '@/components/ui/RefInput.vue';
import ComboBox from '@/components/ui/ComboBox.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';

// A path's form on the Data canvas (by its place in the draft's `paths`): every field the path schema allows but its
// name and id (those are in the drawer, `DataProperties`), its core talent picked from the core talents, its other
// talents from the rest, and its problems.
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

function set(field: string, value: unknown) {
    designer.setPathField(props.index, field, value);
}
</script>
