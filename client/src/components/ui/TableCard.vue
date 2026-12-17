<template>
    <Card class="table-card" :class="{ 'table-card--many': props.many }">
        <header v-if="title" class="table-header w-full py-1.5 px-3">
            <h2 class="mx-auto">{{ title }}</h2>
        </header>
        <ul class="w-full" :class="{ 'grid grid-cols-6 p-8 gap-0 max-md:grid-cols-2': props.many }">
            <li
                v-for="(item, index) in items"
                :key="index"
                class="w-full py-1.5 px-3 flex gap-0 overflow-hidden items-start"
                :class="props.many ? 'items-center' : 'items-stretch'"
            >
                <slot name="item" :item="item"></slot>
            </li>
        </ul>
    </Card>
</template>

<script setup lang="ts">
import Card from './Card.vue';

const props = defineProps({
    title: {
        type: String,
        required: false
    },
    items: {
        type: Array as () => unknown[],
        required: true
    },
    many: {
        type: Boolean,
        default: false
    }
});
</script>

<style scoped lang="scss">
.card {
    // Max size
    padding: 0;
    gap: 0;
}

.table-card--many > ul > li {
    background-color: unset;
}

header {
    text-align: center;
    color: var(--surface-dark);
    border-bottom: 1px dashed var(--surface-border);
}

li {
    &:nth-child(odd) {
        background-color: var(--overlay);
    }
}
</style>
