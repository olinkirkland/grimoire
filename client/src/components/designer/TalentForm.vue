<template>
    <div class="flex flex-col gap-5" data-talent-form>
        <div class="flex items-center justify-between gap-3">
            <h3 class="talent-form__title">{{ t('Designer.Talent.title') }}</h3>
            <div class="flex items-center gap-1.5">
                <ItemActions
                    name="talent"
                    :first="index === 0"
                    :last="index === count - 1"
                    :up-label="t('Designer.Talent.up')"
                    :down-label="t('Designer.Talent.down')"
                    :remove-label="t('Designer.Talent.remove')"
                    :remove-title="t('Designer.Talent.remove-title')"
                    :remove-body="t('Designer.Talent.remove-body', { name: shownName })"
                    @move="(delta) => designer.moveTalent(index, delta)"
                    @remove="designer.removeTalent(index)"
                />
                <CloseButton @click="designer.clearSelection()" />
            </div>
        </div>
        <p v-if="!exists" class="talent-form__note" data-item-missing>{{ t('Designer.Talent.missing') }}</p>
        <form v-else class="flex flex-col gap-5" @submit.prevent>
            <TextInput
                :label="t('Designer.Talent.name')"
                name="name"
                :value="fields.name"
                @update="set('name', $event)"
            />
            <TextInput
                :label="t('Designer.Talent.id')"
                name="id"
                :hint="t('Designer.Talent.id-hint')"
                :value="fields.id"
                @update="set('id', $event)"
            />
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
                :hint="t('Designer.Field.markup-hint')"
                :value="fields.text"
                @update="set('text', $event)"
            />
            <TextInput
                :label="t('Designer.Talent.growth')"
                name="growth"
                optional
                multiline
                :hint="t('Designer.Talent.growth-hint')"
                :value="fields.growth ?? undefined"
                @update="set('growth', $event)"
            />
            <StringListInput
                :label="t('Designer.Talent.tags')"
                name="tags"
                optional
                :options="tags"
                :hint="t('Designer.Talent.tags-hint')"
                :add-label="t('Designer.Talent.add-tag')"
                :value="fields.tags"
                @update="set('tags', $event.length ? $event : undefined)"
            />
            <PrerequisiteList :index="index" :value="fields.prerequisites" @update="set('prerequisites', $event)" />
            <TalentTrackers :value="fields.trackers" @update="set('trackers', $event)" />
            <TalentPageField :index="index" />
        </form>
        <BlockProblems :issues="issues" />
    </div>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { catalogIssues } from '@/utils/catalog-issues';
import { draftTags, itemRecord, rawItemName, rawItems } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import BlockProblems from './BlockProblems.vue';
import CloseButton from './DrawerCloseButton.vue';
import ItemActions from './ItemActions.vue';
import PrerequisiteList from './PrerequisiteList.vue';
import TalentPageField from './TalentPageField.vue';
import TalentTrackers from './TalentTrackers.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';

// The drawer form of a talent (by its place in the draft's `talents`): every field the talent schema allows (it
// names no path: paths name their talents), its prerequisites and trackers, its actions (move within the world's
// talent list, remove after a confirm) and its problems.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const talents = computed(() => (designer.draft ? rawItems(designer.draft, 'talents') : []));
const count = computed(() => talents.value.length);
const raw = computed(() => talents.value[props.index]);
const exists = computed(() => typeof raw.value === 'object' && raw.value !== null && !Array.isArray(raw.value));
const fields = computed(() => itemRecord(raw.value));
const shownName = computed(() => rawItemName(raw.value) || t('Designer.Catalog.untitled-talent'));
const tags = computed(() => (designer.draft ? draftTags(designer.draft) : []));
const issues = computed(() => (designer.draft ? (catalogIssues(designer.draft).talents.get(props.index) ?? []) : []));

function set(field: string, value: unknown) {
    designer.setTalentField(props.index, field, value);
}
</script>

<style scoped lang="scss">
.talent-form__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.talent-form__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
