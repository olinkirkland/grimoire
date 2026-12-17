<template>
    <div class="crucible-view flex flex-col gap-4 w-full">
        <div class="flex flex-wrap gap-4 justify-center">
            <CrucibleCard
                v-for="(table, index) in tables"
                :key="table.ref"
                :title="table.title"
                :items="table.ids"
                :label-function="(id: string) => table.labels.get(id) ?? id"
                :model-value="rolled[index] ?? ''"
                @update:model-value="(id: string) => setWord(index, id)"
                @choose="choosing = choosing === index ? null : index"
                @copy="copyWord"
            />
        </div>
        <TableCard
            v-if="choosingTable"
            :title="choosingTable.title"
            :items="choosingTable.ids"
            :many="choosingTable.ids.length > 12"
        >
            <template #item="{ item }">
                <button type="button" class="crucible-view__pick w-full text-left" @click="pickWord(String(item))">
                    {{ choosingTable.labels.get(String(item)) ?? item }}
                </button>
            </template>
        </TableCard>
        <div v-if="words.length" class="flex flex-wrap items-center justify-center gap-3">
            <button
                v-for="(word, index) in words"
                :key="index"
                type="button"
                class="crucible-view__chip py-1 px-3"
                :class="{ 'crucible-view__chip--off': !word.on }"
                :aria-pressed="word.on"
                @click="toggleWord(index)"
            >
                {{ word.label }}
            </button>
            <Button primary :disabled="!phrase || !canWrite" @click="usePhrase">
                <i class="fas fa-arrow-down"></i>
                <span>{{ t('Create.Crucible.use', { phrase }) }}</span>
            </Button>
        </div>
        <p v-if="!canWrite" class="muted text-center">{{ t('Create.Crucible.full') }}</p>
    </div>
</template>

<script setup lang="ts">
import type { CrucibleBlock } from '@/blocks/crucible';
import { textListLimit } from '@/blocks/text-list';
import Button from '@/components/ui/Button.vue';
import CrucibleCard from '@/components/ui/CrucibleCard.vue';
import TableCard from '@/components/ui/TableCard.vue';
import { TABLE_PREFIX } from '@/schema/primitives';
import { indexBinds } from '@/schema/world-index';
import { tableLabels } from '@/utils/block-options';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields, useStringListField } from './use-field';

const props = defineProps<{ block: CrucibleBlock }>();
const { t } = useI18n();
const { world, write } = useCharacterFields();
const targetValues = useStringListField(() => props.block.target);

/** The rolled or chosen word id of each table, and whether it goes into the phrase. */
const rolled = ref<string[]>([]);
const off = ref(new Set<number>());
const choosing = ref<number | null>(null);

const tables = computed(() => {
    const current = world.value;
    if (!current) return [];
    return props.block.tables.map((tableRef) => ({
        ref: tableRef,
        title: current.tables[tableRef.slice(TABLE_PREFIX.length)]?.label ?? props.block.label ?? '',
        ...tableLabels(current, tableRef)
    }));
});
const choosingTable = computed(() => (choosing.value === null ? null : tables.value[choosing.value]));

const words = computed(() =>
    rolled.value
        .map((id, index) => ({ index, id, label: tables.value[index]?.labels.get(id) ?? id }))
        .filter((word) => word.id)
        .map((word) => ({ ...word, on: !off.value.has(word.index) }))
);
const phrase = computed(() =>
    words.value
        .filter((word) => word.on)
        .map((word) => word.label)
        .join(' ')
);

/** The block that owns the target: a text list gets the phrase in its next free slot. */
const targetList = computed(() => {
    const site = world.value ? indexBinds(world.value).get(props.block.target) : undefined;
    return site?.block.type === 'text-list' ? site.block : null;
});

const canWrite = computed(() => {
    const list = targetList.value;
    if (!list) return true;
    const filled = targetValues.value.filter((value) => value.trim() !== '').length;
    return filled < textListLimit(list);
});

function setWord(index: number, id: string) {
    const next = [...rolled.value];
    next[index] = id;
    rolled.value = next;
    const nextOff = new Set(off.value);
    nextOff.delete(index);
    off.value = nextOff;
}

function pickWord(id: string) {
    if (choosing.value === null) return;
    setWord(choosing.value, id);
    choosing.value = null;
}

function toggleWord(index: number) {
    const word = words.value[index];
    if (!word) return;
    const next = new Set(off.value);
    if (next.has(word.index)) next.delete(word.index);
    else next.add(word.index);
    off.value = next;
}

function usePhrase() {
    if (!phrase.value) return;
    const list = targetList.value;
    if (!list) return write(props.block.target, phrase.value);
    const values = [...targetValues.value];
    const empty = values.findIndex((value) => value.trim() === '');
    if (empty >= 0) values[empty] = phrase.value;
    else values.push(phrase.value);
    write(props.block.target, values);
}

async function copyWord(label: string) {
    try {
        await navigator.clipboard.writeText(label);
    } catch {
        // Clipboard access can be refused; the word is still on screen to copy by hand.
    }
}
</script>

<style scoped lang="scss">
.crucible-view__chip {
    border: 1px solid var(--primary);
    border-radius: 5px;
    background-color: var(--primary-light);
    color: var(--primary-alt);
    cursor: pointer;

    &--off {
        background: none;
        border-style: dashed;
        color: var(--surface-alt);
        text-decoration: line-through;
    }
}

.crucible-view__pick {
    background: none;
    border: none;
    cursor: pointer;
    font-style: italic;

    &:hover {
        color: var(--primary-alt);
    }
}
</style>
