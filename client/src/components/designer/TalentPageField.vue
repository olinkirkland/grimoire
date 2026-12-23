<template>
    <FieldShell :label="t('Designer.Talent.page-section')" :hint="t('Designer.Talent.page-hint')">
        <p class="talent-page-field__status secondary" data-talent-page-status>
            {{ page ? t('Designer.Talent.page-blocks', { count: blocks }, blocks) : t('Designer.Talent.page-none') }}
        </p>
        <div>
            <Button v-if="page" full-width data-action="edit-page" @click="designer.selectTalentPage(index)">
                <i class="fas fa-file-alt"></i>
                <span>{{ t('Designer.Talent.edit-page') }}</span>
            </Button>
            <Button v-else full-width data-action="add-page" @click="designer.startTalentPage(index)">
                <i class="fas fa-plus"></i>
                <span>{{ t('Designer.Talent.add-page') }}</span>
            </Button>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useDesignerStore } from '@/store/designer-store';
import { hasTalentPage, rawItems } from '@/utils/designer/designer-catalog';
import { ownerBlocks } from '@/utils/designer/designer-draft';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import FieldShell from '@/components/ui/FieldShell.vue';

// A talent's page in its form: how many blocks it has, with Edit page (shows it on the canvas), or Add a page.
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const page = computed(() => !!designer.draft && hasTalentPage(rawItems(designer.draft, 'talents')[props.index]));
const blocks = computed(() =>
    designer.draft ? ownerBlocks(designer.draft, { kind: 'talent', index: props.index }).length : 0
);
</script>

<style scoped lang="scss">
.talent-page-field__status {
    color: var(--surface-dark);
}
</style>
