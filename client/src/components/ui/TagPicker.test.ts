import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import i18n from '@/i18n/locale';
import TagPicker from './TagPicker.vue';

let root: HTMLElement;
let app: ReturnType<typeof createApp> | undefined;

async function mount(initial: string[], suggestions: string[]) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const value = ref(initial);
    const selected: string[] = [];
    app = createApp({
        render: () =>
            h(TagPicker, {
                label: 'Tags',
                value: value.value,
                suggestions,
                removeLabel: 'Remove tag',
                onUpdate: (tags: string[]) => (value.value = tags),
                onSelect: (tag: string) => selected.push(tag)
            })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { value, selected };
}

const input = () => root.querySelector<HTMLInputElement>('input') as HTMLInputElement;
const chips = () => [...root.querySelectorAll('[data-tag]')].map((el) => el.textContent?.trim());
const suggested = () => [...root.querySelectorAll('[data-suggestion]')].map((el) => el.textContent?.trim());

async function type(text: string) {
    input().dispatchEvent(new Event('focus'));
    input().value = text;
    input().dispatchEvent(new Event('input'));
    await nextTick();
}

async function enter() {
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await nextTick();
}

afterEach(() => {
    app?.unmount();
    root.remove();
});

describe('TagPicker', () => {
    it('suggests world tags that match and are not yet picked', async () => {
        await mount(['martial'], ['martial', 'magic', 'names']);
        await type('');
        expect(suggested()).toEqual(['magic', 'names']);
        await type('MA');
        expect(suggested()).toEqual(['magic']);
    });

    it('adds a picked suggestion and a new tag on Enter, ignoring blanks and repeats', async () => {
        const { value } = await mount([], ['magic']);
        await type('');
        root.querySelector<HTMLButtonElement>('[data-suggestion="magic"]')?.click();
        await nextTick();
        expect(value.value).toEqual(['magic']);
        await type('  fresh ');
        await enter();
        expect(value.value).toEqual(['magic', 'fresh']);
        expect(input().value).toBe('');
        await type('fresh');
        await enter();
        await type('   ');
        await enter();
        expect(value.value).toEqual(['magic', 'fresh']);
    });

    it('removes a tag from its chip', async () => {
        const { value } = await mount(['a', 'b'], []);
        root.querySelector<HTMLButtonElement>('[data-remove-tag="a"]')?.click();
        await nextTick();
        expect(value.value).toEqual(['b']);
        expect(chips()).toEqual(['b']);
    });

    it('emits select when a chip’s name is clicked', async () => {
        const { selected, value } = await mount(['a'], []);
        root.querySelector<HTMLButtonElement>('[data-tag="a"]')?.click();
        expect(selected).toEqual(['a']);
        expect(value.value).toEqual(['a']);
    });
});
