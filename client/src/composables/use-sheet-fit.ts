import type { SheetBox } from '@/schema/sheet';
import {
    continuationCapacity,
    fits,
    fitSizes,
    flows,
    isDrawnLeaf,
    LINE_OVERLAP,
    splitSlices,
    type Slice
} from '@/utils/sheet/sheet-fit';
import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

/** How one box ended up: its text size, the stretches of content (more than one: the rest goes on extra pages). */
export interface BoxFit {
    pt: number | null;
    slices: Slice[];
}

/**
 * Makes a box's content fit: shrinks its text in steps, and if it still doesn't fit at the smallest size, cuts it
 * into slices between items for extra pages. Measured at true size on `[data-sheet-body]` (offsets, which a preview's
 * scale doesn't change), after the fonts load and again whenever `watched` changes. jsdom has no layout, so
 * without a height everything counts as fitting. The decisions themselves are in `utils/sheet/sheet-fit.ts`.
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

    /** Positions in CSS px from the top of the content, whatever scale the preview is shown at. */
    function geometry(content: HTMLElement) {
        const box = content.getBoundingClientRect();
        const ratio = box.height / (content.offsetHeight || 1) || 1;
        return { toLocal: (y: number) => (y - box.top) / ratio };
    }

    /** Tops of items and paragraphs: where a cut is cleanest. */
    function breaks(content: HTMLElement): number[] {
        const { toLocal } = geometry(content);
        return [...content.querySelectorAll<HTMLElement>('[data-sheet-item], p, li, h1, h2, h3, h4, blockquote')].map(
            (item) => toLocal(item.getBoundingClientRect().top)
        );
    }

    /**
     * Every line of text and every drawn thing (bubbles, boxes) as a stretch that a cut must not cross, and how much
     * neighboring lines may overlap (a fraction of the shortest line, whatever size its text is).
     */
    function blocks(content: HTMLElement): { list: Slice[]; overlap: number } {
        const { toLocal } = geometry(content);
        const list: Slice[] = [];
        let shortest = Infinity;
        const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue;
            range.selectNodeContents(node);
            for (const rect of range.getClientRects()) {
                list.push({ start: toLocal(rect.top), end: toLocal(rect.bottom) });
                shortest = Math.min(shortest, toLocal(rect.bottom) - toLocal(rect.top));
            }
        }
        for (const element of content.querySelectorAll<HTMLElement>('*')) {
            if (!isDrawnLeaf(element)) continue;
            const rect = element.getBoundingClientRect();
            if (rect.height > 0) list.push({ start: toLocal(rect.top), end: toLocal(rect.bottom) });
        }
        return { list, overlap: Number.isFinite(shortest) ? shortest * LINE_OVERLAP : 0 };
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
            // Stops quietly when the box went (another page was shown) or a newer measure began.
            if (current !== run || !body.value || !content.value) return;
            if (fits(content.value.offsetHeight, room)) return finish({ pt: size, slices: [] });
        }
        const smallest = fitSizes().at(-1) ?? null;
        const chrome = box.h * options.pageHeight() - room;
        const lineHeight = parseFloat(getComputedStyle(content.value).lineHeight) || (smallest ?? 8) * 1.667;
        const drawn = blocks(content.value);
        const slices = splitSlices(
            content.value.offsetHeight,
            breaks(content.value),
            [room, continuationCapacity(options.pageHeight(), chrome)],
            lineHeight,
            drawn.list,
            drawn.overlap
        );
        finish({ pt: smallest, slices });
    }

    function start() {
        if (options.enabled()) void measure();
    }
    onMounted(start);
    // A measure still going when the box unmounts is cancelled.
    onBeforeUnmount(() => {
        run++;
    });
    watch(options.watched, start);
    return { pt, slice };
}
