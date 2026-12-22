<template>
    <div class="pick-reject flex flex-col gap-3 w-full">
        <Card inset>
            <ul class="pick-reject__items grid gap-x-2 w-full">
                <li v-for="item in items" :key="item.id" class="min-w-0">
                    <button
                        type="button"
                        class="pick-reject__item flex items-center gap-3 w-full py-1 px-2"
                        :data-state="stateOf(item.id)"
                        :aria-label="`${item.label}: ${stateLabel(item.id)}`"
                        @click="cycle(item.id)"
                    >
                        <i class="pick-reject__mark" :class="iconOf(item.id)" aria-hidden="true"></i>
                        <span class="pick-reject__label min-w-0">{{ item.label }}</span>
                    </button>
                </li>
            </ul>
        </Card>
        <p class="pick-reject__tally muted flex flex-wrap gap-4">
            <span>
                <i class="fas fa-circle" aria-hidden="true"></i> {{ plusLabel }} {{ plus.length }}/{{ plusMax }}
            </span>
            <span v-if="minusMax > 0">
                <i class="fas fa-ban" aria-hidden="true"></i> {{ minusLabel }} {{ minus.length }}/{{ minusMax }}
            </span>
        </p>
    </div>
</template>

<script setup lang="ts">
import Card from './Card.vue';

// "Pick and Reject" (ported from the legacy pick list): an inset grid of italic options, each with a small circle that
// is empty, filled when picked or crossed when rejected. Each click moves an item along: none → picked → rejected →
// none, skipping a side that is full. A muted tally under the grid counts each side.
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
// The columns follow the list's own width, not the viewport: as many as fit (three in a full-width view), each at least
// 11rem wide. Long labels wrap instead of being cut off.
.pick-reject__items {
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
}

.pick-reject__item {
    background: none;
    border: none;
    border-radius: var(--radius);
    color: var(--ink);
    cursor: pointer;
    font-style: italic;
    text-align: left;

    &:hover {
        background-color: var(--pick-fill-hover);
    }

    // `--text` colors the mark and the label (the universal rule in styles.scss)
    &[data-state='plus'] {
        --text: var(--pick-plus);
    }

    &[data-state='minus'] {
        --text: var(--pick-minus);

        .pick-reject__label {
            text-decoration: var(--pick-minus-line);
        }
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.1rem;
    }
}

.pick-reject__mark {
    flex-shrink: 0;
    font-size: 1.1rem;
    font-style: normal;
}

.pick-reject__label {
    overflow-wrap: anywhere;
}

.pick-reject__tally {
    font-size: 1.2rem;

    i {
        font-size: 1rem;
    }
}
</style>
