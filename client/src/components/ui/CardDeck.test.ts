import i18n from '@/i18n/locale';
import type { CharacterSummary } from '@/utils/character-summary';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import CardDeck from './CardDeck.vue';

function summaries(count: number): CharacterSummary[] {
    return Array.from({ length: count }, (_, i) => ({ id: `c${i + 1}`, path: 'The Fighter', name: `Hero ${i + 1}` }));
}

async function mountDeck(count: number) {
    const events = { open: [] as string[] };
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp({
        render: () => h(CardDeck, { summaries: summaries(count), onOpen: (id: string) => events.open.push(id) })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    const slots = () => Array.from(root.querySelectorAll<HTMLElement>('.slot'));
    const centre = () => slots().findIndex((slot) => slot.classList.contains('slot--center'));
    const stage = root.querySelector<HTMLElement>('.stage') as HTMLElement;
    const deck = root.querySelector<HTMLElement>('.card-deck') as HTMLElement;
    const buttons = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.pager > button'));
    const pointer = (type: string, x: number) =>
        stage.dispatchEvent(new MouseEvent(type, { clientX: x, bubbles: true, button: 0 }));
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, events, slots, centre, stage, deck, buttons, pointer, unmount };
}

afterEach(() => vi.useRealTimers());

describe('CardDeck carousel', () => {
    it('with one character shows just it, centred, without chevrons', async () => {
        const d = await mountDeck(1);
        expect(d.slots()).toHaveLength(1);
        expect(d.centre()).toBe(0);
        expect(d.root.querySelector('.pager')).toBeNull();
        d.slots()[0].querySelector<HTMLButtonElement>('button.open')?.click();
        expect(d.events.open).toEqual(['c1']);
        d.unmount();
    });

    it('with two characters moves with the chevrons, disabling them at the ends', async () => {
        const d = await mountDeck(2);
        const [prev, next] = d.buttons();
        expect(prev.disabled).toBe(true);
        next.click();
        await nextTick();
        expect(d.centre()).toBe(1);
        expect(next.disabled).toBe(true);
        prev.click();
        await nextTick();
        expect(d.centre()).toBe(0);
        d.unmount();
    });

    it('fans only two neighbours each side and hides the rest', async () => {
        const d = await mountDeck(8);
        const hidden = d.slots().map((slot) => slot.classList.contains('slot--hidden'));
        expect(hidden).toEqual([false, false, false, true, true, true, true, true]);
        expect(d.slots()[1].style.getPropertyValue('--offset')).toBe('1');
        d.unmount();
    });

    it('moves one card on a mouse wheel, vertical or horizontal', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        const d = await mountDeck(5);
        d.stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
        await nextTick();
        expect(d.centre()).toBe(1);
        vi.setSystemTime(Date.now() + 1000);
        d.stage.dispatchEvent(new WheelEvent('wheel', { deltaX: 100, bubbles: true, cancelable: true }));
        await nextTick();
        expect(d.centre()).toBe(2);
        vi.setSystemTime(Date.now() + 1000);
        d.stage.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }));
        await nextTick();
        expect(d.centre()).toBe(1);
        d.unmount();
    });

    it('moves with the arrow keys', async () => {
        const d = await mountDeck(3);
        d.deck.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        await nextTick();
        expect(d.centre()).toBe(1);
        d.deck.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        await nextTick();
        expect(d.centre()).toBe(0);
        d.unmount();
    });

    it('moves on a drag and does not open the card the drag ends on', async () => {
        const d = await mountDeck(4);
        d.pointer('pointerdown', 300);
        d.pointer('pointermove', 200); // leftwards: next card
        d.pointer('pointerup', 200);
        d.slots()[1].querySelector<HTMLButtonElement>('button.open')?.click();
        await nextTick();
        expect(d.centre()).toBe(1);
        expect(d.events.open).toEqual([]);
        d.unmount();
    });

    it('centres a side card on click and opens the centred card on click', async () => {
        const d = await mountDeck(3);
        d.slots()[2].querySelector<HTMLButtonElement>('button.open')?.click();
        await nextTick();
        expect(d.centre()).toBe(2);
        expect(d.events.open).toEqual([]);
        d.slots()[2].querySelector<HTMLButtonElement>('button.open')?.click();
        expect(d.events.open).toEqual(['c3']);
        d.unmount();
    });

    it('keeps each card its accessible name', async () => {
        const d = await mountDeck(2);
        expect(d.slots()[1].querySelector('article')?.getAttribute('aria-label')).toBe('Hero 2');
        d.unmount();
    });
});
