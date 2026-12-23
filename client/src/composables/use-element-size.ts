import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** The width and height of an element in CSS px, kept up to date while it is mounted. Null until measured. */
export function useElementSize(element: Readonly<Ref<HTMLElement | null>>) {
    const width = ref<number | null>(null);
    const height = ref<number | null>(null);
    let observer: ResizeObserver | null = null;

    function measure() {
        // Before layout (and in tests, which have none) the size is 0: not measured.
        width.value = element.value?.clientWidth || null;
        height.value = element.value?.clientHeight || null;
    }

    onMounted(() => {
        measure();
        if (!element.value || typeof ResizeObserver === 'undefined') return;
        observer = new ResizeObserver(measure);
        observer.observe(element.value);
    });
    onBeforeUnmount(() => observer?.disconnect());
    return { width, height };
}
