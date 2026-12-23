<template>
    <div v-if="issues.length" class="block-problems flex flex-col gap-2 p-3" data-block-problems>
        <p class="block-problems__title flex items-center gap-2">
            <i class="fas fa-exclamation-triangle"></i>
            <span>{{ t('Designer.Drawer.problems', issues.length) }}</span>
        </p>
        <ul class="flex flex-col gap-1">
            <li v-for="(issue, index) in issues" :key="index" class="block-problems__item" data-block-problem>
                <code v-if="issue.path">{{ issue.path }}</code>
                {{ issue.message }}
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { BlockIssue } from '@/utils/block-fields';
import { useI18n } from 'vue-i18n';

// Problems listed under a form in the drawer: a block's own (links to the rest of the world are in the top bar's
// Problems), or a path's or talent's, each with its key path inside the item.
defineProps<{ issues: readonly BlockIssue[] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.block-problems {
    font-size: 1.3rem;
    background-color: var(--overlay);
    border-left: 3px solid var(--color-gold);
    border-radius: var(--radius);
}

.block-problems__title {
    font-weight: bold;
    color: var(--color-gold);

    i {
        color: inherit;
    }

    span {
        color: var(--text);
    }
}

.block-problems__item code {
    font-family: monospace;
    color: var(--primary-dark);
}
</style>
