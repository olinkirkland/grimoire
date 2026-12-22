/** How open tabs tell each other what they saved. Only `storage-core.ts` uses it; tests swap in their own. */
export interface TabChannel {
    /** Tells the other tabs that these database keys changed. */
    post(keys: string[]): void;
    /** Calls back with the keys another tab says it changed. */
    listen(callback: (keys: string[]) => void): void;
}

const CHANNEL_NAME = 'grimoire-storage';

/** The browser's channel between tabs, or null where it is missing (tabs then catch up when they are shown again). */
export function openTabChannel(): TabChannel | null {
    if (typeof BroadcastChannel === 'undefined') return null;
    try {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        return {
            post: (keys) => channel.postMessage(keys),
            listen: (callback) => {
                channel.onmessage = ({ data }: MessageEvent<unknown>) => {
                    if (Array.isArray(data)) callback(data.filter((key): key is string => typeof key === 'string'));
                };
            }
        };
    } catch {
        // Can throw when storage is blocked, like the rest of it.
        return null;
    }
}
