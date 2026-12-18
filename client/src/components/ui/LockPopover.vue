<template>
    <span ref="root" class="lock-popover relative inline-flex">
        <Button icon :aria-label="label" :aria-expanded="open" @click="open = !open">
            <i class="fas fa-lock"></i>
        </Button>
        <template v-if="open">
            <!-- On mobile the panel is a modal: a backdrop behind it closes it. -->
            <div class="lock-popover__backdrop fixed inset-0 z-40 hidden max-md:block" @click="close"></div>
            <div
                role="dialog"
                :aria-label="label"
                class="lock-popover__panel absolute right-0 top-full z-50 mt-2 p-4 flex flex-col gap-2 max-md:fixed max-md:inset-x-4 max-md:top-1/3 max-md:mt-0"
            >
                <p v-for="(message, index) in messages" :key="index">{{ message }}</p>
                <span class="hidden max-md:flex justify-end">
                    <Button @click="close">{{ closeLabel }}</Button>
                </span>
            </div>
        </template>
    </span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import Button from './Button.vue';

/** A lock button that explains why something is unavailable: a popover on desktop, a modal on mobile. */
defineProps<{ messages: string[]; label: string; closeLabel: string }>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);

function close() {
    open.value = false;
}

function onDocumentClick(event: MouseEvent) {
    if (root.value && event.target instanceof Node && !root.value.contains(event.target)) close();
}

function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') close();
}

function listen(on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('click', onDocumentClick as EventListener, true);
    document[method]('keydown', onKey as EventListener);
}

watch(open, listen);
onBeforeUnmount(() => listen(false));
</script>

<style scoped lang="scss">
.lock-popover__panel {
    width: 28rem;
    max-width: calc(100vw - 4rem);
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    box-shadow: var(--shadow-md);
    text-align: left;

    @media (max-width: 767px) {
        width: auto;
        max-width: none;
    }
}

// Slides in a few px from the button it opens below, like the legacy tooltips (keyframes copied from there).
.lock-popover__panel {
    animation: slide-in-bottom 0.2s ease-out;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
}

@keyframes slide-in-bottom {
    0% {
        transform: translateY(-5px);
        opacity: 0;
    }
    100% {
        transform: translateY(0);
        opacity: 1;
    }
}

.lock-popover__backdrop {
    background-color: rgba(0, 0, 0, 0.3);
}
</style>
