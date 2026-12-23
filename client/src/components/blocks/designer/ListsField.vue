<template>
    <FieldShell :label="label" :hint="hint">
        <div ref="field" class="flex flex-col gap-3">
            <ChipList
                :chips="chips"
                :remove-label="t('Designer.Suggestion.remove-list')"
                @remove="remove"
                @move="(from, to) => emit('update', moveValue(ids, from, to))"
            />
            <Button
                type="button"
                full-width
                aria-haspopup="dialog"
                :aria-label="`${t('Designer.PickLists.open')}: ${label}`"
                :data-field="name"
                @click="picking = true"
            >
                <i class="fas fa-external-link-square-alt"></i>
                <span>{{ t('Designer.PickLists.open') }}</span>
            </Button>
        </div>
        <PickListsModal
            multiple
            :open="picking"
            :picked="ids"
            @pick="emit('update', $event)"
            @close="picking = false"
        />
    </FieldShell>
</template>

<script setup lang="ts">
import PickListsModal from '@/components/modals/PickListsModal.vue';
import Button from '@/components/ui/Button.vue';
import ChipList from '@/components/ui/ChipList.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import { removeAt } from '@/utils/array';
import { stringsValue } from '@/utils/block-fields';
import { moveValue } from '@/utils/ui/combo-box';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useListNames } from './use-list-names';

// Several of the draft's lists, stored by id: chips with the lists' names, their ids in a tooltip (× removes, dragging
// reorders), and a button that opens the list picker. An id the draft doesn't have shows as missing and can be removed.
const props = defineProps<{ label: string; name: string; value: unknown; hint?: string }>();
const emit = defineEmits<{ update: [ids: string[]] }>();
const { t } = useI18n();
const { nameOf } = useListNames();

const picking = ref(false);
const field = ref<HTMLElement | null>(null);
const ids = computed(() => stringsValue(props.value).filter(Boolean));
const chips = computed(() => ids.value.map((id) => ({ value: id, label: nameOf(id), tooltip: id })));

/** The clicked × goes with its chip, so focus moves to the button. */
function remove(index: number) {
    emit('update', removeAt(ids.value, index));
    field.value?.querySelector<HTMLElement>('[data-field]')?.focus();
}
</script>
