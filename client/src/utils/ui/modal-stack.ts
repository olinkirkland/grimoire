/**
 * Open modal dialogs across the whole app, the last one on top. One stack is shared by every Modal, so when a dialog
 * opens over another only the top one answers keys that reach the document.
 */
const stack: symbol[] = [];

/** The top dialog as of the first dialog to ask about each key event, so the event has one answer for every dialog. */
const topForEvent = new WeakMap<Event, symbol | undefined>();

/** Puts a dialog on top of the stack. A dialog already in the stack keeps its place. */
export function pushModal(id: symbol): void {
    if (!stack.includes(id)) stack.push(id);
}

/** Takes a dialog out of the stack, wherever it is. */
export function removeModal(id: symbol): void {
    const index = stack.indexOf(id);
    if (index !== -1) stack.splice(index, 1);
}

/** Whether the dialog is on top right now. */
export function isTopModal(id: symbol): boolean {
    return stack[stack.length - 1] === id;
}

/**
 * Whether the dialog was on top when this key event started. Every dialog hears the same event, and one that closes on it
 * leaves the stack during it, so the dialog beneath must not also take the event as its own.
 */
export function isTopModalFor(id: symbol, event: Event): boolean {
    if (!topForEvent.has(event)) topForEvent.set(event, stack[stack.length - 1]);
    return topForEvent.get(event) === id;
}
