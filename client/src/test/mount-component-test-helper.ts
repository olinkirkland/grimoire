// Test helper that mounts a component the way the app does and takes it down again after each test.
import i18n from '@/i18n/locale';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { afterEach } from 'vitest';
import { createApp, type Component, type Plugin } from 'vue';
import type { Router } from 'vue-router';

export interface MountOptions {
    /** `true` for a new Pinia, or the one the test already set up (see `freshPinia`). None when left out. */
    pinia?: Pinia | true;
    router?: Router;
    /** The translations; the app's own when left out. */
    i18n?: Plugin;
    /** Anything else to install, after the others. */
    plugins?: Plugin[];
}

export interface Mounted {
    /** The element the component is mounted in, attached to the body. */
    root: HTMLElement;
    /** Takes it down before the test ends (it happens by itself afterward). */
    unmount: () => void;
}

const mounted = new Set<() => void>();

// Registered for every test file that imports this. A file's own hooks run first, so they still see the page.
afterEach(() => {
    for (const unmount of [...mounted]) unmount();
});

/** A new Pinia, made the active one, for a test that fills its stores before mounting. */
export function freshPinia(): Pinia {
    const pinia = createPinia();
    setActivePinia(pinia);
    return pinia;
}

/**
 * Mounts a component in a new element at the end of the body, with the app's translations. To pass props or slots,
 * give a render function: `mountComponent(() => h(Modal, { open: open.value }))` draws again as its refs change.
 */
export function mountComponent(component: Component, options: MountOptions = {}): Mounted {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp(component);
    app.use(options.i18n ?? i18n);
    if (options.pinia) app.use(options.pinia === true ? freshPinia() : options.pinia);
    if (options.router) app.use(options.router);
    for (const plugin of options.plugins ?? []) app.use(plugin);

    function unmount() {
        if (!mounted.delete(unmount)) return;
        app.unmount();
        root.remove();
    }
    mounted.add(unmount);
    app.mount(root);
    return { root, unmount };
}
