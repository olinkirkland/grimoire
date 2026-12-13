const DEFAULT_API_URL = 'https://grimoire-production-006b.up.railway.app';

function getApiUrl(): string {
    const url = import.meta.env.VITE_SHORTENER_URL || DEFAULT_API_URL;
    return url.replace(/\/+$/, '');
}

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
