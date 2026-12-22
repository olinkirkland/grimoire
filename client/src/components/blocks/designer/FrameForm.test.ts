import i18n from '@/i18n/locale';
import { testStorage } from '@/utils/test-storage';
import { useDesignerStore } from '@/store/designer-store';
import { chooseOption, selectValues } from '@/utils/select-input-test-helper';
import { WORLDS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import FrameForm from './FrameForm.vue';

const FRAME = {
    type: 'frame',
    style: 'plain',
    blocks: [
        { type: 'text-field', label: 'Name', bind: 'name' },
        { type: 'text', body: 'Say hello.' }
    ]
};
const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [FRAME] }]
};

let unmount: () => void = () => {};

function mountForm(block: unknown) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const designer = useDesignerStore();
    designer.open('mine');
    const current = ref(block);
    const emitted: unknown[] = [];
    const app = createApp({
        render: () =>
            h(FrameForm, {
                block: current.value,
                onUpdate: (next: unknown) => {
                    emitted.push(next);
                    current.value = next;
                }
            })
    });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
    unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, designer, last: () => emitted[emitted.length - 1] };
}

describe('FrameForm', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });
    afterEach(() => unmount());

    it('offers none, plain and glass and writes the chosen style', async () => {
        const { root, last } = mountForm(FRAME);
        const select = root.querySelector('[data-field="style"]');
        expect(await selectValues(select)).toEqual(['none', 'plain', 'glass']);
        await chooseOption(select, 'glass');
        expect(last()).toEqual({ ...FRAME, style: 'glass' });
        expect(root.querySelector('[data-field="name"]')).toBeNull();
    });

    it('chooses the layout with a Vertical/Horizontal button bar, vertical when none is stored', () => {
        const { root, last } = mountForm(FRAME);
        const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-frame-layout] [data-layout]')];
        expect(buttons.map((button) => button.getAttribute('data-layout'))).toEqual(['vertical', 'horizontal']);
        expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
        buttons[1].click();
        expect(last()).toEqual({ ...FRAME, layout: 'horizontal' });
    });

    it('lists the blocks inside and selects one on click', async () => {
        const { root, designer } = mountForm(FRAME);
        designer.selectStep(0);
        designer.selectBlock([0]);
        const buttons = root.querySelectorAll<HTMLElement>('[data-frame-block]');
        expect(buttons).toHaveLength(2);
        expect(buttons[0].textContent).toContain('Name');
        expect(buttons[1].textContent).toContain('Say hello.');
        buttons[1].click();
        await nextTick();
        expect(designer.selection).toMatchObject({ kind: 'block', path: [0, 1] });
    });

    it('says when the frame is empty', () => {
        const { root } = mountForm({ type: 'frame', style: 'plain', blocks: [] });
        expect(root.querySelector('[data-frame-blocks-empty]')).not.toBeNull();
    });
});
