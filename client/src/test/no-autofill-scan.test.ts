import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every text field in a component carries `v-bind="NO_AUTOFILL"` (or spreads it into a `v-bind` object), so
// browsers and password managers never fill game content. Inputs that take no typed text are exempt.
const COMPONENTS = join(__dirname, '..', 'components');
const NON_TEXT_TYPES = new Set(['checkbox', 'radio', 'file', 'hidden', 'range', 'color', 'submit', 'button', 'reset']);

function vueFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return vueFiles(path);
        return path.endsWith('.vue') ? [path] : [];
    });
}

/** The opening `<input ...>` / `<textarea ...>` tags of a file, read so a `>` inside a quoted value is skipped. */
function fieldTags(source: string): string[] {
    const template = source.split(/<script\b/)[0];
    const tags: string[] = [];
    const opener = /<(input|textarea)\b/g;
    for (let match = opener.exec(template); match; match = opener.exec(template)) {
        let quote: string | null = null;
        let index = match.index;
        while (index < template.length) {
            const char = template[index];
            if (quote) {
                if (char === quote) quote = null;
            } else if (char === '"' || char === "'") quote = char;
            else if (char === '>') break;
            index += 1;
        }
        tags.push(template.slice(match.index, index + 1));
    }
    return tags;
}

function needsNoAutofill(tag: string): boolean {
    if (tag.startsWith('<textarea')) return true;
    const type = /\stype="([^"]*)"/.exec(tag)?.[1];
    return !type || !NON_TEXT_TYPES.has(type);
}

function hasNoAutofill(tag: string): boolean {
    return /\sv-bind="[^"]*\bNO_AUTOFILL\b[^"]*"/.test(tag);
}

describe('no autofill anywhere', () => {
    it('reads tags with a quoted ">" and tells text fields from other inputs', () => {
        const tags = fieldTags('<template><input :a="b > c" type="file"><textarea v-bind="NO_AUTOFILL" /></template>');
        expect(tags).toHaveLength(2);
        expect(needsNoAutofill(tags[0])).toBe(false);
        expect(needsNoAutofill(tags[1])).toBe(true);
        expect(hasNoAutofill(tags[1])).toBe(true);
        expect(needsNoAutofill('<input type="search">')).toBe(true);
    });

    it('every text <input> and <textarea> in components binds NO_AUTOFILL', () => {
        const files = vueFiles(COMPONENTS);
        expect(files.length).toBeGreaterThan(10);
        const missing = files.flatMap((file) =>
            fieldTags(readFileSync(file, 'utf-8'))
                .filter((tag) => needsNoAutofill(tag) && !hasNoAutofill(tag))
                .map((tag) => `${relative(COMPONENTS, file)}: ${tag.replace(/\s+/g, ' ')}`)
        );
        expect(missing).toEqual([]);
    });
});
