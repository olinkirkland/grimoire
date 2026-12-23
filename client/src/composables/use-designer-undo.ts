import { useEventListener } from '@/composables/use-event-listener';
import { useDesignerStore } from '@/store/designer-store';
import { onBeforeUnmount } from 'vue';

const NON_TEXT_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image']);

/** Whether typing in `target` is the browser's to undo: a text input, a textarea or editable content. */
function isTextField(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(target.type);
    if (target instanceof HTMLTextAreaElement) return true;
    return target.closest('[contenteditable]:not([contenteditable="false"])') !== null;
}

/**
 * The Designer's undo keys and typing steps. Ctrl+Z (Cmd+Z) undoes; Ctrl+Shift+Z and Ctrl+Y redo. The keys are left
 * to the browser inside text fields, and ignored while a dialog is open or in Test mode. Changes made while one text
 * field keeps focus are one undo step. Call it in `setup`.
 */
export function useDesignerUndo() {
    const designer = useDesignerStore();
    let typing = false;

    function endTyping() {
        if (!typing) return;
        typing = false;
        designer.endGroup();
    }

    useEventListener(document, 'focusin', (event) => {
        endTyping();
        if (!isTextField(event.target)) return;
        typing = true;
        designer.beginGroup();
    });
    useEventListener(document, 'focusout', endTyping);

    useEventListener(document, 'keydown', (event) => {
        if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey) return;
        const key = event.key.toLowerCase();
        const redo = (key === 'z' && event.shiftKey) || (key === 'y' && !event.shiftKey);
        const undo = key === 'z' && !event.shiftKey;
        if (!redo && !undo) return;
        if (isTextField(event.target) || document.querySelector('[data-modal-backdrop]')) return;
        if (designer.mode !== 'edit') return;
        event.preventDefault();
        if (redo) designer.redo();
        else designer.undo();
    });

    onBeforeUnmount(endTyping);
}
