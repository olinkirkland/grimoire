<template>
    <span ref="anchor" hidden aria-hidden="true"></span>
    <Teleport to="body">
        <Transition name="modal-transition">
            <div
                v-if="open"
                class="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-6 max-md:p-3"
                data-modal-backdrop
                :data-theme="theme"
                @click.self="emit('close')"
            >
                <div
                    ref="dialog"
                    class="modal relative flex flex-col w-full"
                    role="dialog"
                    aria-modal="true"
                    :aria-labelledby="titleId"
                    tabindex="-1"
                    v-bind="$attrs"
                    @keydown.esc.stop.prevent="emit('close')"
                    @keydown.tab="trapTab"
                >
                    <header class="modal__header flex items-center justify-between gap-3 p-5">
                        <h3 :id="titleId" class="modal__title">{{ title }}</h3>
                        <button
                            type="button"
                            class="modal__close flex items-center justify-center shrink-0"
                            data-modal-close
                            :aria-label="t('Modal.close')"
                            @click="emit('close')"
                        >
                            <i class="fas fa-times"></i>
                        </button>
                    </header>
                    <div class="modal__body flex flex-col gap-3 p-5">
                        <slot></slot>
                    </div>
                    <div v-if="$slots.actions" class="modal__actions flex flex-wrap justify-end gap-5 m-3 p-3">
                        <slot name="actions"></slot>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
// A small dialog: a header (title, with the X close button at the far right), a body and a tray of actions. The parent owns `open`; Escape, a click on the backdrop
// and the parent's own buttons ask it to close. It is teleported to <body> but shows the theme of the place its <Modal> sits in
// (read from a hidden marker left there each time it opens), so a Haunted City page gets a Haunted City dialog. Focus moves in when it opens and goes back when it closes.
// Escape and Tab also work when focus was lost (the focused button was removed): focus is put back in the dialog.
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useEventListener } from '@/composables/use-event-listener';
import { themeAround } from '@/utils/theme';

/** Open dialogs, the last one on top: only it answers keys that reach the document. */
const openStack: symbol[] = [];

// Extra attributes (data-*, classes) go on the dialog, not the teleport.
defineOptions({ inheritAttrs: false });

const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const titleId = useId();
const dialog = ref<HTMLElement | null>(null);
const anchor = ref<HTMLElement | null>(null);
/** The theme around the marker, read just before the dialog renders. Nothing around it: the app's own (Grimwild Light). */
const theme = ref<string | undefined>();

function readTheme() {
    theme.value = themeAround(anchor.value);
}
let returnFocus: HTMLElement | null = null;

const FOCUSABLE =
    'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function focusables(): HTMLElement[] {
    return dialog.value ? Array.from(dialog.value.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
}

/** The first control that is not the X, so the dialog's own content takes focus first; the X when it is all there is. */
function firstControl(): HTMLElement | undefined {
    const items = focusables();
    return items.find((item) => !item.hasAttribute('data-modal-close')) ?? items[0];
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
    (firstControl() ?? dialog.value).focus();
}

/** Whether the open dialog has rendered, so keys and changes to its content are watched. */
const attached = ref(false);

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

useEventListener(document, 'keydown', onDocumentKeydown, { when: attached });

// Re-rendered rows can take the focused control away without any focus event, so watch the dialog's content.
let observer: MutationObserver | null = null;

function attach() {
    if (!openStack.includes(self)) openStack.push(self);
    attached.value = true;
    if (dialog.value && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(recoverFocus);
        observer.observe(dialog.value, { childList: true, subtree: true });
    }
}

function detach() {
    const index = openStack.indexOf(self);
    if (index !== -1) openStack.splice(index, 1);
    attached.value = false;
    observer?.disconnect();
    observer = null;
}

function restoreFocus() {
    if (returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
}

// Before the dialog renders (watchers run ahead of the render), so it never shows a frame in the wrong theme.
watch(
    () => props.open,
    (open) => {
        if (open) readTheme();
    },
    { flush: 'pre' }
);
onMounted(() => {
    if (props.open) readTheme(); // opened from the start: the marker only exists now
});

watch(
    () => props.open,
    async (open) => {
        if (open) {
            returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            await nextTick();
            if (!props.open) return;
            attach();
            (firstControl() ?? dialog.value)?.focus();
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
    background-color: var(--backdrop, rgba(0, 0, 0, 0.4));
}

.modal {
    max-width: 44rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-lg);

    &:focus {
        outline: none;
    }
}

.modal__header {
    border-bottom: 1px solid var(--surface-border);
}

.modal__title {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.6rem;
    text-transform: none; // sentence case, not the global uppercase h3
    letter-spacing: normal;
    color: var(--ink);
    overflow-wrap: anywhere;

    :deep(i) {
        color: var(--surface-dark);
    }
}

.modal__close {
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

// A recessed tray, pulled out toward the dialog's edges.
.modal__actions {
    background-color: var(--surface);
    border-radius: var(--radius);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.12);
}
</style>
