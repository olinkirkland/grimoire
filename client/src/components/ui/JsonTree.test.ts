import i18n from '@/i18n/locale';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import JsonTree from './JsonTree.vue';

const data = {
    id: 'test-world',
    steps: [
        { id: 'heritage', blocks: [{ type: 'text' }] },
        { id: 'background', blocks: [{ type: 'choice', bind: 'background' }] }
    ]
};

let app: App | undefined;

async function mount() {
    const copied: string[] = [];
    const root = document.createElement('div');
    document.body.append(root);
    app = createApp({
        render: () => h(JsonTree, { data, label: 'world', onCopyPath: (path: string) => copied.push(path) })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { root, copied };
}

const paths = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].map((row) => row.dataset.path);
const row = (root: HTMLElement, path: string) => root.querySelector<HTMLElement>(`[data-path="${path}"]`)!;
const key = (target: HTMLElement, name: string) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
});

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

    it('emits copy-path with a JSON path', async () => {
        const { root, copied } = await mount();
        row(root, 'steps').click();
        await nextTick();
        row(root, 'steps[1]').click();
        await nextTick();
        row(root, 'steps[1].blocks').click();
        await nextTick();
        row(root, 'steps[1].blocks[0]').click();
        await nextTick();
        row(root, 'steps[1].blocks[0].bind').querySelector('button')!.click();
        row(root, 'steps').focus();
        key(row(root, 'steps'), 'c');
        expect(copied).toEqual(['steps[1].blocks[0].bind', 'steps']);
    });
});
