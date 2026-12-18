<template>
    <div class="catalog flex flex-col gap-6 mx-auto w-full" data-catalog>
        <div class="flex flex-col gap-1.5">
            <h2>{{ t('Designer.Catalog.title') }}</h2>
            <p class="catalog__note">
                {{ t(editing ? 'Designer.Catalog.intro' : 'Designer.Catalog.read-only') }}
            </p>
        </div>
        <p v-if="!groups.some((group) => group.path)" class="catalog__note" data-catalog-empty>
            {{ t('Designer.Catalog.no-paths') }}
        </p>
        <CatalogGroup v-for="group in groups" :key="group.path?.index ?? 'none'" :group="group" :editing="editing" />
        <div v-if="editing" class="flex justify-center">
            <Button mini data-action="add-path" @click="designer.addPath()">
                <i class="fas fa-plus"></i>
                <span>{{ t('Designer.Catalog.add-path') }}</span>
            </Button>
        </div>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import { useDesignerStore } from '@/store/designer-store';
import { catalogGroups } from '@/utils/catalog-groups';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CatalogGroup from './CatalogGroup.vue';

// Paths & Talents on the canvas: every path of the draft with its talents (core first), then the talents whose
// path is missing, under "No path". Edit mode selects a path or talent for the drawer and adds paths and talents;
// Test mode shows the same overview read-only.
const { t } = useI18n();
const designer = useDesignerStore();

const editing = computed(() => designer.mode === 'edit');
const groups = computed(() => (designer.draft ? catalogGroups(designer.draft) : []));
</script>

<style scoped lang="scss">
.catalog {
    max-width: 96rem;
}

.catalog__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
