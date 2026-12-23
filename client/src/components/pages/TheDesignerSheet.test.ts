import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { mountComponent } from '@/test/mount-component-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const GOOD = { x: 0, y: 0, w: 0.5, h: 0.2, style: 'plain', title: 'Notes', content: { kind: 'write-in', lines: 3 } };
const OVER = { x: 0.1, y: 0.1, w: 0.5, h: 0.2, style: 'outlined', content: { kind: 'text', body: 'On top' } };
const BROKEN = { x: 5, y: 0, w: 0.5, h: 0.2, style: 'plain', content: { kind: 'write-in' } };
const WITH = {
    ...testWorld,
    id: 'with',
    name: 'With',
    sheet: {
        pages: [
            { orientation: 'portrait', boxes: [BROKEN, GOOD, OVER] },
            { orientation: 'landscape', boxes: [] }
        ]
    }
};
const WITHOUT = (({ sheet: _sheet, ...rest }) => ({ ...rest, id: 'without', name: 'Without' }))(testWorld);
const NAMED = {
    ...testWorld,
    id: 'named',
    name: 'Named',
    sheet: {
        pages: [
            {
                orientation: 'portrait',
                boxes: [
                    { x: 0, y: 0, w: 0.5, h: 0.2, style: 'plain', content: { kind: 'answer', bind: 'identity.name' } }
                ]
            }
        ]
    }
};

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const findAll = (selector: string) => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
async function click(selector: string) {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
}
async function open(id: string) {
    mountComponent(() => h(RouterView), { pinia: true, router });
    // The designer store, used from the test, is the one of the pinia just made active.
    await router.push(`/designer/${id}`);
    await nextTick();
    await click('[data-panel="sheet"]');
}
const rows = (selector: string) => findAll(`${selector} .rail-item__label`).map((label) => label.textContent);

describe('the Designer sheet tab', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WITH, WITHOUT, NAMED]));
    });

    it('lists the pages with their orientation and the boxes of the page shown, broken ones marked', async () => {
        await open('with');
        expect(find('[data-panel="sheet"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(rows('[data-sheet-page-row]')).toEqual(['Page 1', 'Page 2']);
        expect(findAll('[data-page-orientation]').map((el) => el.textContent)).toEqual(['Portrait', 'Landscape']);
        expect(rows('[data-sheet-box-row]')).toEqual(['Write-in', 'Notes', 'Text']);
        expect(findAll('[data-sheet-box-row]').map((row) => !!row.querySelector('[data-box-problem]'))).toEqual([
            true,
            false,
            false
        ]);
        // The drawn page leaves the broken box out.
        expect(findAll('[data-sheet-box]').length).toBe(2);
        await click('[data-sheet-page-row="2"] [data-action="select-page"]');
        expect(find('[data-no-boxes]')).not.toBeNull();
        expect(find('[data-sheet-paper]')?.getAttribute('data-sheet-orientation')).toBe('landscape');
    });

    it('shows an empty state, and adding the first page makes the sheet', async () => {
        await open('without');
        expect(find('[data-sheet-empty]')).not.toBeNull();
        await click('[data-action="add-first-page"]');
        expect(rows('[data-sheet-page-row]')).toEqual(['Page 1']);
        expect(find('[data-sheet-paper]')).not.toBeNull();
        expect(find('[data-action="add-page"]')).not.toBeNull();
    });

    it('adds a page, switches orientation at once and removes a page only after asking, with undo', async () => {
        await open('with');
        await click('[data-action="add-page"]');
        expect(rows('[data-sheet-page-row]').length).toBe(3);
        await click('[data-orientation="landscape"]');
        expect(find('[data-sheet-paper]')?.getAttribute('data-sheet-orientation')).toBe('landscape');
        await click('[data-action="remove-page"]');
        expect(find('[data-remove-page]')).not.toBeNull();
        await click('[data-action="cancel-remove-page"]');
        expect(rows('[data-sheet-page-row]').length).toBe(3);
        await click('[data-action="remove-page"]');
        await click('[data-action="confirm-remove-page"]');
        expect(rows('[data-sheet-page-row]').length).toBe(2);
        useDesignerStore().undo();
        await nextTick();
        expect(rows('[data-sheet-page-row]').length).toBe(3);
    });

    it('selects a box by click, with the drawer naming it, and lets it go on Escape but not on a click on the page', async () => {
        await open('with');
        const boxes = findAll('[data-sheet-box]');
        boxes[0].click();
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 1 });
        expect(find('[data-sheet-box-selected]')).toBe(boxes[0]);
        expect(find('[data-sheet-box-name]')?.textContent).toBe('Notes');
        expect(find('[data-sheet-kind-form="write-in"]')).not.toBeNull();
        expect(find('[data-sheet-box-row="2"] button')?.getAttribute('aria-current')).toBe('true');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await nextTick();
        expect(useDesignerStore().selection).toBeNull();
        boxes[1].click();
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 2 });
        find('[data-sheet-page]')?.click();
        find('[data-sheet-page]')?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 2 });
    });

    it('selects by keyboard and from the list, the broken box showing its problems', async () => {
        await open('with');
        const box = find('[data-sheet-box]');
        expect(box?.getAttribute('tabindex')).toBe('0');
        box?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await nextTick();
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 1 });
        await click('[data-sheet-box-row="1"] [data-action="select-box"]');
        expect(useDesignerStore().selection).toEqual({ kind: 'box', page: 0, box: 0 });
        expect(find('[data-sheet-box-name]')?.textContent).toBe('Write-in');
        expect(find('[data-block-problems]')).not.toBeNull();
        expect(findAll('[data-sheet-box-selected]').length).toBe(0);
    });

    it('has no selection in Test mode, and drops it when the mode changes', async () => {
        await open('with');
        find('[data-sheet-box]')?.click();
        await nextTick();
        await click('[data-mode="test"]');
        expect(useDesignerStore().selection).toBeNull();
        expect(find('[data-sheet-box]')?.getAttribute('tabindex')).toBeNull();
        find('[data-sheet-box]')?.click();
        await nextTick();
        expect(useDesignerStore().selection).toBeNull();
    });

    it('keeps the selection when the Fit / 100% toggle is pressed, and toggles the zoom', async () => {
        await open('with');
        find('[data-sheet-box]')?.click();
        await nextTick();
        expect(find('[data-sheet-canvas]')?.getAttribute('data-sheet-zoom')).toBe('fit');
        expect(find('[data-zoom="fit"]')?.getAttribute('aria-pressed')).toBe('true');
        await click('[data-zoom="actual"]');
        expect(find('[data-sheet-canvas]')?.getAttribute('data-sheet-zoom')).toBe('actual');
        expect(useDesignerStore().selection?.kind).toBe('box');
    });

    /** Gives the canvas a size (jsdom has no layout), for the test `run`, then takes it away. */
    async function withCanvas(width: number, height: number, run: () => Promise<void>) {
        const saved = ['clientWidth', 'clientHeight'].map((key) => [
            key,
            Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
        ]) as [string, PropertyDescriptor | undefined][];
        // Only the canvas has a size: the boxes' own fitting measures nothing, as without layout.
        const sized = (value: number) => ({
            configurable: true,
            get(this: HTMLElement) {
                return this.classList.contains('sheet-canvas__stage') ? value : 0;
            }
        });
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', sized(width));
        Object.defineProperty(HTMLElement.prototype, 'clientHeight', sized(height));
        try {
            await run();
        } finally {
            for (const [key, descriptor] of saved)
                if (descriptor) Object.defineProperty(HTMLElement.prototype, key, descriptor);
        }
    }
    const inches = () => parseFloat(find('[data-sheet-paper]')?.style.width ?? '0');

    it('shrinks the page to fit the canvas, and draws it at true size in 100%', async () => {
        await withCanvas(400, 5000, async () => {
            await open('with');
            expect(inches()).toBeCloseTo((400 - 30) / 96, 3);
            await click('[data-zoom="actual"]');
            expect(inches()).toBeCloseTo(8.5, 3);
            await click('[data-zoom="fit"]');
            expect(inches()).toBeCloseTo((400 - 30) / 96, 3);
        });
    });

    it('fits the page to the canvas height too', async () => {
        await withCanvas(5000, 560, async () => {
            await open('with');
            // A portrait page 8.5 x 11 in, in 560 - 30 px of height.
            expect(inches()).toBeCloseTo(((560 - 30) * 8.5) / 11 / 96, 3);
        });
    });

    it('never scales the page above 100% in Fit', async () => {
        await withCanvas(5000, 5000, async () => {
            await open('with');
            expect(inches()).toBeCloseTo(8.5, 3);
        });
    });

    it('sets the page scale for the outlines while boxes can be picked, and only then', async () => {
        await withCanvas(400, 5000, async () => {
            await open('with');
            const scale = () => find('[data-sheet-page]')?.style.getPropertyValue('--sheet-scale');
            expect(Number(scale())).toBeCloseTo((400 - 30) / 96 / 8.5, 3);
            await click('[data-zoom="actual"]');
            expect(Number(scale())).toBe(1);
            await click('[data-mode="test"]');
            expect(scale()).toBe('');
        });
    });

    it('hides the toolbar when there is no page', async () => {
        await open('without');
        expect(find('[data-sheet-toolbar]')).toBeNull();
        expect(find('[data-sheet-none]')).not.toBeNull();
        await click('[data-action="add-first-page"]');
        expect(find('[data-sheet-toolbar]')?.textContent).toContain('Page 1');
    });

    it('lists no boxes in Test mode, where nothing can be picked', async () => {
        await open('with');
        expect(find('[data-sheet-box-list]')).not.toBeNull();
        await click('[data-mode="test"]');
        expect(find('[data-sheet-box-list]')).toBeNull();
        await click('[data-mode="edit"]');
        expect(find('[data-sheet-box-list]')).not.toBeNull();
    });

    it('scrolls the row of a box picked on the canvas into view', async () => {
        const scrolled = vi.fn();
        HTMLElement.prototype.scrollIntoView = scrolled;
        try {
            await open('with');
            findAll('[data-sheet-box]')[1].click();
            await nextTick();
            await nextTick();
            expect(scrolled).toHaveBeenCalledWith({ block: 'nearest' });
            expect(scrolled.mock.contexts.at(-1)).toBe(find('[data-sheet-box-row="3"]'));
        } finally {
            // @ts-expect-error jsdom has none
            delete HTMLElement.prototype.scrollIntoView;
        }
    });

    it('shows the sheet blank in Edit mode and filled with the Test answers in Test mode', async () => {
        await open('named');
        useDesignerStore().writeTestField('identity.name', 'Zed Quill');
        await nextTick();
        expect(find('[data-sheet-paper]')?.textContent).not.toContain('Zed Quill');
        await click('[data-mode="test"]');
        expect(find('[data-sheet-paper]')?.textContent).toContain('Zed Quill');
    });

    it("opens the Sheet tab on a problem's page and box from the Problems dialog", async () => {
        await open('with');
        await click('[data-panel="steps"]');
        await click('[data-action="show-problems"]');
        const links = findAll('[data-problem]').filter((problem) =>
            problem.textContent?.includes('sheet.pages[0].boxes[0]')
        );
        expect(links.length).toBeGreaterThan(0);
        links[0].querySelector<HTMLElement>('[data-action="go-to-problem"]')?.click();
        await nextTick();
        const designer = useDesignerStore();
        expect([designer.panel, designer.pageIndex, designer.selection]).toEqual([
            'sheet',
            0,
            { kind: 'box', page: 0, box: 0 }
        ]);
        expect(find('[data-problems]')).toBeNull();
    });

    it('selectBox and selectSheetPage show the tab from anywhere', async () => {
        await open('with');
        await click('[data-panel="steps"]');
        const designer = useDesignerStore();
        designer.selectBox(0, 2);
        expect([designer.panel, designer.pageIndex, designer.selection]).toEqual([
            'sheet',
            0,
            { kind: 'box', page: 0, box: 2 }
        ]);
        await click('[data-panel="steps"]');
        designer.selectSheetPage(1);
        expect([designer.panel, designer.pageIndex, designer.selection]).toEqual(['sheet', 1, null]);
    });
});
