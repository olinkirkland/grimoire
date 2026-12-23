import type { SheetBox } from '@/schema/sheet';
import { continuationCapacity, fits, fitSizes, flows, splitSlices, type Slice } from '@/utils/sheet-fit';
import { nextTick, onMounted, ref, watch, type Ref } from 'vue';

/** How one box ended up: its text size, the stretches of content (more than one: the rest goes on extra pages). */
export interface BoxFit {
    pt: number | null;
    slices: Slice[];
}

/**
 * Makes a box's content fit: shrinks its text in steps, and if it still doesn't fit at the smallest size, cuts it
 * into slices between items for extra pages. Measured at true size on `[data-sheet-body]` (offsets, which a preview's
 * scale doesn't change), after the fonts load and again whenever `watched` changes. jsdom has no layout, so
 * without a height everything counts as fitting. The decisions themselves are in `utils/sheet-fit.ts`.
 */
export function useSheetFit(options: {
    box: () => SheetBox;
    pageHeight: () => number;
    watched: () => unknown[];
    body: Readonly<Ref<HTMLElement | null>>;
    content: Readonly<Ref<HTMLElement | null>>;
    enabled: () => boolean;
    onFit: (fit: BoxFit) => void;
}) {
    const pt = ref<number | null>(null);
    const slice = ref<Slice | null>(null);
    let run = 0;

    function finish(fit: BoxFit) {
        pt.value = fit.pt;
        slice.value = fit.slices.length > 1 ? (fit.slices[0] ?? null) : null;
        options.onFit(fit);
    }

    function capacity(body: HTMLElement): number {
        const style = getComputedStyle(body);
        return body.clientHeight - parseFloat(style.paddingTop || '0') - parseFloat(style.paddingBottom || '0');
    }

    function breaks(content: HTMLElement): number[] {
        const ratio = content.getBoundingClientRect().height / (content.offsetHeight || 1) || 1;
        const top = content.getBoundingClientRect().top;
        return [...content.querySelectorAll<HTMLElement>('[data-sheet-item]')].map(
            (item) => (item.getBoundingClientRect().top - top) / ratio
        );
    }

    async function measure() {
        const current = ++run;
        const box = options.box();
        pt.value = null;
        slice.value = null;
        await nextTick();
        if (!flows(box.content.kind)) return finish({ pt: null, slices: [] });
        await document.fonts?.ready;
        const { body, content } = options;
        if (current !== run || !body.value || !content.value || !body.value.clientHeight) {
            if (current === run) finish({ pt: null, slices: [] });
            return;
        }
        const room = capacity(body.value);
        for (const size of fitSizes()) {
            pt.value = size;
            await nextTick();
            if (current !== run) return;
            if (fits(content.value.offsetHeight, room)) return finish({ pt: size, slices: [] });
        }
        const smallest = fitSizes().at(-1) ?? null;
        const chrome = box.h * options.pageHeight() - room;
        const lineHeight = parseFloat(getComputedStyle(content.value).lineHeight) || (smallest ?? 8) * 1.667;
        const slices = splitSlices(
            content.value.offsetHeight,
            breaks(content.value),
            [room, continuationCapacity(options.pageHeight(), chrome)],
            lineHeight
        );
        finish({ pt: smallest, slices });
    }

    function start() {
        if (options.enabled()) void measure();
    }
    onMounted(start);
    watch(options.watched, start);
    return { pt, slice };
}
