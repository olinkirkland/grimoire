import type { SheetBox } from '@/schema/sheet';
import { mountComponent } from '@/utils/mount-component-test-helper';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { useSheetFit } from './use-sheet-fit';

const BOX = { x: 0, y: 0, w: 0.5, h: 0.2, style: 'plain', content: { kind: 'text', body: 'Hi' } } as SheetBox;

describe('useSheetFit', () => {
    it('stops quietly when its box unmounts while it measures', async () => {
        const errors: unknown[] = [];
        const onError = (event: PromiseRejectionEvent) => errors.push(event.reason);
        window.addEventListener('unhandledrejection', onError);
        // A body with room and content too tall for it, so every text size is tried in turn.
        const client = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
        const offset = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(1000);
        const fit = vi.fn();
        const shown = ref(true);
        const Inner = defineComponent({
            setup() {
                const body = ref<HTMLElement | null>(null);
                const content = ref<HTMLElement | null>(null);
                useSheetFit({
                    box: () => BOX,
                    pageHeight: () => 1000,
                    watched: () => [],
                    body,
                    content,
                    enabled: () => true,
                    onFit: fit
                });
                return () => h('div', { ref: body }, [h('div', { ref: content })]);
            }
        });
        try {
            mountComponent(() => (shown.value ? h(Inner) : h('div')));
            await nextTick();
            await nextTick();
            shown.value = false;
            await nextTick();
            await new Promise((resolve) => setTimeout(resolve, 20));
            expect(errors).toEqual([]);
            // Nothing finished for the unmounted box.
            expect(fit).not.toHaveBeenCalled();
        } finally {
            client.mockRestore();
            offset.mockRestore();
            window.removeEventListener('unhandledrejection', onError);
        }
    });
});
