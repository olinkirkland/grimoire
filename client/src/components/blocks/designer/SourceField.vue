<template>
    <div class="flex flex-col gap-2" data-source-field>
        <SelectInput
            :label="label"
            :hide-label="hideLabel"
            :name="`${name}-kind`"
            :options="kinds"
            :value="kind"
            @update="setKind"
        />
        <template v-if="kind === 'list'">
            <Button
                type="button"
                full-width
                aria-haspopup="dialog"
                :aria-label="listId ? `${t('Designer.PickLists.open-one')}: ${nameOf(listId)}` : undefined"
                v-tooltip="listId ? t('Designer.PickLists.open-one') : ''"
                :data-field="`${name}-list`"
                @click="picking = true"
            >
                <i class="fas fa-external-link-square-alt"></i>
                <span>{{ listId ? nameOf(listId) : t('Designer.PickLists.open-one') }}</span>
            </Button>
            <PickListsModal
                :open="picking"
                :picked="listId ? [listId] : []"
                @pick="([id]) => send(`${LIST_PREFIX}${id}`)"
                @close="picking = false"
            />
        </template>
        <RefSelect
            v-else-if="kind === 'bind'"
            :value="source"
            :options="binds"
            :name="`${name}-bind`"
            :aria-label="t('Designer.Source.bind-label')"
            :placeholder="t('Designer.Source.pick-bind')"
            @update="send($event ?? '')"
        />
    </div>
</template>

<script setup lang="ts">
import PickListsModal from '@/components/modals/PickListsModal.vue';
import Button from '@/components/ui/Button.vue';
import RefSelect from '@/components/ui/RefSelect.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { vTooltip } from '@/directives/tooltip';
import { LIST_PREFIX, PATHS_SOURCE } from '@/schema/primitives';
import { textValue } from '@/utils/block-fields';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useListNames } from './use-list-names';

// Where a block's options come from: a dropdown of the kind of source (a list, the paths, an earlier answer), then the
// list (a button with its name that opens the list picker) or the answer's bind. Emits the stored reference
// (`lists.<id>`, `paths` or a bind), '' while a kind is chosen but nothing is picked yet.
const props = defineProps<{
    label: string;
    name: string;
    value: unknown;
    binds: readonly string[];
    hideLabel?: boolean;
}>();
const emit = defineEmits<{ update: [source: string] }>();
const { t } = useI18n();
const { nameOf } = useListNames();

const KINDS = ['list', 'paths', 'bind'] as const;
type SourceKind = (typeof KINDS)[number];

function kindOf(source: string): SourceKind {
    if (!source || source.startsWith(LIST_PREFIX)) return 'list';
    return source === PATHS_SOURCE ? 'paths' : 'bind';
}

const kinds = computed(() => KINDS.map((value) => ({ value, label: t(`Designer.Source.${value}`) })));
const source = computed(() => textValue(props.value));
const listId = computed(() => (source.value.startsWith(LIST_PREFIX) ? source.value.slice(LIST_PREFIX.length) : ''));
const picking = ref(false);

// Kept apart from the value: an empty source has no kind of its own, and a bind typed by hand may read like another
// kind on the way ("paths" in "paths-taken"). A value this field didn't send (undo, a row moved or removed) sets it.
const kind = ref(kindOf(source.value));
let sent: string | null = null;
watch(source, (value) => {
    if (value !== sent) kind.value = kindOf(value);
});

function send(value: string) {
    sent = value;
    emit('update', value);
}

function setKind(value: string | undefined) {
    const next = KINDS.find((option) => option === value);
    if (!next) return;
    kind.value = next;
    send(next === 'paths' ? PATHS_SOURCE : '');
}
</script>
