import { onBeforeUnmount, onMounted, toValue, watch, type MaybeRefOrGetter } from 'vue';

export interface EventListenerOptions {
    /** Hears the event on its way down, before the elements inside the target do. */
    capture?: boolean;
    /** Listens only while this is true (always when left out). */
    when?: MaybeRefOrGetter<boolean>;
}

type Target<T extends EventTarget> = MaybeRefOrGetter<T | null | undefined>;

/**
 * Adds a listener once the component is mounted and removes it before it unmounts. When the target or `when`
 * changes, the listener follows just before the next render. Call it in `setup`.
 */
export function useEventListener<K extends keyof WindowEventMap>(
    target: Window,
    type: K,
    listener: (event: WindowEventMap[K]) => void,
    options?: EventListenerOptions
): void;
export function useEventListener<K extends keyof DocumentEventMap>(
    target: Document,
    type: K,
    listener: (event: DocumentEventMap[K]) => void,
    options?: EventListenerOptions
): void;
export function useEventListener<K extends keyof MediaQueryListEventMap>(
    target: Target<MediaQueryList>,
    type: K,
    listener: (event: MediaQueryListEventMap[K]) => void,
    options?: EventListenerOptions
): void;
export function useEventListener<K extends keyof HTMLElementEventMap>(
    target: Target<HTMLElement>,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: EventListenerOptions
): void;
export function useEventListener(
    target: Target<EventTarget>,
    type: string,
    // Each overload above ties the event to its type; here it is whichever of them was asked for.
    listener: (event: never) => void,
    { capture = false, when = true }: EventListenerOptions = {}
): void {
    const handler = listener as EventListener;
    const wanted = () => (toValue(when) ? (toValue(target) ?? null) : null);
    let mounted = false;
    let current: EventTarget | null = null;

    function listenOn(next: EventTarget | null) {
        if (next === current) return;
        current?.removeEventListener(type, handler, capture);
        current = next;
        current?.addEventListener(type, handler, capture);
    }

    onMounted(() => {
        mounted = true;
        listenOn(wanted());
    });
    watch(wanted, (next) => {
        if (mounted) listenOn(next);
    });
    onBeforeUnmount(() => {
        mounted = false;
        listenOn(null);
    });
}
