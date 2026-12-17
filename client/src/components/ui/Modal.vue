<template>
    <Teleport to="body">
        <div
            v-if="open"
            class="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-6 max-md:p-3"
            data-modal-backdrop
            @click.self="emit('close')"
        >
            <div
                ref="dialog"
                class="modal flex flex-col gap-5 p-6 w-full"
                role="dialog"
                aria-modal="true"
                :aria-labelledby="titleId"
                tabindex="-1"
                v-bind="$attrs"
                @keydown.esc.stop.prevent="emit('close')"
                @keydown.tab="trapTab"
            >
                <h3 :id="titleId" class="modal__title">{{ title }}</h3>
                <div class="modal__body flex flex-col gap-3">
                    <slot></slot>
                </div>
                <div v-if="$slots.actions" class="modal__actions flex flex-wrap justify-end gap-3">
                    <slot name="actions"></slot>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
// A small dialog: a title, a body and a row of actions. The parent owns `open`; Escape, a click on the backdrop
// and the parent's own buttons ask it to close. Focus moves in when it opens and goes back when it closes.
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';

// Extra attributes (data-*, classes) go on the dialog, not the teleport.
defineOptions({ inheritAttrs: false });

const props = defineProps<{ open: boolean; title: string }>();
const emit = defineEmits<{ close: [] }>();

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
            (focusables()[0] ?? dialog.value)?.focus();
        } else {
            restoreFocus();
        }
    },
    { immediate: true }
);

onBeforeUnmount(restoreFocus);
</script>

<style scoped lang="scss">
.modal-backdrop {
    background-color: rgba(0, 0, 0, 0.4);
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

.modal__title {
    font-size: 1.6rem;
    color: var(--primary-dark);
}
</style>
