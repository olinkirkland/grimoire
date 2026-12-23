<template>
    <ListEditor
        :label="t('Designer.Effect.title')"
        name="effects"
        optional
        :hint="stats.length || lists.length ? t('Designer.Effect.hint') : t('Designer.Effect.no-targets')"
        :add-label="t('Designer.Effect.add')"
        :items="effects"
        :create="() => fresh(!stats.length && lists.length ? 'list' : 'stat')"
        @update="emit('update', $event.length ? $event : undefined)"
    >
        <template #default="{ item, set }">
            <div class="flex flex-col gap-3" data-effect>
                <SelectInput
                    :label="t('Designer.Effect.kind')"
                    name="kind"
                    :options="kinds"
                    :value="blockRecord(item).kind"
                    @update="(kind) => isKind(kind) && kind !== blockRecord(item).kind && set(fresh(kind))"
                />
                <template v-if="blockRecord(item).kind === 'list'">
                    <SelectInput
                        :label="t('Designer.Effect.list')"
                        name="list"
                        :options="lists"
                        :value="blockRecord(item).bind"
                        @update="(bind) => set(setField(item, 'bind', bind))"
                    />
                    <StringListInput
                        :label="t('Designer.Effect.entries')"
                        name="entries"
                        :add-label="t('Designer.Effect.add-entry')"
                        :value="blockRecord(item).entries"
                        @update="(entries) => set(setField(item, 'entries', entries))"
                    />
                </template>
                <template v-else>
                    <SelectInput
                        :label="t('Designer.Effect.stat')"
                        name="stat"
                        :options="stats"
                        :value="statValue(item)"
                        @update="(value) => set(withStat(item, value ?? ''))"
                    />
                    <NumberInput
                        :label="t('Designer.Effect.amount')"
                        name="amount"
                        :value="blockRecord(item).amount"
                        @update="(amount) => set(setField(item, 'amount', amount))"
                    />
                </template>
            </div>
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import ListEditor from '@/components/ui/ListEditor.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, listValue, setField, textValue, type BlockRecord } from '@/utils/block-fields';
import { listOptions, statOptions } from '@/utils/sheet-binds';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// What a path or talent adds to the answers of a character who has it: each effect picks its kind, then a stat (of
// any Stats block, as `bind.stat`) and the amount added to it, which may be negative, or a list and the entries added
// to it. Changing the kind starts the effect fresh.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [effects: unknown[] | undefined] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const effects = computed(() => listValue(props.value));
const stats = computed(() => (designer.loaded?.world ? statOptions(designer.loaded.world) : []));
const lists = computed(() => (designer.loaded?.world ? listOptions(designer.loaded.world) : []));

const KINDS = ['stat', 'list'] as const;
type Kind = (typeof KINDS)[number];
const kinds = computed(() => KINDS.map((value) => ({ value, label: t(`Designer.Effect.kinds.${value}`) })));
const isKind = (value: string | undefined): value is Kind => KINDS.some((kind) => kind === value);

/** A new effect of a kind: 1 more of the first stat, or one blank entry for the first list. */
function fresh(kind: Kind): BlockRecord {
    if (kind === 'list') return { kind, bind: lists.value[0]?.value ?? '', entries: [''] };
    return withStat({ kind, amount: 1 }, stats.value[0]?.value ?? '');
}

/** The stat an effect names, as one value (`stats.brawn`); a stat id has no dots, so the last one splits it. */
function statValue(effect: unknown): string {
    const { bind, stat } = blockRecord(effect);
    return [textValue(bind), textValue(stat)].filter(Boolean).join('.');
}

function withStat(effect: unknown, value: string): BlockRecord {
    const dot = value.lastIndexOf('.');
    return { ...blockRecord(effect), bind: value.slice(0, Math.max(dot, 0)), stat: value.slice(dot + 1) };
}
</script>
