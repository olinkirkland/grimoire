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
            <p class="problems-modal__intro">{{ t('Designer.Problems.intro') }}</p>
            <ul class="problems-modal__list flex flex-col overflow-y-auto">
                <li v-for="(problem, index) in problems" :key="index" class="flex flex-col p-2.5" data-problem>
                    <code class="problems-modal__path">{{ problem.path || t('Designer.Problems.root') }}</code>
                    <span>{{ problem.message }}</span>
                </li>
            </ul>
        </template>
        <template #actions>
            <Button mini data-action="close-problems" @click="emit('close')">{{ t('Designer.close') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import type { ValidationError } from '@/schema';
import { useI18n } from 'vue-i18n';

// The draft's problems, from the strict check: where each one is and what is wrong. A world with problems
// still opens, runs leniently and saves.
defineProps<{ open: boolean; problems: readonly ValidationError[] }>();
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.problems-modal__intro {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}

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
    font-size: 1.2rem;
    color: var(--primary-dark);
}
</style>
