import { toValue, type MaybeRefOrGetter } from 'vue';
import { useEventListener } from './use-event-listener';

export interface DismissOptions {
    /** Listens only while this is true. */
    open: MaybeRefOrGetter<boolean>;
    close: () => void;
    /** The popup and its control: a press in one of them is not outside. Include teleported parts. */
    inside: () => (Element | null)[];
    /** The event that counts as a press: `pointerdown` as the button goes down, `click` once it is let go. */
    press: 'pointerdown' | 'click';
    /** Turns off closing on a press outside while this is false (default true). */
    pressCloses?: MaybeRefOrGetter<boolean>;
    /**
     * Closes on an Escape that reaches the document, and leaves the key to other listeners. Off by default: a popup
     * that must keep Escape from what is around it (a listbox in a dialog) handles it on its own control instead.
     */
    escape?: boolean;
}

/**
 * Closes a popup on a press outside it and, with `escape`, on Escape. The press is heard in the capture phase, so
 * a control that stops the event still closes the popup.
 */
export function useDismiss({ open, close, inside, press, pressCloses = true, escape = false }: DismissOptions) {
    function onPress(event: Event) {
        const target = event.target;
        if (target instanceof Node && inside().some((element) => element?.contains(target))) return;
        close();
    }

    useEventListener(document, press, onPress, { capture: true, when: () => toValue(open) && toValue(pressCloses) });
    useEventListener(document, 'keydown', (event) => event.key === 'Escape' && close(), {
        when: () => escape && toValue(open)
    });
}
