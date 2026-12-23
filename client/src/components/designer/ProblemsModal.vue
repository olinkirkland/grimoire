<template>
    <Modal
        :open="open"
        :title="t('Designer.Problems.title')"
        class="problems-modal"
        data-problems
        @close="emit('close')"
    >
        <p v-if="!problems.length">{{ t('Designer.Problems.none') }}</p>
        <template v-else>
            <EmptyMessage>{{ t('Designer.Problems.intro') }}</EmptyMessage>
            <ul class="problems-modal__list flex flex-col overflow-y-auto">
                <li
                    v-for="(problem, index) in problems"
                    :key="index"
                    class="flex items-center gap-3 p-2.5"
                    data-problem
                >
                    <div class="flex flex-col grow min-w-0">
                        <small
                            ><code class="problems-modal__path">{{
                                problem.path || t('Designer.Problems.root')
                            }}</code></small
                        >
                        <span>{{ problem.message }}</span>
                    </div>
                    <Button
                        v-if="problemTarget(problem.path)"
                        icon
                        data-action="go-to-problem"
                        v-tooltip="t('Designer.Problems.go-to')"
                        :aria-label="t('Designer.Problems.go-to')"
                        @click="goTo(problem.path)"
                    >
                        <i class="fas fa-arrow-right"></i>
                    </Button>
                </li>
            </ul>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import EmptyMessage from '@/components/ui/EmptyMessage.vue';
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import type { ValidationError } from '@/schema';
import { useDesignerStore } from '@/store/designer-store';
import { problemTarget } from '@/utils/problem-target';
import { useI18n } from 'vue-i18n';

// The draft's problems, from the strict check: where each one is and what is wrong. A world with problems
// still opens, runs leniently and saves.
defineProps<{ open: boolean; problems: readonly ValidationError[] }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
const designer = useDesignerStore();

/** Closes the dialog and selects what the problem is about. */
function goTo(path: string) {
    const target = problemTarget(path);
    if (!target) return;
    emit('close');
    if (target.kind === 'step') {
        designer.selectStep(target.index);
        if (target.block !== null) designer.selectBlock(target.block);
    } else if (target.kind === 'sheet-page') {
        designer.selectSheetPage(target.index);
    } else if (target.kind === 'sheet-box') {
        designer.selectBox(target.page, target.box);
    } else if (target.kind === 'talent-page') {
        designer.selectTalentPage(target.index);
        designer.selectBlock(target.block);
    } else {
        designer.selectCatalog();
        if (target.kind === 'path') designer.selectPath(target.index);
        else if (target.kind === 'talent') designer.selectTalent(target.index);
        else designer.selectList(target.id);
    }
}
</script>

<style scoped lang="scss">
.problems-modal__list {
    max-height: 40vh;
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);

    li + li {
        border-top: 1px solid var(--surface-border);
    }
}

.problems-modal__path {
    font-family: monospace;
    color: var(--primary-dark);
}
</style>
