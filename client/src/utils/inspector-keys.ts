export type InspectorKeyAction = 'toggle' | 'close' | null;

/** True when typing in this element must not trigger shortcuts. */
export function isTextEntry(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable || target.closest('[contenteditable]:not([contenteditable="false"])')) return true;
    return (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
    );
}

/** What a key press means for the JSON inspector: `~` toggles it, Esc closes it. */
export function inspectorKeyAction(event: KeyboardEvent, open: boolean): InspectorKeyAction {
    if (event.key === 'Escape') return open ? 'close' : null;
    if (event.code !== 'Backquote' || event.ctrlKey || event.metaKey || event.altKey) return null;
    if (event.repeat || isTextEntry(event.target)) return null;
    return 'toggle';
}
