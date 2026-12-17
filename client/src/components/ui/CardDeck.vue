<template>
    <section ref="deck" class="card-deck w-full" :aria-label="t('HomeDeck.label')">
        <div
            class="frame mx-auto flex flex-col gap-6"
            :class="{ 'frame--paged': paged }"
            :style="{ '--per-page': paged ? perPage : 0 }"
        >
            <div class="viewport w-full" @focusin="onFocusIn">
                <ul
                    ref="track"
                    class="track flex gap-8 max-md:flex-col max-md:items-center"
                    :class="{ 'justify-center': !paged }"
                    :style="{ '--first': first }"
                >
                    <li v-for="summary in summaries" :key="summary.id" class="slot flex-none">
                        <CharacterCard
                            :summary="summary"
                            @open="emit('open', $event)"
                            @delete="emit('delete', $event)"
                        />
                    </li>
                    <li class="slot flex-none">
                        <NewCharacterCard :world-name="worldName" @create="emit('create')" />
                    </li>
                </ul>
            </div>
            <nav v-if="paged" class="pager flex items-center justify-between max-md:hidden">
                <Button square :disabled="page === 0" :aria-label="t('HomeDeck.previous')" @click="goTo(page - 1)">
                    <i class="fas fa-chevron-left"></i>
                </Button>
                <div class="flex items-center gap-3">
                    <button
                        v-for="index in pageCount"
                        :key="index"
                        class="dot"
                        :class="{ 'dot--active': index - 1 === page }"
                        :aria-label="t('HomeDeck.page', { page: index, count: pageCount })"
                        :aria-current="index - 1 === page ? 'page' : undefined"
                        @click="goTo(index - 1)"
                    ></button>
                </div>
                <Button
                    square
                    :disabled="page === pageCount - 1"
                    :aria-label="t('HomeDeck.next')"
                    @click="goTo(page + 1)"
                >
                    <i class="fas fa-chevron-right"></i>
                </Button>
            </nav>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import type { CharacterSummary } from '@/utils/character-summary';
import CharacterCard from './CharacterCard.vue';
import NewCharacterCard from './NewCharacterCard.vue';

const props = defineProps<{ summaries: CharacterSummary[]; worldName?: string }>();
const emit = defineEmits<{ open: [id: string]; delete: [id: string]; create: [] }>();
const { t } = useI18n();

const deck = ref<HTMLElement | null>(null);
const track = ref<HTMLElement | null>(null);

// How many cards fit side by side; measured from the layout, so every card counts until it is measured.
const perPage = ref(Number.POSITIVE_INFINITY);
const page = ref(0);

const total = computed(() => props.summaries.length + 1); // + the New Character card
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)));
const paged = computed(() => pageCount.value > 1);
// Index of the first card shown; the last page is pulled back so it is always full.
const first = computed(() => (paged.value ? Math.min(page.value * perPage.value, total.value - perPage.value) : 0));

function goTo(next: number) {
    page.value = Math.min(Math.max(next, 0), pageCount.value - 1);
}

function measure() {
    const slot = track.value?.firstElementChild as HTMLElement | null | undefined;
    if (!deck.value || !track.value || !slot) return;
    const cardWidth = slot.offsetWidth;
    if (!cardWidth) return;
    const gap = parseFloat(getComputedStyle(track.value).columnGap) || 0;
    perPage.value = Math.max(1, Math.floor((deck.value.clientWidth + gap) / (cardWidth + gap)));
}

// Keyboard users tabbing into a card that is off to the side bring its page into view.
function onFocusIn(event: FocusEvent) {
    if (!paged.value || !track.value) return;
    const slots = Array.from(track.value.children);
    const index = slots.findIndex((slot) => slot.contains(event.target as Node));
    if (index >= 0 && (index < first.value || index >= first.value + perPage.value)) {
        goTo(Math.floor(index / perPage.value));
    }
}

watch(pageCount, () => goTo(page.value));

let observer: ResizeObserver | undefined;
onMounted(() => {
    measure();
    if (typeof ResizeObserver !== 'undefined' && deck.value) {
        observer = new ResizeObserver(measure);
        observer.observe(deck.value);
    } else {
        window.addEventListener('resize', measure);
    }
});
onBeforeUnmount(() => {
    observer?.disconnect();
    window.removeEventListener('resize', measure);
});
</script>

<style scoped lang="scss">
.viewport {
    // clip (not hidden) so focusing an off-page card can't scroll the viewport behind our transform;
    // the clip margin keeps the card shadows
    overflow-x: clip;
    overflow-clip-margin: 0.6rem;
}

// When paged, the frame is exactly as wide as the cards that fit, so no card peeks in cut off
@media (min-width: 768px) {
    .frame--paged {
        width: calc(var(--per-page) * 24rem + (var(--per-page) - 1) * 2rem);
    }
}

.slot {
    width: 24rem;
}

@media (min-width: 768px) {
    .track {
        transform: translateX(calc(var(--first) * -1 * (24rem + 2rem)));
        transition: transform 0.3s ease-in-out;
    }
}

@media (max-width: 767.98px) {
    .slot {
        width: 100%;
        max-width: 36rem;
    }
}

.dot {
    width: 1rem;
    height: 1rem;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--primary-alt);
    background-color: transparent;
    cursor: pointer;

    &--active {
        background-color: var(--primary-alt);
    }
}

@media (prefers-reduced-motion: reduce) {
    .track {
        transition: none;
    }
}
</style>
