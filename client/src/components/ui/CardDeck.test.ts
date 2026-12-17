import i18n from '@/i18n/locale';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import CardDeck from './CardDeck.vue';
import type { CharacterSummary } from '@/utils/character-summary';

// jsdom has no layout: give every card slot a width and the viewport a configurable width.
const CARD_WIDTH = 240;
let viewportWidth = 1200;
const originals = {
    offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
    clientWidth: Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')
};

beforeEach(() => {
    viewportWidth = 1200;
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
        configurable: true,
        get(this: HTMLElement) {
            return this.classList.contains('slot') ? CARD_WIDTH : 0;
        }
    });
    Object.defineProperty(Element.prototype, 'clientWidth', {
        configurable: true,
        get(this: Element) {
            return this.classList.contains('card-deck') ? viewportWidth : 0;
        }
    });
});

afterEach(() => {
    if (originals.offsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originals.offsetWidth);
    if (originals.clientWidth) Object.defineProperty(Element.prototype, 'clientWidth', originals.clientWidth);
});

function summaries(count: number): CharacterSummary[] {
    return Array.from({ length: count }, (_, i) => ({
        id: `c${i + 1}`,
        badge: `${i + 1} • The Fighter`,
        name: `Hero ${i + 1}`,
        subtitle: 'Human • Fighter',
        wises: ['ironwork'],
        chips: ['Blunt']
    }));
}

async function mountDeck(count: number) {
    const events = { open: [] as string[], deleted: [] as string[], create: 0 };
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp({
        render: () =>
            h(CardDeck, {
                summaries: summaries(count),
                onOpen: (id: string) => events.open.push(id),
                onDelete: (id: string) => events.deleted.push(id),
                onCreate: () => events.create++
            })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    const track = () => root.querySelector<HTMLElement>('.track');
    const dots = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.dot'));
    const first = () => track()?.style.getPropertyValue('--first');
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, events, track, dots, first, unmount };
}

describe('CardDeck', () => {
    it('with no characters shows only the New Character card, centred, without a pager', async () => {
        const deck = await mountDeck(0);
        expect(deck.root.querySelectorAll('.slot')).toHaveLength(1);
        expect(deck.root.querySelector('.new-card')).not.toBeNull();
        expect(deck.track()?.classList.contains('justify-center')).toBe(true);
        expect(deck.root.querySelector('.pager')).toBeNull();

        deck.root.querySelector<HTMLButtonElement>('.new-card button')?.click();
        expect(deck.events.create).toBe(1);
        deck.unmount();
    });

    it('with one character shows it before the New Character card, without a pager', async () => {
        const deck = await mountDeck(1);
        const slots = deck.root.querySelectorAll('.slot');
        expect(slots).toHaveLength(2);
        expect(slots[0].querySelector('.character-card')).not.toBeNull();
        expect(slots[1].querySelector('.new-card')).not.toBeNull();
        expect(deck.root.querySelector('.pager')).toBeNull();

        slots[0].querySelector<HTMLButtonElement>('.mt-auto button')?.click();
        expect(deck.events.open).toEqual(['c1']);
        slots[0].querySelector<HTMLButtonElement>('.trash')?.click();
        await nextTick();
        slots[0].querySelectorAll<HTMLButtonElement>('.confirm button')[1].click();
        expect(deck.events.deleted).toEqual(['c1']);
        deck.unmount();
    });

    it('with more cards than fit pages through them with arrows and dots', async () => {
        const deck = await mountDeck(5); // 6 cards, 5 fit in 1200px
        expect(deck.root.querySelector('.pager')).not.toBeNull();
        expect(deck.dots()).toHaveLength(2);
        expect(deck.dots()[0].getAttribute('aria-current')).toBe('page');
        expect(deck.first()).toBe('0');

        const [prev, next] = Array.from(deck.root.querySelectorAll<HTMLButtonElement>('.pager > button'));
        expect(prev.disabled).toBe(true);
        next.click();
        await nextTick();
        // The last page is pulled back so it stays full: it starts at card 2, not card 6.
        expect(deck.first()).toBe('1');
        expect(deck.dots()[1].getAttribute('aria-current')).toBe('page');
        expect(next.disabled).toBe(true);

        deck.dots()[0].click();
        await nextTick();
        expect(deck.first()).toBe('0');

        deck.root.querySelectorAll<HTMLButtonElement>('.character-card .mt-auto button')[4].click();
        expect(deck.events.open).toEqual(['c5']);
        deck.unmount();
    });

    it('counts pages from the space available', async () => {
        viewportWidth = 500; // 2 cards fit
        const deck = await mountDeck(7); // 8 cards
        expect(deck.dots()).toHaveLength(4);
        deck.unmount();
    });

    it('brings the page of a focused off-page card into view', async () => {
        viewportWidth = 500;
        const deck = await mountDeck(5);
        deck.root.querySelector<HTMLButtonElement>('.new-card button')?.focus();
        await nextTick();
        expect(deck.first()).toBe('4');
        deck.unmount();
    });
});
