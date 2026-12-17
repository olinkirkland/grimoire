<template>
    <div class="plus-minus flex flex-col gap-3 w-full">
        <div class="flex flex-wrap gap-4">
            <p class="plus-minus__tally">
                <i class="fas fa-circle"></i> {{ plusLabel }} <strong>{{ plus.length }}/{{ plusMax }}</strong>
            </p>
            <p v-if="minusMax > 0" class="plus-minus__tally">
                <i class="fas fa-ban"></i> {{ minusLabel }} <strong>{{ minus.length }}/{{ minusMax }}</strong>
            </p>
        </div>
        <Card inset>
            <ul class="plus-minus__items grid w-full">
                <li v-for="item in items" :key="item.id">
                    <button
                        type="button"
                        class="plus-minus__item w-full flex items-center gap-3 py-1.5 px-3"
                        :class="`plus-minus__item--${stateOf(item.id)}`"
                        :aria-label="`${item.label}: ${stateLabel(item.id)}`"
                        @click="cycle(item.id)"
                    >
                        <i :class="iconOf(item.id)" aria-hidden="true"></i>
                        <span class="overflow-hidden">{{ item.label }}</span>
                    </button>
                </li>
            </ul>
        </Card>
    </div>
</template>

<script setup lang="ts">
import Card from './Card.vue';

// Pick some items "you are" and some "you aren't" from one list. Each click moves an item along:
// none → plus → minus → none, skipping a side that is full.
const props = defineProps<{
    items: { id: string; label: string }[];
    plus: string[];
    minus: string[];
    plusMax: number;
    minusMax: number;
    plusLabel: string;
    minusLabel: string;
    /** Screen-reader name of an item that is in neither list. */
    noneLabel: string;
}>();

const emit = defineEmits<{
    change: [value: { plus: string[]; minus: string[] }];
}>();

type ItemState = 'plus' | 'minus' | 'none';

function stateOf(id: string): ItemState {
    if (props.plus.includes(id)) return 'plus';
    return props.minus.includes(id) ? 'minus' : 'none';
}

function stateLabel(id: string): string {
    const state = stateOf(id);
    if (state === 'plus') return props.plusLabel;
    return state === 'minus' ? props.minusLabel : props.noneLabel;
}

function iconOf(id: string): string {
    const state = stateOf(id);
    if (state === 'plus') return 'fas fa-circle';
    return state === 'minus' ? 'fas fa-ban' : 'far fa-circle';
}

function cycle(id: string) {
    const plus = props.plus.filter((item) => item !== id);
    const minus = props.minus.filter((item) => item !== id);
    const state = stateOf(id);
    const plusFree = plus.length < props.plusMax;
    const minusFree = minus.length < props.minusMax;
    if (state === 'none' && plusFree) plus.push(id);
    else if (state !== 'minus' && minusFree) minus.push(id);
    emit('change', { plus, minus });
}
</script>

<style scoped lang="scss">
.plus-minus__items {
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
}

.plus-minus__item {
    background: none;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-style: italic;
    text-align: left;

    &:hover {
        background-color: var(--background);
    }

    &--plus {
        color: var(--primary-dark);
        font-weight: bold;
    }

    &--minus span {
        text-decoration: line-through;
        opacity: 0.7;
    }

    > span {
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}

.plus-minus__tally strong {
    color: var(--primary-dark);
}
</style>
