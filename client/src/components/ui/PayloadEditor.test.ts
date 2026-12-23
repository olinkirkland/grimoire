import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import PayloadEditor from './PayloadEditor.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

let root: HTMLElement;
let unmount: () => void;

function mount(initial: unknown) {
    const value = ref(initial);
    const emitted: unknown[] = [];
    ({ root, unmount } = mountComponent(() =>
        h(PayloadEditor, {
            value: value.value,
            onUpdate: (next: unknown) => {
                emitted.push(next);
                value.value = next;
            }
        })
    ));
    return { value, emitted };
}

const textarea = () => root.querySelector('textarea') as HTMLTextAreaElement;
const error = () => root.querySelector('[data-field-error]');

async function type(text: string) {
    textarea().value = text;
    textarea().dispatchEvent(new Event('input'));
    await nextTick();
}

describe('PayloadEditor', () => {
    it('shows the payload as JSON, or nothing without one', () => {
        mount(['a', 'b']);
        expect(JSON.parse(textarea().value)).toEqual(['a', 'b']);
        unmount();
        mount(undefined);
        expect(textarea().value).toBe('');
    });

    it('saves valid JSON of any kind as it is typed', async () => {
        const { emitted } = mount(undefined);
        await type('{"wises": [1, true, null]}');
        await type('"plain"');
        expect(emitted).toEqual([{ wises: [1, true, null] }, 'plain']);
        expect(error()).toBeNull();
        expect(textarea().getAttribute('aria-invalid')).toBeNull();
    });

    it('shows an error for invalid JSON and saves nothing, keeping what is typed', async () => {
        const { emitted } = mount(['a']);
        await type('["a", ');
        expect(emitted).toEqual([]);
        expect(error()?.textContent).toMatch(/valid JSON/);
        expect(textarea().getAttribute('aria-invalid')).toBe('true');
        expect(textarea().value).toBe('["a", ');
        await type('["a", "b"]');
        expect(emitted).toEqual([['a', 'b']]);
        expect(error()).toBeNull();
    });

    it('saves no payload when emptied', async () => {
        const { emitted } = mount(['a']);
        await type('  ');
        expect(emitted).toEqual([undefined]);
        expect(error()).toBeNull();
    });

    it('follows a change made elsewhere', async () => {
        const { value } = mount(['a']);
        value.value = ['z'];
        await nextTick();
        expect(JSON.parse(textarea().value)).toEqual(['z']);
    });
});
