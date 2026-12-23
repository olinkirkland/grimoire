import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Text size and muting come from the global style sheet (#222, #223): body 16px, `.secondary` 14px, `<small>` 12px,
// `.muted` for fainter text, `.disabled` for a disabled look. A component's `<style>` block never sets `font-size` or
// `opacity`, except the approved exceptions below. A file on the list that no longer needs its entry fails, so the
// list only shrinks.
const SRC = join(__dirname, '..');

// Approved exceptions, each with its reason.
const APPROVED: Record<string, string> = {
    'App.vue': 'the page fade and the faint background pattern',
    'components/blocks/player/StatsView.vue': 'a large display number (the stat value)',
    'components/blocks/player/SuggestionFrame.vue': 'a 10% tint behind the content',
    'components/ui/CollapsibleSection.vue': 'icon size (the chevron)',
    'components/ui/ImageFrame.vue': 'icon size (the placeholder portrait)',
    'components/ui/Modal.vue': 'the fade of the dialog and its backdrop',
    'components/ui/Popover.vue': 'the fade of the popover',
    'components/ui/Tooltip.vue': 'a fade animation'
};
// The printed sheet sets its own sizes in points; everything under this folder is exempt.
const SHEET_DIR = 'components/sheet/';

function vueFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return vueFiles(path);
        return name.endsWith('.vue') ? [path] : [];
    });
}

const STYLE_BLOCK = /<style[^>]*>([\s\S]*?)<\/style>/g;
const DECLARATION = /(?:^|[;{\s])(?:font-size|opacity)\s*:/;

function setsTextStyle(source: string): boolean {
    return [...source.matchAll(STYLE_BLOCK)].some((block) => DECLARATION.test(block[1]));
}

describe('no font-size or opacity in component styles', () => {
    const offenders = vueFiles(SRC)
        .filter((file) => setsTextStyle(readFileSync(file, 'utf-8')))
        .map((file) => relative(SRC, file).split(sep).join('/'))
        .filter((file) => !file.startsWith(SHEET_DIR));

    it('no file sets one unless it is listed', () => {
        expect(offenders.filter((file) => !(file in APPROVED))).toEqual([]);
    });

    it('every listed file still needs its entry', () => {
        expect(Object.keys(APPROVED).filter((file) => !offenders.includes(file))).toEqual([]);
    });
});
