import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

/**
 * Whether an element's one-line text is cut off (`text-overflow: ellipsis`), for a tooltip that shows the whole text
 * only then. It follows the element's size and its `text`; call `measure` for anything else (such as on hover).
 */
export function useCutOff(element: Readonly<Ref<HTMLElement | null>>, text: () => string | undefined) {
    const cutOff = ref(false);
    let observer: ResizeObserver | undefined;

    function measure() {
        const el = element.value;
        cutOff.value = !!el && el.scrollWidth > el.clientWidth;
    }

    watch(
        element,
        (el) => {
            observer?.disconnect();
            if (!el || typeof ResizeObserver === 'undefined') return;
            observer = new ResizeObserver(measure);
            observer.observe(el);
        },
        { flush: 'post' }
    );
    watch([element, text], measure, { flush: 'post' });
    onBeforeUnmount(() => observer?.disconnect());
    return { cutOff, measure };
}
