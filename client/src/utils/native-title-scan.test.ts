import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// No native `title` hover text (#145): controls show hints with `v-tooltip` (directives/tooltip.ts) and keep an
// `aria-label`. `title` stays allowed on <img> (its alt-like caption) and on components whose `title` is a prop.
const SRC = join(__dirname, '..');
const ALLOWED_TAGS = new Set(['img', 'Modal', 'ListCard']);
// Being replaced by other open tasks: TagPicker by ui/ComboBox (#143), the text-list trash button by a link (#149).
const PENDING_FILES = new Set(['components/ui/TagPicker.vue', 'components/blocks/player/TextListView.vue']);

function vueFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return vueFiles(path);
        return path.endsWith('.vue') ? [path] : [];
    });
}

/** Every opening tag of a template, read so a `>` inside a quoted value is skipped. */
function openingTags(source: string): string[] {
    const template = source.split(/<script\b/)[0];
    const tags: string[] = [];
    const opener = /<([A-Za-z][\w-]*)/g;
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
        opener.lastIndex = index;
    }
    return tags;
}

function hasNativeTitle(tag: string): boolean {
    const name = /^<([\w-]+)/.exec(tag)?.[1] ?? '';
    if (ALLOWED_TAGS.has(name)) return false;
    return /\s(?::|v-bind:)?title=/.test(tag);
}

describe('no native title attributes', () => {
    it('finds title on elements and on components that pass it through, but not on <img> or Modal', () => {
        const tags = openingTags(
            '<button :title="a > b" /><Button title="x"><img title="y"><Modal :title="z"><i v-tooltip="t">'
        );
        expect(tags.map(hasNativeTitle)).toEqual([true, true, false, false, false]);
        expect(hasNativeTitle('<span data-title="x">')).toBe(false);
    });

    it('no .vue file in src uses a native title', () => {
        const files = vueFiles(SRC);
        expect(files.length).toBeGreaterThan(10);
        const found = files
            .filter((file) => !PENDING_FILES.has(relative(SRC, file).replace(/\\/g, '/')))
            .flatMap((file) =>
                openingTags(readFileSync(file, 'utf-8'))
                    .filter(hasNativeTitle)
                    .map((tag) => `${relative(SRC, file)}: ${tag.replace(/\s+/g, ' ')}`)
            );
        expect(found).toEqual([]);
    });
});
