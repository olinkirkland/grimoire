export type JsonPathSegment = string | number;

const PLAIN_KEY = /^[A-Za-z0-9_$-]+$/;

/**
 * Formats a path such as `['steps', 2, 'blocks', 1, 'bind']` as `steps[2].blocks[1].bind`.
 * Keys that contain dots or other special characters are quoted: `fields["heritage.name"]`.
 */
export function formatJsonPath(path: readonly PropertyKey[]): string {
    let out = '';
    for (const segment of path) {
        if (typeof segment === 'number') {
            out += `[${segment}]`;
        } else {
            const key = String(segment);
            if (PLAIN_KEY.test(key)) out += out ? `.${key}` : key;
            else out += `[${JSON.stringify(key)}]`;
        }
    }
    return out;
}
