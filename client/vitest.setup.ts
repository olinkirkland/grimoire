import { memoryBackend } from '@/utils/storage/idb';
import { setStorageBackend } from '@/utils/storage/storage-util';
import { beforeEach, vi } from 'vitest';

// Transitions finish at once in tests, like Vue Test Utils' transition stubs: <Transition> renders its child and
// <TransitionGroup> its tag, so entering and leaving content is swapped straight away. The test run loads no styles,
// so real transitions would only add frame delays. A test file can call `vi.unmock('vue')` to use the real ones.
vi.mock('vue', async (importOriginal) => {
    const vue = await importOriginal<typeof import('vue')>();
    const transitionProps = ['name', 'mode', 'appear', 'css', 'type', 'duration', 'tag', 'moveClass'];
    const Transition = vue.defineComponent({
        name: 'Transition',
        props: transitionProps,
        setup:
            (_, { slots }) =>
            () =>
                slots.default?.()
    });
    const TransitionGroup = vue.defineComponent({
        name: 'TransitionGroup',
        props: transitionProps,
        setup:
            (props, { slots }) =>
            () =>
                typeof props.tag === 'string' ? vue.h(props.tag, slots.default?.()) : slots.default?.()
    });
    return { ...vue, Transition, TransitionGroup };
});

// Saved data lives in IndexedDB, which jsdom lacks: every test starts with an empty, in-memory database, already
// loaded, so stores read what a test seeds (test/test-storage.ts) at once. The browser's own storage starts empty too.
beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setStorageBackend(memoryBackend(), true);
});
