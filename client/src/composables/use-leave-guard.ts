import { useEventListener } from '@/composables/use-event-listener';
import { ref } from 'vue';
import {
    onBeforeRouteLeave,
    onBeforeRouteUpdate,
    useRouter,
    type RouteLocationNormalized,
    type RouteLocationRaw
} from 'vue-router';

/**
 * Stops a page with unsaved changes from being left, in the app or by closing the tab. In the app, `pendingLeave` holds
 * where the player wanted to go, for a dialog that asks: `cancelLeave` stays, `leave` goes there and `saveAndLeave`
 * saves first. Call it in a component inside the page's route.
 */
export function useLeaveGuard(options: {
    dirty: () => boolean;
    save: () => Promise<boolean>;
    onSaveFailed: () => void;
}) {
    const router = useRouter();
    /** Where the player wanted to go when unsaved changes stopped them. */
    const pendingLeave = ref<RouteLocationRaw | null>(null);
    /** Set once the player chose to leave, so the guard lets the navigation through. */
    let leaving = false;
    /** Set while `saveAndLeave` is writing, so a second click doesn't start another save and leave. */
    let saving = false;

    function guard(to: RouteLocationNormalized): boolean {
        if (leaving || !options.dirty()) return true;
        pendingLeave.value = to.fullPath;
        return false;
    }

    onBeforeRouteLeave(guard);
    onBeforeRouteUpdate(guard);
    useEventListener(window, 'beforeunload', (event: BeforeUnloadEvent) => {
        if (!options.dirty()) return;
        event.preventDefault();
        // Older browsers show the prompt only when returnValue is set.
        event.returnValue = '';
    });

    /** Goes to `target` without asking; `before` runs first, already counted as leaving. */
    function leaveTo(target: RouteLocationRaw, before?: () => void) {
        leaving = true;
        before?.();
        void router.push(target).finally(() => {
            leaving = false;
        });
    }

    function cancelLeave() {
        pendingLeave.value = null;
    }

    function leave() {
        const target = pendingLeave.value;
        pendingLeave.value = null;
        if (target !== null) leaveTo(target);
    }

    /** Leaves only once the save succeeded; on failure it stays, with the changes unsaved, and says so. */
    async function saveAndLeave() {
        if (saving) return;
        saving = true;
        try {
            if (await options.save()) leave();
            else {
                cancelLeave();
                options.onSaveFailed();
            }
        } finally {
            saving = false;
        }
    }

    return { pendingLeave, isLeaving: () => leaving, leaveTo, cancelLeave, leave, saveAndLeave };
}
