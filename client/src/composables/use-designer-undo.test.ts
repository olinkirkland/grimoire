import { mountComponent } from '@/utils/mount-component-test-helper';
import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { WORLDS_KEY } from '@/utils/storage-util';
import { testStorage } from '@/utils/test-storage';
import testWorld from '@/worlds/test-world.json';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };
let unmount: () => void = () => {};

async function mountDesigner() {
    const mounted = mountComponent(() => h(RouterView), { pinia: true, router });
    unmount = mounted.unmount;
    await router.push('/designer/mine');
    await nextTick();
}

const find = <T extends HTMLElement>(selector: string) => document.body.querySelector<T>(selector);
const button = (action: string) => find<HTMLButtonElement>(`[data-action="${action}"]`);

function press(target: EventTarget, init: KeyboardEventInit) {
    const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
}

describe('Designer undo controls', () => {
    beforeEach(() => {
        unmount();
        unmount = () => {};
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
    });

    it('enables the buttons with the history, and the buttons undo and redo', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        expect(button('undo')?.disabled).toBe(true);
        expect(button('redo')?.disabled).toBe(true);
        expect(button('undo')?.getAttribute('aria-label')).toBe('Undo');
        designer.setSetting('name', 'Changed');
        await nextTick();
        expect(button('undo')?.disabled).toBe(false);
        button('undo')?.click();
        await nextTick();
        expect(designer.draft?.name).toBe('My World');
        expect(button('redo')?.disabled).toBe(false);
        button('redo')?.click();
        expect(designer.draft?.name).toBe('Changed');
    });

    it('undoes with Ctrl+Z or Cmd+Z and redoes with Ctrl+Shift+Z or Ctrl+Y', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        designer.setSetting('name', 'A');
        designer.setSetting('name', 'B');
        expect(press(document.body, { key: 'z', ctrlKey: true }).defaultPrevented).toBe(true);
        expect(designer.draft?.name).toBe('A');
        press(document.body, { key: 'Z', ctrlKey: true, shiftKey: true });
        expect(designer.draft?.name).toBe('B');
        press(document.body, { key: 'z', metaKey: true });
        expect(designer.draft?.name).toBe('A');
        press(document.body, { key: 'y', ctrlKey: true });
        expect(designer.draft?.name).toBe('B');
    });

    it('leaves the keys to the browser inside text fields', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        designer.setSetting('name', 'A');
        for (const field of [document.createElement('input'), document.createElement('textarea')]) {
            document.body.append(field);
            expect(press(field, { key: 'z', ctrlKey: true }).defaultPrevented).toBe(false);
            field.remove();
        }
        const editable = document.createElement('div');
        editable.setAttribute('contenteditable', 'true');
        document.body.append(editable);
        expect(press(editable, { key: 'z', ctrlKey: true }).defaultPrevented).toBe(false);
        editable.remove();
        expect(designer.draft?.name).toBe('A');
    });

    it('ignores the keys while a dialog is open, and in Test mode', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        designer.setSetting('name', 'A');
        const backdrop = document.createElement('div');
        backdrop.setAttribute('data-modal-backdrop', '');
        document.body.append(backdrop);
        press(document.body, { key: 'z', ctrlKey: true });
        expect(designer.draft?.name).toBe('A');
        backdrop.remove();
        designer.setMode('test');
        await nextTick();
        expect(button('undo')?.disabled).toBe(true);
        press(document.body, { key: 'z', ctrlKey: true });
        expect(designer.draft?.name).toBe('A');
    });

    it('makes one step of typing while a field keeps focus', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        const field = document.createElement('input');
        document.body.append(field);
        field.focus();
        field.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        designer.setSetting('name', 'M');
        designer.setSetting('name', 'My');
        field.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        designer.setSetting('description', 'D');
        press(document.body, { key: 'z', ctrlKey: true });
        press(document.body, { key: 'z', ctrlKey: true });
        expect(designer.draft?.name).toBe('My World');
        expect(designer.canUndo).toBe(false);
        field.remove();
    });

    it('keeps a selected block when Undo or Redo is pressed', async () => {
        await mountDesigner();
        const designer = useDesignerStore();
        designer.selectBlock([0]);
        designer.setSetting('name', 'A');
        await nextTick();
        for (const action of ['undo', 'redo']) {
            const target = button(action) as HTMLButtonElement;
            target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
            target.click();
            await nextTick();
            expect(designer.selection).toEqual({ kind: 'block', path: [0] });
        }
        expect(designer.draft?.name).toBe('A');
        // Another top bar button still lets go of the selection.
        button('world-settings')?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        expect(designer.selection).toBeNull();
    });
});
