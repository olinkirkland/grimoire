<template>
    <div class="flex flex-col gap-5" data-talent-form>
        <form v-if="exists" class="flex flex-col gap-8" @submit.prevent>
            <CheckboxInput
                :label="t('Designer.Talent.core')"
                name="core"
                :hint="t('Designer.Talent.core-hint')"
                :value="fields.core"
                @update="set('core', $event === true)"
            />
            <TextInput
                :label="t('Designer.Talent.text')"
                name="text"
                multiline
                markdown
                :variables="variables"
                :value="fields.text"
                @update="set('text', $event)"
            />
            <TextInput
                :label="t('Designer.Talent.growth')"
                name="growth"
                optional
                multiline
                markdown
                :variables="variables"
                :value="fields.growth ?? undefined"
                @update="set('growth', $event)"
            />
            <ComboBox
                :label="t('Designer.Talent.tags')"
                name="tags"
                :options="tags"
                allow-custom
                :hint="t('Designer.Talent.tags-hint')"
                :placeholder="t('Designer.Tags.placeholder')"
                :remove-label="t('Designer.Tags.remove')"
                :chip-action="t('Designer.Tags.chip-action')"
                :value="fields.tags"
                @update="set('tags', $event.length ? $event : undefined)"
                @select="designer.setDataQuery($event)"
            />
            <PrerequisiteList :index="index" :value="fields.prerequisites" @update="set('prerequisites', $event)" />
            <EffectList :value="fields.effects" @update="set('effects', $event)" />
            <TalentTrackers :value="fields.trackers" @update="set('trackers', $event)" />
            <TalentPageField :index="index" />
        </form>
        <BlockProblems :issues="issues" />
    </div>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { catalogIssues } from '@/utils/designer/catalog-issues';
import { allTags } from '@/utils/designer/designer-data';
import { itemRecord, rawItems } from '@/utils/designer/designer-catalog';
import { isRecord } from '@/utils/record';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import EffectList from './EffectList.vue';
import PrerequisiteList from './PrerequisiteList.vue';
import TalentPageField from './TalentPageField.vue';
import TalentTrackers from './TalentTrackers.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import ComboBox from '@/components/ui/ComboBox.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDraftVariables } from '@/components/blocks/designer/use-draft-variables';

// A talent's form on the Data canvas (by its place in the draft's `talents`): every field the talent schema allows but
// its name and id (those are in the drawer, `DataProperties`; it names no path: paths name their talents), its
// prerequisites, effects, trackers and page, and its problems.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();
const variables = useDraftVariables();

const talents = computed(() => (designer.draft ? rawItems(designer.draft, 'talents') : []));
const raw = computed(() => talents.value[props.index]);
const exists = computed(() => isRecord(raw.value));
const fields = computed(() => itemRecord(raw.value));
const tags = computed(() => (designer.draft ? allTags(designer.draft) : []));
const issues = computed(() => (designer.draft ? (catalogIssues(designer.draft).talents.get(props.index) ?? []) : []));

function set(field: string, value: unknown) {
    designer.setTalentField(props.index, field, value);
}
</script>
