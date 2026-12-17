/** Browser file and clipboard helpers: the only place that downloads files or writes the clipboard. */

/** Starts a download of `value` as pretty-printed JSON. */
export function downloadJson(fileName: string, value: unknown) {
    const blob = new Blob([JSON.stringify(value, null, 4)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoked later: some browsers start the download only after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The text of a picked file, or null if it couldn't be read. */
export async function readFileText(file: Blob): Promise<string | null> {
    try {
        return await file.text();
    } catch {
        return null;
    }
}

/** Returns false when the clipboard isn't available or refuses. */
export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}
