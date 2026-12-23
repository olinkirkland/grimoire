<template>
    <Card class="creation-done">
        <h3 class="mb-1.5">{{ t('Create.Done.title') }}</h3>
        <p>{{ t('Create.Done.body') }}</p>
        <template v-if="open.length">
            <p>{{ t('Create.Done.missing') }}</p>
            <ul class="flex flex-col gap-1">
                <li v-for="item in open" :key="`${item.entry.kind}-${item.entry.id}`">
                    <router-link :to="entryLocation(item.entry)" class="creation-done__link">
                        {{ item.entry.label }}
                    </router-link>
                    —
                    <span v-for="(need, index) in item.missing" :key="need.kind">
                        <template v-if="index">, </template>
                        {{ t(`Create.Missing.${need.kind}`, { count: need.count }, need.count) }}
                    </span>
                </li>
            </ul>
        </template>
        <p v-else><i class="fas fa-check"></i> {{ t('Create.Done.complete') }}</p>
    </Card>
</template>

<script setup lang="ts">
import Card from '@/components/ui/Card.vue';
import type { Missing } from '@/utils/character/missing-picks';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { entryLocation, type CreationEntry } from './creation-entries';

// The end of the flow: what is still open, with links back. The page's nav opens the sheet.
const props = defineProps<{ entries: CreationEntry[]; missing: Missing[][] }>();
const { t } = useI18n();

const open = computed(() =>
    props.entries
        .map((entry, index) => ({ entry, missing: props.missing[index] ?? [] }))
        .filter((item) => item.missing.length > 0)
);
</script>

<style scoped lang="scss">
.creation-done__link {
    color: var(--primary-dark);
}
</style>
