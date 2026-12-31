<template>
    <div class="flex flex-col gap-5" data-path-form>
        <form v-if="exists" class="flex flex-col gap-8" @submit.prevent>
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
                markdown
                :variables="variables"
                :value="fields.description"
                @update="set('description', $event)"
            />
            <div class="flex flex-col gap-1.5" data-core-talent>
                <CheckboxInput
                    :label="t('Designer.Path.core-talent')"
                    name="coreTalentOn"
                    :value="coreOn"
                    @update="toggleCore($event === true)"
                />
                <RefSelect
                    name="coreTalent"
                    :aria-label="t('Designer.Path.core-talent')"
                    :options="coreTalents"
                    :value="fields.coreTalent"
                    :disabled="!coreOn"
                    no-none
                    :placeholder="t('Designer.Path.pick-core-talent')"
                    @update="set('coreTalent', $event ?? '')"
                />
            </div>
            <StringListInput
                :label="t('Designer.Path.talents')"
                name="talents"
                :options="otherTalents"
                :hint="t('Designer.Path.talents-hint')"
                :add-label="t('Designer.Path.add-talent')"
                :value="fields.talents"
                @update="set('talents', $event.length ? $event : undefined)"
            />
            <ComboBox
                :label="t('Designer.Path.tags')"
                name="tags"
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
            <EffectList :value="fields.effects" @update="set('effects', $event)" />
        </form>
        <BlockProblems :issues="issues" />
    </div>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { catalogIssues } from '@/utils/designer/catalog-issues';
import { allTags } from '@/utils/designer/designer-data';
import { itemRecord, rawItems, talentIdsByCore } from '@/utils/designer/designer-catalog';
import { isRecord } from '@/utils/record';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import EffectList from './EffectList.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import RefSelect from '@/components/ui/RefSelect.vue';
import ComboBox from '@/components/ui/ComboBox.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDraftVariables } from '@/components/blocks/designer/use-draft-variables';

// A path's form on the Data canvas (by its place in the draft's `paths`): every field the path schema allows but its
// name and id (those are in the drawer, `DataProperties`), its core talent (optional) picked from the core talents,
// its other talents from the rest, its effects, and its problems.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();
const variables = useDraftVariables();

const paths = computed(() => (designer.draft ? rawItems(designer.draft, 'paths') : []));
const raw = computed(() => paths.value[props.index]);
const exists = computed(() => isRecord(raw.value));
const fields = computed(() => itemRecord(raw.value));
const tags = computed(() => (designer.draft ? allTags(designer.draft) : []));
const issues = computed(() => (designer.draft ? (catalogIssues(designer.draft).paths.get(props.index) ?? []) : []));

const coreTalents = computed(() => (designer.draft ? talentIdsByCore(designer.draft, true) : []));
const otherTalents = computed(() => (designer.draft ? talentIdsByCore(designer.draft, false) : []));

// The core talent is optional: the box is ticked while the path names one. Ticked with nothing picked yet, it is
// local to the form (the draft has no key until a talent is picked); the draft changing from outside (undo, redo,
// another path) sets it again. A stored value that is broken still reads as ticked.
const coreOn = ref(fields.value.coreTalent !== undefined);
watch([() => props.index, () => fields.value.coreTalent], () => {
    coreOn.value = fields.value.coreTalent !== undefined;
});

function toggleCore(on: boolean) {
    coreOn.value = on;
    if (!on && fields.value.coreTalent !== undefined) set('coreTalent', undefined);
}

function set(field: string, value: unknown) {
    designer.setPathField(props.index, field, value);
}
</script>
