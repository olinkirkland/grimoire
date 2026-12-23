import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** The width of an element in CSS px, kept up to date while it is mounted. Null until it is measured. */
export function useElementWidth(element: Readonly<Ref<HTMLElement | null>>): Readonly<Ref<number | null>> {
    const width = ref<number | null>(null);
    let observer: ResizeObserver | null = null;

    function measure() {
        // Before layout (and in tests, which have none) the width is 0: not measured.
        width.value = element.value?.clientWidth || null;
    }

    onMounted(() => {
        measure();
        if (!element.value || typeof ResizeObserver === 'undefined') return;
        observer = new ResizeObserver(measure);
        observer.observe(element.value);
    });
    onBeforeUnmount(() => observer?.disconnect());
    return width;
}
