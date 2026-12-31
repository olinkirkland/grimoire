import { testStorage } from '@/test/test-storage';
import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { memoryBackend } from '@/utils/storage/idb';
import { setStorageBackend, WORLDS_KEY } from '@/utils/storage/storage-util';
import testWorld from '@/worlds/test-world.json';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import { mountComponent } from '@/test/mount-component-test-helper';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };
const HALF = {
    schemaVersion: 1,
    id: 'half',
    name: 'Half',
    lists: {},
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text', body: 'Hello there' }, { type: 'text' }] }]
};

let unmount: () => void = () => {};

async function mountAt(path: string) {
    const mounted = mountComponent(() => h(RouterView), { pinia: true, router });
    unmount = mounted.unmount;
    await router.push(path);
    await nextTick();
    return mounted.root;
}

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const findAll = (selector: string) => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
async function click(selector: string) {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
}
async function type(selector: string, value: string) {
    const input = find(selector) as HTMLInputElement | null;
    if (!input) throw new Error(`nothing matches ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await nextTick();
}
async function addStep(name: string) {
    await click('[data-action="add-step"]');
    await type('[data-new-step-modal] [data-field="new-name"]', name);
    await click('[data-new-step-modal] [data-action="create-new"]');
}
const railLabels = () => findAll('[data-rail-step] .rail-item__label').map((label) => label.textContent);

describe('TheDesignerPage', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE, HALF]));
    });

    it('refuses the default world and an unknown one, with a link Home', async () => {
        await mountAt(`/designer/${DEFAULT_WORLD_ID}`);
        expect(find('[data-designer-blocked="read-only"]')).not.toBeNull();
        expect(find('[data-designer-bar]')).toBeNull();
        await router.push('/designer/nope');
        await nextTick();
        expect(find('[data-designer-blocked="missing"] a')?.getAttribute('href')).toBe('/grimoire/');
    });

    it('opens a world with its steps, frames blocks in Edit mode and shows a block in the drawer', async () => {
        await mountAt('/designer/mine');
        expect(find('[data-designer-name]')?.textContent).toBe('My World');
        expect(railLabels()).toEqual(testWorld.steps.map((step) => step.label));
        // jsdom has no media queries: the switch lives in SCSS, so neither side may carry a display utility
        // (an unlayered `flex` would beat `lg:hidden` and show both).
        for (const selector of ['[data-designer-narrow]', '[data-designer-workspace]']) {
            const classes = Array.from(find(selector)?.classList ?? []);
            expect(classes.filter((name) => /^(max-)?(lg:)?(flex|hidden|block|grid)$/.test(name))).toEqual([]);
        }
        expect(find('[data-mode="edit"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(find('[data-mode="test"]')?.getAttribute('aria-pressed')).toBe('false');
        const frames = findAll('[data-canvas-block]');
        expect(frames.length).toBe(testWorld.steps[0].blocks.length);
        // Blocks carry no Edit badge: a click on the block selects it.
        expect(find('[data-canvas-block] > button, [data-action="edit-block"], .canvas-block .fa-pen')).toBeNull();
        expect(find('[data-properties-drawer]')).not.toBeNull();
        frames[0].click();
        await nextTick();
        expect(find(`[data-designer-form="${testWorld.steps[0].blocks[0].type}"]`)).not.toBeNull();
    });

    it('opens a half-finished world, lists its problems and runs only its usable blocks in Test mode', async () => {
        await mountAt('/designer/half');
        expect(find('[data-action="show-problems"]')?.textContent?.trim()).toBe('1');
        await click('[data-action="show-problems"]');
        expect(findAll('[data-problem]')[0]?.textContent).toContain('steps[0].blocks[1]');
        await click('[data-problems] .modal__close');
        expect(find('[data-broken-block]')?.textContent).toContain('This Text block has problems');
        await click('[data-mode="test"]');
        expect(find('[data-canvas-block]')).toBeNull();
        expect(find('[data-designer-canvas]')?.textContent).toContain('Hello there');
        expect(find('[data-left-out]')).not.toBeNull();
    });

    it('swaps the properties drawer for the test character in Test mode, and keeps the selected block', async () => {
        await mountAt('/designer/half');
        await click('[data-canvas-block]');
        const selection = { kind: 'block', path: [0] };
        expect(useDesignerStore().selection).toEqual(selection);
        expect(find('[data-test-inspector]')).toBeNull();

        await click('[data-mode="test"]');
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await nextTick();
        expect(find('[data-properties-drawer]')).toBeNull();
        expect(find('[data-test-inspector]')).not.toBeNull();
        expect(find('[data-test-inspector] [data-action="close-drawer"]')).toBeNull();
        await click('[data-mode="edit"]');
        expect(find('[data-test-inspector]')).toBeNull();
        expect(find('[data-properties-drawer]')).not.toBeNull();
        expect(useDesignerStore().selection).toEqual(selection);

        await click('[data-mode="test"]');
        useDesignerStore().setPanel('sheet');
        await nextTick();
        expect(find('[data-properties-drawer]')).toBeNull();
        expect(find('[data-test-inspector]')).not.toBeNull();
    });

    it("shows the test character's answers as they change, and resets them", async () => {
        await mountAt('/designer/half');
        await click('[data-mode="test"]');
        const designer = useDesignerStore();
        designer.writeTestField('identity.name', 'Ilsa');
        await nextTick();
        const tree = () => find('[data-test-inspector] [role="tree"]')?.textContent;
        expect(tree()).toContain('identity.name');
        expect(tree()).toContain('Ilsa');
        await click('[data-action="reset-test"]');
        expect(designer.testFields).toEqual({});
        expect(tree()).not.toContain('Ilsa');
        expect(designer.mode).toBe('test');
    });

    it('starts the test character with its answers, and copies them all as JSON', async () => {
        const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('refused'));
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        await mountAt('/designer/half');
        await click('[data-mode="test"]');
        const designer = useDesignerStore();
        designer.writeTestField('identity.name', 'Ilsa');
        await nextTick();
        expect(find('[data-test-inspector] [role="treeitem"]')?.textContent).toContain('identity.name');

        const failure = () => find('[data-test-inspector] [role="alert"]')?.textContent;
        const icon = () => find('[data-action="copy-test"] i')?.className;
        vi.useFakeTimers();
        await click('[data-action="copy-test"]');
        await vi.advanceTimersByTimeAsync(1900);
        expect(icon()).toContain('fa-check');
        await vi.advanceTimersByTimeAsync(200);
        expect(icon()).toContain('fa-copy');
        expect(failure()).toBeUndefined();
        vi.useRealTimers();
        expect(JSON.parse(writeText.mock.calls[0]?.[0])).toEqual({ 'identity.name': 'Ilsa' });
        await click('[data-action="copy-test"]');
        await vi.waitFor(() => expect(failure()).toBe("Couldn't copy to the clipboard."));
        designer.writeTestField('identity.name', 'Zed');
        await nextTick();
        expect(failure()).toBeUndefined();
        vi.unstubAllGlobals();
    });

    it('disables Test in Data, with a tooltip saying why, and shows Edit as selected', async () => {
        await mountAt('/designer/half');
        const test = () => find('[data-mode="test"]') as HTMLButtonElement;
        const tooltip = () => (test().parentElement as HTMLElement).dataset.tooltip;
        expect(test().disabled).toBe(false);
        expect(tooltip()).toBe('');
        await click('[data-mode="test"]');
        await click('[data-panel="data"]');
        expect(test().disabled).toBe(true);
        expect(tooltip()).toContain('nothing to test');
        expect(find('[data-mode="edit"]')?.getAttribute('aria-pressed')).toBe('true');
        await click('[data-panel="sheet"]');
        expect(test().disabled).toBe(false);
    });

    it("disables Problems when there are none, and a problem's go-to button selects its block", async () => {
        await mountAt('/designer/mine');
        const none = find('[data-action="show-problems"]') as HTMLButtonElement;
        expect(none.disabled).toBe(true);
        expect(none.getAttribute('aria-label')).toBe('No problems');
        expect(none.querySelector('.fa-check')).not.toBeNull();
        unmount();
        document.body.innerHTML = '';

        await mountAt('/designer/half');
        expect((find('[data-action="show-problems"]') as HTMLButtonElement).disabled).toBe(false);
        await click('[data-action="show-problems"]');
        const goTo = find('[data-problem] [data-action="go-to-problem"]');
        expect(goTo?.getAttribute('aria-label')).toBe('Go to this problem');
        goTo?.click();
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'block', path: [1] });
        expect(useDesignerStore().stepIndex).toBe(0);
        await vi.waitFor(() => expect(find('[data-problems]')).toBeNull());
    });

    it('deletes the world being edited from Properties and goes Home', async () => {
        await mountAt('/designer/half');
        await click('[data-designer-bar] [data-action="world-settings"]');
        await vi.waitFor(() => expect(find('[data-settings-modal] [data-action="delete-world"]')).not.toBeNull());
        await click('[data-settings-modal] [data-action="delete-world"]');
        await vi.waitFor(() => expect(find('[data-delete-world]')).not.toBeNull());
        await click('[data-action="confirm-delete-world"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).not.toContain('/designer/'));
        expect(useWorldStore().has('half')).toBe(false);
    });

    it('adds steps, renames and removes them in Step Properties, then saves', async () => {
        await mountAt('/designer/half');
        expect(find('[data-panel="steps"]')?.getAttribute('aria-pressed')).toBe('true');
        await addStep('New step');
        expect(railLabels()).toEqual(['One', 'New step']);
        expect(find('[data-save-label]')?.textContent).toBe('Save*');
        // Rows carry no step numbers and no tools: a drag grip, then the name.
        expect(findAll('[data-rail-step] .rail-item__select').map((row) => row.textContent?.trim())).toEqual([
            'One',
            'New step'
        ]);
        expect(findAll('[data-rail-step] [data-drag-handle]')).toHaveLength(2);
        expect(find('[data-rail-step] [data-action="rename-step"]')).toBeNull();
        expect(find('[data-rail-step] [data-action="move-step-up"]')).toBeNull();
        // The new step is shown, with its properties in the drawer (no block is selected).
        expect(find('[data-step-properties]')).not.toBeNull();
        // The step's id stays hidden: the name field has no hint, and nothing in the drawer shows the id.
        const newId = (useDesignerStore().steps[1] as { id: string }).id;
        expect(newId).toMatch(/^new-step-[a-z0-9]{4}$/);
        expect(find('[data-step-properties] .field__hint')).toBeNull();
        expect(find('[data-properties-drawer]')?.textContent).not.toContain(newId);
        // A rule parts the properties from the palette; the canvas has no Add block button.
        expect(find('[data-step-properties] + [data-drawer-rule] + [data-block-palette]')).not.toBeNull();
        expect(find('[data-designer-canvas] [data-action="add-block"]')).toBeNull();
        await type('[data-step-properties] [data-field="step-label"]', 'Two');
        expect(railLabels()).toEqual(['One', 'Two']);
        // An empty name is not stored.
        await type('[data-step-properties] [data-field="step-label"]', '  ');
        expect(railLabels()).toEqual(['One', 'Two']);
        // A selected block replaces the step's properties.
        await click('[data-rail-step="1"] [data-action="select-step"]');
        await click('[data-canvas-block="0"]');
        expect(find('[data-step-properties]')).toBeNull();
        await click('[data-rail-step="2"] [data-action="select-step"]');
        await click('[data-step-properties] [data-action="remove-step"]');
        expect(find('[data-remove-step]')?.textContent).toContain('Two');
        await click('[data-action="confirm-remove-step"]');
        expect(railLabels()).toEqual(['One']);
        await click('[data-action="save-world"]');
        expect(find('[data-save-label]')?.textContent).toBe('Save');
        expect(
            useWorldStore()
                .worldById('half')
                ?.steps.map((step) => step.label)
        ).toEqual(['One']);
    });

    it('drops a dragged step and block in their new place', async () => {
        await mountAt('/designer/half');
        await addStep('New step');
        useDesignerStore().reorderStep(1, 0);
        await nextTick();
        expect(railLabels()).toEqual(['New step', 'One']);
        await click('[data-rail-step="2"] [data-action="select-step"]');
        expect(find('[data-block-list]')?.children).toHaveLength(2);
        useDesignerStore().reorderBlock(0, 1);
        await nextTick();
        expect(find('[data-canvas-block="1"]')?.textContent).toContain('Hello there');
    });

    it('does not move a step or a block with Alt+arrows on their grips, which take no focus', async () => {
        await mountAt('/designer/half');
        await addStep('New step');
        const alt = (target: Element | null, key: string) =>
            target?.dispatchEvent(new KeyboardEvent('keydown', { key, altKey: true, bubbles: true, cancelable: true }));
        const before = railLabels();
        alt(find('[data-rail-step="2"] [data-drag-handle]'), 'ArrowUp');
        await nextTick();
        expect(railLabels()).toEqual(before);
        await click('[data-rail-step="1"] [data-action="select-step"]');
        await click('[data-canvas-block="0"]');
        const first = find('[data-canvas-block="0"]')?.textContent;
        const grip = find('[data-canvas-block="0"] [data-drag-handle]');
        expect(grip?.hasAttribute('tabindex')).toBe(false);
        alt(grip, 'ArrowDown');
        await nextTick();
        expect(find('[data-canvas-block="0"]')?.textContent).toBe(first);
        expect(useDesignerStore().selection).toEqual({ kind: 'block', path: [0] });
    });

    it('puts Undo and Redo, then an icon-only Properties button, on the right of the top bar', async () => {
        await mountAt('/designer/half');
        const button = find('[data-designer-bar] [data-action="world-settings"]') as HTMLElement;
        expect(button.getAttribute('aria-label')).toBe('System Properties');
        expect(button.textContent?.trim()).toBe('');
        expect(button.querySelector('i.fa-tools')).not.toBeNull();
        const sides = document.querySelectorAll('[data-designer-bar] .designer-bar__side');
        expect(sides[0].contains(button)).toBe(false);
        const actions = Array.from(sides[1].querySelectorAll('button')).map((item) => item.dataset.action);
        expect(actions.slice(0, 3)).toEqual(['undo', 'redo', 'world-settings']);
        await click('[data-designer-bar] [data-action="world-settings"]');
        await vi.waitFor(() => expect(find('[data-settings-modal]')).not.toBeNull());
    });

    it('edits the world name in the Properties dialog from the top bar', async () => {
        await mountAt('/designer/half');
        expect(find('[data-step-rail] [data-action="world-settings"]')).toBeNull();
        expect(find('[data-settings-modal]')).toBeNull();
        await click('[data-designer-bar] [data-action="world-settings"]');
        await vi.waitFor(() => expect(find('[data-settings-modal]')?.getAttribute('role')).toBe('dialog'));
        const name = find('[data-settings-modal] [data-field="name"]') as HTMLInputElement;
        name.value = 'Whole';
        name.dispatchEvent(new Event('input'));
        await nextTick();
        expect(find('[data-designer-name]')?.textContent).toBe('Whole');
        expect(find('[data-save-label]')?.textContent).toBe('Save*');
        await click('[data-settings-modal] .modal__close');
        await vi.waitFor(() => expect(find('[data-settings-modal]')).toBeNull());
        expect(find('[data-designer-name]')?.textContent).toBe('Whole');
    });

    it('numbers a changed name when its field loses focus, but not one that was only visited', async () => {
        await mountAt('/designer/half');
        await addStep('One');
        expect(railLabels()).toEqual(['One', 'One (2)']);
        await click('[data-rail-step="1"] [data-action="select-step"]');
        const field = '[data-step-properties] [data-field="step-label"]';
        const blur = async () => {
            find(field)?.dispatchEvent(new Event('blur'));
            await nextTick();
        };
        await blur();
        expect(railLabels()).toEqual(['One', 'One (2)']);
        await type(field, 'Two');
        await type(field, 'One');
        await blur();
        expect(railLabels()).toEqual(['One', 'One (2)']);
        await type(field, 'Two');
        await blur();
        await type(field, 'One');
        await blur();
        expect(railLabels()).toEqual(['One (3)', 'One (2)']);

        await click('[data-designer-bar] [data-action="world-settings"]');
        await vi.waitFor(() => expect(find('[data-settings-modal]')).not.toBeNull());
        await type('[data-settings-modal] [data-field="name"]', 'My World');
        expect(find('[data-designer-name]')?.textContent).toBe('My World');
        // Closing the dialog counts as done typing too.
        await click('[data-settings-modal] .modal__close');
        await vi.waitFor(() => expect(find('[data-designer-name]')?.textContent).toBe('My World (2)'));
    });

    it('picks the world theme from Properties and themes only the canvas', async () => {
        await mountAt('/designer/half');
        expect(find('[data-designer-canvas]')?.getAttribute('data-theme')).toBe('grimwild-light');
        await click('[data-designer-bar] [data-action="world-settings"]');
        await vi.waitFor(() => expect(find('[data-settings-modal] [data-theme-card="woodland"]')).not.toBeNull());
        const card = (id: string) => find(`[data-settings-modal] [data-theme-card="${id}"]`);
        expect(card('grimwild-light')?.getAttribute('aria-pressed')).toBe('true');
        expect(card('woodland')?.getAttribute('aria-pressed')).toBe('false');
        await click('[data-settings-modal] [data-theme-card="woodland"]');
        expect(useDesignerStore().draft?.theme).toBe('woodland');
        expect(find('[data-designer-canvas]')?.getAttribute('data-theme')).toBe('woodland');
        expect(card('woodland')?.getAttribute('aria-pressed')).toBe('true');
        expect(find('[data-designer-bar] [data-action="export-world"]')).toBeNull();
        expect(find('[data-settings-modal] [data-action="export-world"]')).not.toBeNull();
        expect(find('[data-designer-bar]')?.closest('[data-theme]')).toBeNull();
    });

    it('keeps a selected block on a press anywhere, and lets it go on the X or Escape, but not behind a dialog', async () => {
        await mountAt('/designer/half');
        const selected = () => find('.canvas-block--selected');
        const press = async (target: Element) => {
            target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
            await nextTick();
        };
        const escape = async (target: Element) => {
            target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            await nextTick();
        };

        // A press on the block, in the drawer, on the empty canvas, the top bar or the page keeps it selected.
        await click('[data-canvas-block="0"]');
        for (const place of [
            '[data-canvas-block="0"]',
            '[data-properties-drawer] [data-field="body"]',
            '[data-designer-canvas]',
            '[data-designer-bar]'
        ]) {
            await press(find(place) as HTMLElement);
            await click(place);
            expect(selected(), place).not.toBeNull();
        }
        await press(document.body);
        expect(selected()).not.toBeNull();
        expect(find('[data-designer-form="text"]')).not.toBeNull();

        // Another block takes over; the drawer's X lets go.
        await click('[data-canvas-block="1"]');
        expect(selected()?.getAttribute('data-canvas-block')).toBe('1');
        await click('[data-properties-drawer] [data-action="close-drawer"]');
        expect(selected()).toBeNull();
        expect(find('[data-block-palette]')).not.toBeNull();

        // Escape lets it go, also from a field in the drawer.
        await click('[data-canvas-block="0"]');
        await escape(find('[data-properties-drawer] [data-field="body"]') as HTMLElement);
        expect(selected()).toBeNull();

        // With a dialog open, a press in it keeps the block and Escape closes the dialog only.
        await click('[data-canvas-block="0"]');
        await click('[data-action="remove-block"]');
        await vi.waitFor(() => expect(find('[data-remove-block]')).not.toBeNull());
        await press(find('[data-remove-block]') as HTMLElement);
        expect(selected()).not.toBeNull();
        await escape(document.body);
        await vi.waitFor(() => expect(find('[data-remove-block]')).toBeNull());
        expect(selected()).not.toBeNull();
    });

    it('asks before leaving with unsaved changes: Cancel stays, Exit without saving leaves', async () => {
        await mountAt('/designer/half');
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        await router.push('/designer/half');
        await nextTick();
        await addStep('New step');
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        expect(router.currentRoute.value.path).toBe('/designer/half');
        await click('[data-action="cancel-leave"]');
        expect(find('[data-leave]')).toBeNull();
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        await click('[data-action="discard-leave"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        expect(useWorldStore().worldById('half')?.steps).toHaveLength(1);
    });

    it('when saving fails, keeps the changes unsaved, says so, and does not leave', async () => {
        const backend = memoryBackend();
        backend.write = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
        setStorageBackend(backend, true);
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE, HALF]));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        await mountAt('/designer/half');
        await addStep('New step');
        await click('[data-action="save-world"]');
        await vi.waitFor(() => expect(find('[data-save-failed]')).not.toBeNull());
        expect(find('[data-save-label]')?.textContent).toBe('Save*');
        await click('[data-save-failed] .modal__close');
        await vi.waitFor(() => expect(find('[data-save-failed]')).toBeNull());

        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        await click('[data-action="save-leave"]');
        await vi.waitFor(() => expect(find('[data-save-failed]')).not.toBeNull());
        expect(find('[data-leave]')).toBeNull();
        expect(router.currentRoute.value.path).toBe('/designer/half');
        expect(useDesignerStore().dirty).toBe(true);
        vi.restoreAllMocks();
    });

    it('Save in the leave prompt leaves once the save succeeded', async () => {
        await mountAt('/designer/half');
        await addStep('New step');
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        await click('[data-action="save-leave"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        expect(useWorldStore().worldById('half')?.steps).toHaveLength(2);
    });

    it('shows nested frames with their own panel on the Edit canvas, their blocks selectable', async () => {
        await mountAt('/designer/half');
        useDesignerStore().dropBlock('frame', { list: [], index: 2 });
        useDesignerStore().updateBlock([2], { type: 'frame', style: 'plain', layout: 'vertical', blocks: [] });
        useDesignerStore().dropBlock('text', { list: [2], index: 0 });
        await nextTick();
        const nested = find('[data-canvas-frame="2"] [data-canvas-block="2.0"]');
        expect(nested).not.toBeNull();
        expect(nested?.querySelector('[data-drag-handle]')).not.toBeNull();
        (nested as HTMLElement).click();
        await nextTick();
        expect(nested?.classList.contains('canvas-block--selected')).toBe(true);
        const frame = { type: 'frame', style: 'glass', layout: 'vertical', blocks: [] };
        useDesignerStore().updateBlock([2], { ...frame, style: 'plain', blocks: [frame] });
        await nextTick();
        expect(find('[data-canvas-frame="2"] > .canvas-block__frame--plain')).not.toBeNull();
        expect(find('[data-canvas-frame="2.0"] > .canvas-block__frame--glass')).not.toBeNull();
        useDesignerStore().updateBlock([2], { ...frame, style: 'none' });
        await nextTick();
        expect(find('[data-canvas-frame="2"] > .canvas-block__frame--none')).not.toBeNull();
    });

    it('adds a block from the palette, edits it live and clears an optional field', async () => {
        await mountAt('/designer/half');
        // The palette names block types in title case, from the same strings as the drawer's heading.
        const palette = find('[data-block-palette]')?.textContent ?? '';
        for (const name of ['Text Input', 'Text Input List', 'Pick and Reject', 'Talent Picker']) {
            expect(palette).toContain(name);
        }
        // Dragging is SortableJS's; the palette's drop hands the tile to dropBlock.
        useDesignerStore().dropBlock('text', { list: [], index: 2 });
        await nextTick();
        expect(findAll('[data-canvas-block]')).toHaveLength(3);
        expect(find('[data-designer-form="text"]')).not.toBeNull();
        // The drawer is headed by the block's type name, with no separate type line under it.
        expect(findAll('[data-block-type]')).toHaveLength(1);
        expect(find('h3[data-block-type]')?.textContent).toBe('Text');
        const body = find('[data-field="body"]') as HTMLTextAreaElement;
        body.value = 'Pick a name.';
        body.dispatchEvent(new Event('input'));
        await nextTick();
        expect(find('[data-canvas-block="2"]')?.textContent).toContain('Pick a name.');
        // A new text block starts with the Guide badge; clearing it drops the field (no badge).
        expect(find('[data-canvas-block="2"] .ribbon-text__ribbon')?.textContent).toContain('Guide');
        const badge = find('[data-field="badge"]') as HTMLInputElement;
        badge.value = '';
        badge.dispatchEvent(new Event('input'));
        await nextTick();
        expect(find('[data-canvas-block="2"] .ribbon-text__ribbon')).toBeNull();
        expect((useDesignerStore().steps[0] as { blocks: unknown[] }).blocks[2]).toEqual({
            type: 'text',
            body: 'Pick a name.'
        });
    });

    it('shows an invalid block in its form with its problems, and fixes it', async () => {
        await mountAt('/designer/half');
        await click('[data-canvas-block="1"]');
        expect(find('[data-designer-form="text"]')).not.toBeNull();
        expect(find('[data-block-problem]')?.textContent).toContain('body');
        const body = find('[data-field="body"]') as HTMLTextAreaElement;
        body.value = 'Fixed';
        body.dispatchEvent(new Event('input'));
        await nextTick();
        expect(find('[data-block-problems]')).toBeNull();
        expect(find('[data-broken-block]')).toBeNull();
    });

    it('removes a block after a confirm; blocks have no move buttons (they are dragged)', async () => {
        await mountAt('/designer/half');
        await click('[data-canvas-block="0"]');
        expect(find('[data-action="move-block-up"]')).toBeNull();
        expect(find('[data-action="move-block-down"]')).toBeNull();
        await click('[data-action="remove-block"]');
        await click('[data-action="cancel"]');
        expect(findAll('[data-canvas-block]')).toHaveLength(2);
        await click('[data-action="remove-block"]');
        await click('[data-action="confirm-remove-block"]');
        expect(findAll('[data-canvas-block]')).toHaveLength(1);
        expect(find('[data-designer-canvas]')?.textContent).not.toContain('Hello there');
        expect(find('[data-block-palette]')).not.toBeNull();
    });
});
