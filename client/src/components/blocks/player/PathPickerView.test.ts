import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import PathPickerView from './PathPickerView.vue';

let root: HTMLElement;

const cards = () => [...root.querySelectorAll<HTMLElement>('.path-card')];
const card = (name: string) => cards().find((one) => one.querySelector('h1')?.textContent === name);
const answer = () => useCharacterStore().character.fields.path;

describe('PathPickerView', () => {
    beforeEach(() => {
        localStorage.clear();
        const pinia = freshPinia();
        ({ root } = mountComponent(() => h(PathPickerView, { block: { type: 'path-picker', bind: 'path' } }), {
            pinia
        }));
    });

    it('shows every path of the world as a card with its core talent', () => {
        expect(cards()).toHaveLength(useWorldStore().worldById(DEFAULT_WORLD_ID)?.paths.length ?? 0);
        expect(card('Wizard')?.querySelector('.path-card__core')?.textContent).toContain('Spellcraft');
    });

    it('picks one path at a time, and clears it when clicked again', async () => {
        card('Wizard')?.click();
        await nextTick();
        expect(answer()).toBe('wizard');
        expect(card('Wizard')?.getAttribute('aria-pressed')).toBe('true');
        card('Fighter')?.click();
        await nextTick();
        expect(answer()).toBe('fighter');
        expect(card('Wizard')?.getAttribute('aria-pressed')).toBe('false');
        card('Fighter')?.click();
        await nextTick();
        expect(answer()).toBeUndefined();
    });
});
