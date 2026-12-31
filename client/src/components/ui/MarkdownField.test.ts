import { mountComponent } from '@/test/mount-component-test-helper';
import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import TextInput from './TextInput.vue';

// The rich text editor and its toolbar, through the text field that shows them. The editor is loaded on demand.
beforeAll(async () => {
    await import('./RichTextEditor.vue');
});

const find = <T extends HTMLElement>(selector: string) => document.body.querySelector<T>(selector) as T;
const area = () => find<HTMLTextAreaElement>('[data-field="body"]');
const content = () => find('.rich-text-editor__text');
/** Tiptap keeps its editor on the element it edits. */
const editor = () => (content() as HTMLElement & { editor: Editor }).editor;
const button = (name: string) => find<HTMLButtonElement>(`[data-markdown="${name}"]`);

async function mountField(initial: string) {
    const value = ref(initial);
    const updates: unknown[] = [];
    mountComponent(() =>
        h(TextInput, {
            label: 'Text',
            name: 'body',
            multiline: true,
            markdown: true,
            variables: ['x.y', 'stats', 'heritage.name', 'stats.brawn'],
            value: value.value,
            onUpdate: (next) => {
                updates.push(next);
                value.value = next ?? '';
            }
        })
    );
    await vi.waitFor(() => expect(content()).not.toBeNull());
    await nextTick();
    return { value, updates };
}

/** Clicks like a mouse: focus moves on the press unless that is prevented. */
async function click(name: string) {
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    button(name).dispatchEvent(press);
    if (!press.defaultPrevented) (document.activeElement as HTMLElement | null)?.blur();
    button(name).click();
    await nextTick();
    await nextTick();
}

function select(from: number, to = from) {
    const { state, view } = editor();
    view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, from, to)));
}

/** Types as the browser does: each character with the marks of the text cursor. */
async function type(text: string) {
    for (const char of text) {
        const { state, view } = editor();
        view.dispatch(state.tr.insertText(char));
    }
    await nextTick();
}

function press(target: HTMLElement, key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
}

async function insertVariable(path: string) {
    await click('variable');
    find(`[data-option="${path}"]`).click();
    await nextTick();
}

const picker = () => find('[data-variable-picker]');
const pickerInput = () => find<HTMLInputElement>('[data-field="variable"]');
const offered = () => [...picker().querySelectorAll('[data-option] code')].map((option) => option.textContent);

async function search(text: string) {
    pickerInput().value = text;
    pickerInput().dispatchEvent(new Event('input'));
    await nextTick();
}

function paste(kind: string, data: string) {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    const clipboardData = {
        getData: (type: string) => (type === kind ? data : ''),
        files: [],
        items: [],
        types: [kind]
    };
    content().dispatchEvent(Object.assign(event, { clipboardData }));
}

describe('MarkdownField in rich text', () => {
    it('opens the variables in the header, between the buttons and the text', async () => {
        await mountField('one');
        await click('variable');
        const header = find('[data-markdown-header]');
        expect([...header.children]).toEqual([find('[data-markdown-toolbar]'), picker()]);
        expect(header.nextElementSibling?.contains(content())).toBe(true);
        expect(header.nextElementSibling?.contains(area())).toBe(true);
    });

    it.each(['**a** _b_\n\n{{ x.y }} **c', '', 'one\r\ntwo\n', '_**a**_ 2 * 3 {{no var}}'])(
        'opens %j without an update, also when only the selection moves',
        async (text) => {
            const { updates } = await mountField(text);
            editor().view.focus();
            select(1);
            await click('mode');
            await click('mode');
            expect(updates).toEqual([]);
        }
    );

    it('shows bold, italic, lines and variables as rich text', async () => {
        await mountField('**a** _b_\n{{x.y}}');
        expect(content().querySelector('strong')?.textContent).toBe('a');
        expect(content().querySelector('em')?.textContent).toBe('b');
        expect(content().querySelectorAll('p')).toHaveLength(2);
        expect(content().querySelector('[data-variable-chip="x.y"]')?.textContent).toBe('x.y');
        expect(content().getAttribute('aria-label')).toBe('Text');
        expect(area().style.display).toBe('none');
    });

    it('turns a selection bold and italic and back, and shows which marks it has', async () => {
        const { value } = await mountField('one two');
        select(5, 8);
        await click('bold');
        expect(value.value).toBe('one **two**');
        expect(button('bold').getAttribute('aria-pressed')).toBe('true');
        await click('italic');
        expect(value.value).toMatch(/^one (\*\*_two_\*\*|_\*\*two\*\*_)$/);
        await click('bold');
        expect(value.value).toBe('one _two_');
        expect(button('bold').getAttribute('aria-pressed')).toBe('false');
        expect([editor().state.selection.from, editor().state.selection.to]).toEqual([5, 8]);
    });

    it('types bold after a click on Bold with nothing selected, and disables italics inside a word', async () => {
        const { value } = await mountField('one ');
        await click('bold');
        await type('two');
        expect(value.value).toBe('one **two**');
        await click('bold');
        await type(' x');
        expect(value.value).toBe('one **two** x');
        select(2, 3);
        await nextTick();
        expect(button('italic').disabled).toBe(true);
        expect(button('bold').disabled).toBe(false);
    });

    it('turns typed markup into what it means, and back when it stops meaning that', async () => {
        const { value } = await mountField('');
        await type('**a** ');
        expect(value.value).toBe('**a** ');
        expect(content().querySelector('strong')?.textContent).toBe('a');
        await type('{{x.y}}');
        expect(content().querySelector('[data-variable-chip="x.y"]')).not.toBeNull();
        await type(' _b_');
        expect(content().querySelector('em')?.textContent).toBe('b');
        await type('c');
        expect(value.value).toBe('**a** {{x.y}} _b_c');
        expect(content().querySelector('em')).toBeNull();
    });

    it('breaks lines with Enter and Shift+Enter', async () => {
        const { value } = await mountField('ab');
        select(2);
        press(content(), 'Enter');
        press(content(), 'Enter', { shiftKey: true });
        expect(value.value).toBe('a\n\nb');
    });

    it('keeps pasted text to the markup', async () => {
        const { value } = await mountField('');
        paste('text/html', '<h1>Big</h1><p><b>a</b> <u>b</u><br><a href="x">c</a> <i>d</i></p>');
        expect(value.value).toBe('Big\n**a** b\nc _d_');
        await nextTick();
        press(content(), 'z', { ctrlKey: true });
        expect(value.value).toBe('');
        paste('text/plain', '**a**\n\n# {{x.y}}');
        expect(value.value).toBe('**a**\n\n# {{x.y}}');
        expect(content().querySelector('strong')?.textContent).toBe('a');
        expect(content().querySelector('[data-variable-chip]')).not.toBeNull();
    });

    it('inserts a variable picked in the combo box at the text cursor', async () => {
        const { value } = await mountField('Born .');
        editor().view.focus();
        select(6);
        await insertVariable('heritage.name');
        expect(value.value).toBe('Born {{heritage.name}}.');
        expect(picker()).toBeNull();
        expect(document.activeElement).toBe(content());
        expect(content().querySelector('[data-variable-chip="heritage.name"]')).not.toBeNull();
    });

    it('offers the variables as code, sorted, and inserts the first match with Enter', async () => {
        const { value, updates } = await mountField('');
        await click('variable');
        expect(document.activeElement).toBe(pickerInput());
        expect(offered()).toEqual(['heritage.name', 'stats', 'stats.brawn', 'x.y']);
        await search('zzz');
        press(pickerInput(), 'Enter');
        await nextTick();
        expect(updates).toEqual([]);
        await search(' BRAWN');
        expect(offered()).toEqual(['stats.brawn']);
        press(pickerInput(), 'Enter');
        await nextTick();
        expect(value.value).toBe('{{stats.brawn}}');
        expect(picker()).toBeNull();
    });

    it('closes on Escape, on a second click and when focus leaves', async () => {
        const { updates } = await mountField('a');
        const heard = vi.fn();
        document.addEventListener('keydown', heard);
        await click('variable');
        press(pickerInput(), 'Escape');
        await nextTick();
        document.removeEventListener('keydown', heard);
        expect(heard).not.toHaveBeenCalled();
        expect(picker()).toBeNull();
        expect(document.activeElement).toBe(content());

        await click('variable');
        expect(button('variable').getAttribute('aria-expanded')).toBe('true');
        await click('variable');
        expect(picker()).toBeNull();
        expect(document.activeElement).toBe(content());

        await click('variable');
        pickerInput().blur();
        await nextTick();
        expect(picker()).toBeNull();
        expect(updates).toEqual([]);
    });
});

describe('MarkdownField focus', () => {
    it.each([true, false])('keeps focus and the selection on a toolbar click (rich text: %s)', async (rich) => {
        await mountField('one two');
        if (!rich) await click('mode');
        const field = () => (rich ? content() : area());
        field().blur();
        expect(document.activeElement).toBe(document.body);
        await click('bold');
        expect(document.activeElement).toBe(field());
        press(field(), 'z', { ctrlKey: true });
        await nextTick();
        if (rich) select(1, 4);
        else {
            area().setSelectionRange(0, 3);
            document.dispatchEvent(new Event('selectionchange'));
        }
        await nextTick();
        await click('italic');
        expect(document.activeElement).toBe(field());
        if (rich) expect(editor().state.selection.to - editor().state.selection.from).toBe(3);
        else expect(area().value.slice(area().selectionStart, area().selectionEnd)).toBe('one');
    });
});

describe('MarkdownField in Markdown', () => {
    it('switches without changing the text, keeps the selection, and edits show in both', async () => {
        const text = '_**a**_ {{ x.y }}\n\n**b';
        const { value, updates } = await mountField(text);
        select(1, 2);
        await click('mode');
        expect(content().closest<HTMLElement>('.rich-text-editor')?.style.display).toBe('none');
        expect(area().style.display).toBe('');
        expect(area().value).toBe(text);
        expect(area().classList).toContain('text-input--code');
        expect(area().value.slice(area().selectionStart, area().selectionEnd)).toBe('a');
        expect(updates).toEqual([]);

        area().value = `${text}**`;
        area().dispatchEvent(new Event('input'));
        await click('mode');
        expect(content().querySelectorAll('strong')).toHaveLength(2);
        expect(value.value).toBe(`${text}**`);
        expect(document.activeElement).toBe(content());
    });

    it('formats and inserts as plain text', async () => {
        const { value } = await mountField('one two');
        await click('mode');
        area().setSelectionRange(4, 7);
        document.dispatchEvent(new Event('selectionchange'));
        await nextTick();
        await click('bold');
        expect(value.value).toBe('one **two**');
        expect(button('bold').getAttribute('aria-pressed')).toBe('true');
        press(area(), 'b', { ctrlKey: true });
        expect(value.value).toBe('one two');
        area().setSelectionRange(7, 7);
        document.dispatchEvent(new Event('selectionchange'));
        await insertVariable('x.y');
        expect(value.value).toBe('one two{{x.y}}');
        expect(document.activeElement).toBe(area());
        expect(area().selectionStart).toBe(14);
    });
});

describe('MarkdownField undo', () => {
    it('undoes and redoes toolbar changes, across a switch of mode', async () => {
        const { value } = await mountField('_**a**_ b');
        select(3, 4);
        await click('bold');
        expect(value.value).toBe('_**a**_ **b**');
        await click('mode');
        press(area(), 'z', { ctrlKey: true });
        expect(value.value).toBe('_**a**_ b');
        expect(area().value).toBe('_**a**_ b');
        await click('mode');
        press(content(), 'y', { ctrlKey: true });
        await nextTick();
        expect(value.value).toBe('_**a**_ **b**');
        expect(content().querySelectorAll('strong')).toHaveLength(2);
    });

    it('takes the undo keys itself, typing without a pause as one step', async () => {
        const { value } = await mountField('');
        await type('abc');
        for (const field of [content, area]) {
            const undo = press(field(), 'z', { ctrlKey: true });
            // The Designer's undo skips a press that is already handled.
            expect(undo.defaultPrevented).toBe(true);
            expect(value.value).toBe('');
            press(field(), 'Z', { ctrlKey: true, shiftKey: true });
            expect(value.value).toBe('abc');
            press(field(), 'z', { ctrlKey: true });
            press(field(), 'y', { ctrlKey: true });
            expect(value.value).toBe('abc');
            if (field === content) await click('mode');
        }
    });

    it("stands in for the browser's own undo in the text area", async () => {
        const { value } = await mountField('');
        await click('mode');
        area().value = 'a';
        area().dispatchEvent(new Event('input'));
        const event = new InputEvent('beforeinput', { inputType: 'historyUndo', cancelable: true });
        area().dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        expect(value.value).toBe('');
    });
});

describe('MarkdownField changed from outside', () => {
    it.each([true, false])('shows the new text without an update (rich text: %s)', async (rich) => {
        const { value, updates } = await mountField('one');
        if (!rich) await click('mode');
        await type('!');
        updates.length = 0;
        value.value = '**two**';
        await nextTick();
        await nextTick();
        expect(area().value).toBe('**two**');
        if (rich) expect(content().querySelector('strong')?.textContent).toBe('two');
        expect(updates).toEqual([]);
        press(rich ? content() : area(), 'z', { ctrlKey: true });
        expect(value.value).toBe('**two**');
    });
});
