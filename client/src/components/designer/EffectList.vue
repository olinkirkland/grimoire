<template>
    <ListEditor
        :label="t('Designer.Effect.title')"
        name="effects"
        optional
        :hint="stats.length ? t('Designer.Effect.hint') : t('Designer.Effect.no-stats')"
        :add-label="t('Designer.Effect.add')"
        :items="effects"
        :create="() => withStat({ kind: 'stat', amount: 1 }, stats[0]?.value ?? '')"
        @update="emit('update', $event.length ? $event : undefined)"
    >
        <template #default="{ item, set }">
            <div class="flex flex-col gap-3" data-effect>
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
            </div>
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import ListEditor from '@/components/ui/ListEditor.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, listValue, setField, textValue, type BlockRecord } from '@/utils/block-fields';
import { statOptions } from '@/utils/sheet-binds';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// What a path or talent adds to the answers of a character who has it: each effect picks a stat (of any Stats
// block, as `bind.stat`) and the amount added to it, which may be negative.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [effects: unknown[] | undefined] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const effects = computed(() => listValue(props.value));
const stats = computed(() => (designer.loaded?.world ? statOptions(designer.loaded.world) : []));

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
