<template>
    <section
        class="catalog-group flex flex-col gap-3 p-3"
        :class="{ 'catalog-group--orphans': !group.path }"
        :data-catalog-path="group.path?.id ?? ''"
    >
        <component
            :is="editing && group.path ? 'button' : 'div'"
            class="catalog-group__head flex flex-col gap-1 p-2.5"
            :class="{ 'catalog-group__head--selected': group.path && isSelected('path', group.path.index) }"
            :aria-pressed="editing && group.path ? isSelected('path', group.path.index) : undefined"
            :data-action="editing && group.path ? 'select-path' : undefined"
            @click="group.path && editing && designer.selectPath(group.path.index)"
        >
            <h3 class="catalog-group__name">
                {{
                    group.path ? group.path.name || t('Designer.Catalog.untitled-path') : t('Designer.Catalog.no-path')
                }}
            </h3>
            <span v-if="also" class="catalog-group__also">{{ t('Designer.Catalog.also', { names: also }) }}</span>
            <span v-if="!group.path" class="catalog-group__also">{{ t('Designer.Catalog.no-path-intro') }}</span>
        </component>
        <ul v-if="group.talents.length" class="flex flex-col gap-1.5">
            <li v-for="talent in group.talents" :key="talent.index">
                <component
                    :is="editing ? 'button' : 'div'"
                    class="catalog-talent flex items-center gap-2.5 px-2.5 py-2 w-full"
                    :class="{ 'catalog-talent--selected': isSelected('talent', talent.index) }"
                    :aria-pressed="editing ? isSelected('talent', talent.index) : undefined"
                    :data-catalog-talent="talent.index"
                    @click="editing && designer.selectTalent(talent.index)"
                >
                    <TalentIcon
                        :core="talent.core"
                        :label="t(talent.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                    />
                    <span class="grow">{{ talent.name || t('Designer.Catalog.untitled-talent') }}</span>
                    <span v-if="talent.page" class="catalog-talent__page" data-has-page>
                        <i class="fas fa-file-alt"></i>
                        {{ t('Designer.Catalog.has-page') }}
                    </span>
                </component>
            </li>
        </ul>
        <p v-else class="catalog-group__empty">{{ t('Designer.Catalog.no-talents') }}</p>
        <div v-if="editing && group.path">
            <Button mini data-action="add-talent" @click="designer.addTalent(group.path.id)">
                <i class="fas fa-plus"></i>
                <span>{{ t('Designer.Catalog.add-talent') }}</span>
            </Button>
        </div>
    </section>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { useDesignerStore } from '@/store/designer-store';
import type { CatalogGroup } from '@/utils/catalog-groups';
import { itemRecord } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// One path in the Paths & Talents overview (or the "No path" group): its name and other names, its talents with
// the talent or core-talent diamond, and Add talent. In Edit mode the path and each talent can be selected.
const props = defineProps<{ group: CatalogGroup; editing: boolean }>();
const { t } = useI18n();
const designer = useDesignerStore();

const also = computed(() => {
    const value = itemRecord(props.group.path?.raw).also;
    return typeof value === 'string' ? value : '';
});

function isSelected(kind: 'path' | 'talent', index: number): boolean {
    return designer.selection?.kind === kind && designer.selection.index === index;
}
</script>

<style scoped lang="scss">
.catalog-group {
    border: 1px dashed var(--surface-dark);
    border-radius: var(--radius);
}

.catalog-group--orphans {
    border-color: var(--color-gold);
}

.catalog-group__head {
    text-align: left;
    border: 2px solid transparent;
    border-radius: var(--radius);
}

button.catalog-group__head:hover,
button.catalog-group__head:focus-visible {
    background-color: var(--overlay);
    outline: none;
}

.catalog-group__head--selected,
.catalog-talent.catalog-talent--selected {
    border-color: var(--primary-dark);
    background-color: var(--primary-light);
}

.catalog-group__also,
.catalog-group__empty {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--surface-dark);
}

.catalog-talent {
    text-align: left;
    color: var(--primary-dark);
    border: 2px solid transparent;
    border-radius: var(--radius);
    background-color: var(--overlay);
}

button.catalog-talent:hover,
button.catalog-talent:focus-visible {
    border-color: var(--primary);
    outline: none;
}

.catalog-talent__page {
    font-size: 1.2rem;
    color: var(--surface-dark);

    i {
        color: inherit;
    }
}
</style>
