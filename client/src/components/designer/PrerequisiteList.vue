<template>
    <ListEditor
        :label="t('Designer.Prerequisite.title')"
        name="prerequisites"
        :hint="t('Designer.Prerequisite.hint')"
        :add-label="t('Designer.Prerequisite.add')"
        :items="rules"
        :create="() => withRuleKind({}, 'path', options.path[0] ?? '')"
        @update="emit('update', $event.length ? $event : undefined)"
    >
        <template #default="{ item, set }">
            <div class="flex flex-col gap-3" data-prerequisite>
                <SelectInput
                    :label="t('Designer.Prerequisite.kind')"
                    name="kind"
                    :options="kinds"
                    :value="itemRecord(item).kind"
                    @update="(kind) => isKind(kind) && set(withRuleKind(item, kind))"
                />
                <RefInput
                    v-if="ruleKind(item)"
                    :label="t(`Designer.Prerequisite.kinds.${ruleKind(item)}`)"
                    name="target"
                    :options="options[ruleKind(item) ?? 'path']"
                    :value="itemRecord(item)[ruleKind(item) ?? 'path']"
                    @update="(target) => set(setField(item, ruleKind(item) ?? 'path', target ?? ''))"
                />
                <CheckboxInput
                    :label="t('Designer.Prerequisite.not')"
                    name="not"
                    :value="itemRecord(item).not"
                    @update="(not) => set(setField(item, 'not', not))"
                />
                <TextInput
                    :label="t('Designer.Prerequisite.message')"
                    name="message"
                    optional
                    :placeholder="generated(item)"
                    :hint="
                        seen(item)
                            ? t('Designer.Prerequisite.players-see', { message: seen(item) })
                            : t('Designer.Prerequisite.no-message')
                    "
                    :value="itemRecord(item).message"
                    @update="(message) => set(setField(item, 'message', message))"
                />
            </div>
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import { prerequisiteSchema } from '@/schema/world';
import { useDesignerStore } from '@/store/designer-store';
import { listValue, setField } from '@/utils/block-fields';
import {
    draftTags,
    itemIds,
    itemRecord,
    rawItemId,
    rawItemName,
    rawItems,
    RULE_KINDS,
    ruleKind,
    withRuleKind,
    type RuleKind
} from '@/utils/designer/designer-catalog';
import { generatedRuleMessage } from '@/utils/character/prerequisite-message';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import ListEditor from '@/components/ui/ListEditor.vue';
import RefInput from '@/components/ui/RefInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';

// A talent's prerequisites: each rule picks a kind (path, talent or tag), its target from what the draft has
// (with "Other…" for one not written yet), whether it is turned around, and an optional message. With no message
// of its own, the placeholder shows the one the player's own generator makes; the hint shows what players get.
const props = defineProps<{ index: number; value: unknown }>();
const emit = defineEmits<{ update: [rules: unknown[] | undefined] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const rules = computed(() => listValue(props.value));
const kinds = computed(() => RULE_KINDS.map((value) => ({ value, label: t(`Designer.Prerequisite.kinds.${value}`) })));
const isKind = (value: string | undefined): value is RuleKind => RULE_KINDS.some((kind) => kind === value);

/** What each kind's target can be: the draft's paths, its other talents and the tags its paths and talents give. */
const options = computed((): Record<RuleKind, string[]> => {
    const draft = designer.draft;
    if (!draft) return { path: [], talent: [], tag: [] };
    const own = rawItemId(rawItems(draft, 'talents')[props.index]);
    return {
        path: itemIds(draft, 'paths'),
        talent: itemIds(draft, 'talents').filter((id) => id !== own),
        tag: draftTags(draft)
    };
});

function nameIn(key: 'paths' | 'talents', id: string): string {
    const item = designer.draft ? rawItems(designer.draft, key).find((entry) => rawItemId(entry) === id) : undefined;
    return rawItemName(item) || id;
}

/** The message players would get from the rule without its own, or '' while the rule is incomplete. */
function generated(rule: unknown): string {
    const parsed = prerequisiteSchema.safeParse(setField(rule, 'message', undefined));
    if (!parsed.success) return '';
    const names = { path: (id: string) => nameIn('paths', id), talent: (id: string) => nameIn('talents', id) };
    return generatedRuleMessage(parsed.data, names, t);
}

/** What players see: the rule's own message when it has one, else the generated one. */
function seen(rule: unknown): string {
    const own = itemRecord(rule).message;
    return typeof own === 'string' && own.trim() ? own.trim() : generated(rule);
}
</script>
