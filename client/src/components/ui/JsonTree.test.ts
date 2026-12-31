import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import JsonTree from './JsonTree.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

const data = {
    id: 'test-world',
    steps: [
        { id: 'heritage', blocks: [{ type: 'text' }] },
        { id: 'background', blocks: [{ type: 'choice', bind: 'background' }] }
    ]
};

async function mount() {
    const { root } = mountComponent(() => h(JsonTree, { data, label: 'world' }));
    await nextTick();
    return { root };
}

const paths = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].map((row) => row.dataset.path);
const row = (root: HTMLElement, path: string) => root.querySelector<HTMLElement>(`[data-path="${path}"]`)!;
const key = (target: HTMLElement, name: string) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

describe('JsonTree', () => {
    it('starts with the root open and shows child counts', async () => {
        const { root } = await mount();
        expect(paths(root)).toEqual(['', 'id', 'steps']);
        expect(row(root, 'steps').textContent).toContain('2 items');
        expect(row(root, '').textContent).toContain('2 keys');
    });

    it('expands and collapses on click and with the keyboard', async () => {
        const { root } = await mount();
        row(root, 'steps').click();
        await nextTick();
        expect(paths(root)).toEqual(['', 'id', 'steps', 'steps[0]', 'steps[1]']);
        expect(row(root, 'steps').getAttribute('aria-expanded')).toBe('true');

        key(row(root, 'steps'), 'ArrowLeft');
        await nextTick();
        expect(paths(root)).toEqual(['', 'id', 'steps']);

        key(row(root, 'steps'), 'Enter');
        await nextTick();
        expect(paths(root)).toContain('steps[1]');
    });

    it('keeps what is open when the data changes', async () => {
        const live = ref<unknown>({ wises: ['a'], name: 'Ilsa' });
        const { root } = mountComponent(() => h(JsonTree, { data: live.value, label: 'character' }));
        row(root, 'wises').click();
        await nextTick();
        live.value = { wises: ['a', 'b'], name: 'Zed' };
        await nextTick();
        expect(paths(root)).toEqual(['', 'wises', 'wises[0]', 'wises[1]', 'name']);
        row(root, '').click();
        await nextTick();
        live.value = { name: 'Zed' };
        await nextTick();
        expect(paths(root)).toEqual(['']);
    });

    it('moves focus with the arrow keys', async () => {
        const { root } = await mount();
        row(root, '').focus();
        key(row(root, ''), 'ArrowDown');
        await nextTick();
        await nextTick();
        expect(document.activeElement).toBe(row(root, 'id'));
    });

    it('highlights matches and expands down to them', async () => {
        const { root } = await mount();
        const input = root.querySelector('input')!;
        input.value = 'BACKGROUND';
        input.dispatchEvent(new Event('input'));
        await nextTick();
        await nextTick();
        expect(paths(root)).toContain('steps[1].blocks[0].bind');
        const marks = [...root.querySelectorAll('mark')].map((mark) => mark.textContent);
        expect(marks).toEqual(['background', 'background']);
        expect(root.textContent).toContain('2 matches');
    });

    it('can leave out the root row and start with what is inside it', async () => {
        const { root } = mountComponent(() => h(JsonTree, { data, label: 'world', hideRoot: true }));
        expect(paths(root)).toEqual(['id', 'steps']);
        expect(row(root, 'steps').getAttribute('aria-level')).toBe('1');
        row(root, 'steps').click();
        await nextTick();
        expect(paths(root)).toEqual(['id', 'steps', 'steps[0]', 'steps[1]']);
        expect(row(root, 'steps[0]').getAttribute('aria-level')).toBe('2');

        key(row(root, 'steps'), 'ArrowLeft');
        await nextTick();
        expect(paths(root)).toEqual(['id', 'steps']);
        row(root, 'steps').focus();
        key(row(root, 'steps'), 'ArrowLeft');
        await nextTick();
        await nextTick();
        expect(document.activeElement).toBe(row(root, 'steps'));
    });
});
