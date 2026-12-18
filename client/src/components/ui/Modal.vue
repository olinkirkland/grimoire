<template>
    <Teleport to="body">
        <Transition name="modal-transition">
            <div
                v-if="open"
                class="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-6 max-md:p-3"
                data-modal-backdrop
                @click.self="emit('close')"
            >
                <div
                    ref="dialog"
                    class="modal relative flex flex-col gap-8 p-8 w-full"
                    role="dialog"
                    aria-modal="true"
                    :aria-labelledby="titleId"
                    tabindex="-1"
                    v-bind="$attrs"
                    @keydown.esc.stop.prevent="emit('close')"
                    @keydown.tab="trapTab"
                >
                    <header class="modal__tab absolute">
                        <h3 :id="titleId" class="modal__title">{{ title }}</h3>
                    </header>
                    <div class="modal__body flex flex-col gap-3">
                        <slot></slot>
                    </div>
                    <div v-if="$slots.actions" class="modal__actions flex flex-wrap justify-end gap-5">
                        <slot name="actions"></slot>
                    </div>
                    <!-- Last in the DOM so the first control (not Close) takes focus; it is placed in the corner. -->
                    <button
                        type="button"
                        class="modal__close absolute flex items-center justify-center"
                        :aria-label="t('Modal.close')"
                        @click="emit('close')"
                    >
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
// A small dialog: a title on a tab, a body and a tray of actions. The parent owns `open`; Escape, a click on the backdrop
// and the parent's own buttons ask it to close. Focus moves in when it opens and goes back when it closes.
// Escape and Tab also work when focus was lost (the focused button was removed): focus is put back in the dialog.
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';

/** Open dialogs, the last one on top: only it answers keys that reach the document. */
const openStack: symbol[] = [];

// Extra attributes (data-*, classes) go on the dialog, not the teleport.
defineOptions({ inheritAttrs: false });

const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const titleId = useId();
const dialog = ref<HTMLElement | null>(null);
let returnFocus: HTMLElement | null = null;

const FOCUSABLE =
    'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function focusables(): HTMLElement[] {
    return dialog.value ? Array.from(dialog.value.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
}

/** Keeps Tab inside the dialog: past the last control it wraps to the first, and back. */
function trapTab(event: KeyboardEvent) {
    const items = focusables();
    if (!items.length) {
        event.preventDefault();
        return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog.value)) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
    }
}

const self = Symbol('modal');

function isTop(): boolean {
    return openStack[openStack.length - 1] === self;
}

/** Focus fell out of the dialog (to the body, as when the focused control was removed): bring it back in. */
function recoverFocus() {
    const active = document.activeElement;
    if (!dialog.value || !isTop() || (active && active !== document.body && active.isConnected)) return;
    (focusables()[0] ?? dialog.value).focus();
}

/** Keys that reach the document because nothing inside the dialog has focus. */
function onDocumentKeydown(event: KeyboardEvent) {
    if (!isTop() || !dialog.value || dialog.value.contains(event.target as Node | null)) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        emit('close');
    } else if (event.key === 'Tab') {
        event.preventDefault();
        (focusables()[0] ?? dialog.value).focus();
    }
}

// Re-rendered rows can take the focused control away without any focus event, so watch the dialog's content.
let observer: MutationObserver | null = null;

function attach() {
    if (!openStack.includes(self)) openStack.push(self);
    document.addEventListener('keydown', onDocumentKeydown);
    if (dialog.value && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(recoverFocus);
        observer.observe(dialog.value, { childList: true, subtree: true });
    }
}

function detach() {
    const index = openStack.indexOf(self);
    if (index !== -1) openStack.splice(index, 1);
    document.removeEventListener('keydown', onDocumentKeydown);
    observer?.disconnect();
    observer = null;
}

function restoreFocus() {
    if (returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
}

watch(
    () => props.open,
    async (open) => {
        if (open) {
            returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            await nextTick();
            if (!props.open) return;
            attach();
            (focusables()[0] ?? dialog.value)?.focus();
        } else {
            detach();
            restoreFocus();
        }
    },
    { immediate: true }
);

onBeforeUnmount(() => {
    detach();
    restoreFocus();
});
</script>

<style scoped lang="scss">
// Opening and closing: the backdrop and the dialog fade together; on mobile the dialog also slides up 2rem, as in
// the legacy app.
.modal-transition-enter-active,
.modal-transition-leave-active {
    transition: opacity 0.2s ease;

    .modal {
        transition: all 0.2s ease;
    }
}

.modal-transition-enter-from,
.modal-transition-leave-to {
    opacity: 0;

    @media (max-width: 767px) {
        .modal {
            transform: translateY(2rem);
        }
    }
}

// A closing dialog takes no more clicks.
.modal-transition-leave-active {
    pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
    .modal-transition-enter-active,
    .modal-transition-leave-active {
        transition: none;

        .modal {
            transition: none;
        }
    }
}

.modal-backdrop {
    background-color: rgba(0, 0, 0, 0.4);
}

// The title is a tab rising from the dialog's top-left edge; the dialog's top-left corner is square under it.
.modal {
    max-width: 44rem;
    margin-top: 3.6rem; // room for the tab
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    border-top-left-radius: 0;
    box-shadow: var(--shadow-lg);

    &:focus {
        outline: none;
    }
}

.modal__tab {
    left: -1px;
    bottom: 100%;
    max-width: calc(100% - 4rem);
    padding: 0.9rem 2rem 0.8rem;
    background-color: var(--surface);
    border: 1px solid var(--surface-border);
    border-bottom: 0;
    border-radius: var(--radius) var(--radius) 0 0;
}

.modal__title {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.6rem;
    text-transform: none; // sentence case, not the global uppercase h3
    letter-spacing: normal;
    color: var(--primary-dark);
    overflow-wrap: anywhere;

    :deep(i) {
        color: var(--surface-dark);
    }
}

.modal__close {
    top: 0.6rem;
    right: 0.6rem;
    width: 3.2rem;
    height: 3.2rem;
    background: transparent;
    cursor: pointer;
    color: var(--surface-dark);
    border-radius: var(--radius);

    &:hover {
        color: var(--primary-dark);
        background: var(--overlay);
    }
}

.modal__body {
    padding-right: 2.4rem; // clear of the close button
}

// A recessed tray, pulled out toward the dialog's edges.
.modal__actions {
    margin: 0 -0.8rem -0.8rem;
    padding: 1.2rem 1.2rem 1.4rem;
    background-color: var(--surface);
    border-radius: var(--radius);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.12);
}
</style>
