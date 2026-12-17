const DEFAULT_API_URL = 'https://grimoire-production-006b.up.railway.app';

function getApiUrl(): string {
    const url = import.meta.env.VITE_SHORTENER_URL || DEFAULT_API_URL;
    return url.replace(/\/+$/, '');
}

/** Store an encoded character on the server and return its semantic ID. */
export async function createEntry(body: string): Promise<string> {
    const response = await fetch(`${getApiUrl()}/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ body })
    });

    if (!response.ok) {
        throw new Error(`Failed to create share link (server responded ${response.status} ${response.statusText})`);
    }

    const data = await response.json();
    if (typeof data?.semanticId !== 'string' || !data.semanticId) {
        throw new Error('Failed to create share link (server returned no ID)');
    }
    return data.semanticId;
}

/** Fetch the stored encoded character for a semantic ID. Throws on 404, network errors or bad responses. */
export async function getEntry(semanticId: string): Promise<string> {
    const response = await fetch(`${getApiUrl()}/${encodeURIComponent(semanticId)}`);

    if (!response.ok) {
        throw new Error(`Failed to load share link (server responded ${response.status} ${response.statusText})`);
    }

    const data = await response.json();
    if (typeof data?.data !== 'string' || !data.data) {
        throw new Error('Failed to load share link (server returned no data)');
    }
    return data.data;
}
