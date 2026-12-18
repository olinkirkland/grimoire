<template>
    <ListEditor
        :label="t('Designer.Talent.trackers')"
        name="trackers"
        optional
        :hint="t('Designer.Talent.trackers-hint')"
        :add-label="t('Designer.Talent.add-tracker')"
        :items="trackers"
        :create="create"
        @update="emit('update', $event.length ? $event : undefined)"
    >
        <template #default="{ item, set }">
            <TrackerForm :block="item" @update="set" />
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import TrackerForm from '@/components/blocks/designer/TrackerForm.vue';
import { useDesignerStore } from '@/store/designer-store';
import { draftRefs, listValue } from '@/utils/block-fields';
import { defaultBlock } from '@/utils/block-defaults';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ListEditor from '@/components/ui/ListEditor.vue';

// A talent's trackers (shown on the sheet): each one edited with the tracker block's own designer form; Add
// appends the palette's default tracker.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [trackers: unknown[] | undefined] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const trackers = computed(() => listValue(props.value));

function create(): unknown {
    return defaultBlock('tracker', draftRefs(designer.draft));
}
</script>
