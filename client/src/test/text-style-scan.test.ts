import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Component styles leave text and spacing to shared classes.
//
// Text size and muting come from the global style sheet (#222, #223): body 16px, `.secondary` 14px, `<small>` 12px,
// `.muted` for fainter text, `.disabled` for a disabled look. A component's `<style>` block never sets `font-size` or
// `opacity`, except the approved exceptions below. A file on the list that no longer needs its entry fails, so the
// list only shrinks.
//
// Spacing (padding, margin, gap) comes from Tailwind classes in the template (#224), with its own exceptions: values that
// are calculated or set by a theme, and elements the template can't put a class on.
//
// The focus ring is one global `:focus-visible` rule (#225), also the `focus-ring` mixin for rings drawn on a parent. A
// component's `<style>` sets `outline` (or `outline-color`, `-offset`, `-style`, `-width`) only to hide it on an element
// that is focused by script, or to change what differs (an inset ring, a selected one).
const SRC = join(__dirname, '..');

// Exceptions, each with its reason.
const TEXT_EXCEPTIONS: Record<string, string> = {
    'App.vue': 'the page fade and the faint background pattern',
    'components/blocks/player/StatsView.vue': 'a large display number (the stat value)',
    'components/blocks/player/SuggestionFrame.vue': 'a 10% tint behind the content',
    'components/ui/CollapsibleSection.vue': 'icon size (the chevron)',
    'components/ui/ImageFrame.vue': 'icon size (the placeholder portrait)',
    'components/ui/MiniButton.vue': 'icon size',
    'components/ui/Modal.vue': 'the fade of the dialog and its backdrop',
    'components/ui/Popover.vue': 'the fade of the popover',
    'components/ui/Tooltip.vue': 'a fade animation'
};
const SPACING_EXCEPTIONS: Record<string, string> = {
    'components/blocks/player/ChoiceView.vue': 'Haunted City only: separate cards instead of a ruled box',
    'components/blocks/player/FrameView.vue': "clears the root card of a frame's blocks, whichever they are",
    'components/designer/CanvasBlockFrame.vue': "clears the root card of a frame's blocks, whichever they are",
    'components/designer/DataTree.vue': 'indents calculated from the depth',
    'components/designer/RailListItem.vue': 'a pseudo-element, evening out its letter spacing',
    'components/pages/create/CreationRail.vue': 'Haunted City only: loose tabs instead of a ruled row',
    'components/ui/Bubble.vue': 'calculated from the bubble size',
    'components/ui/Button.vue': 'set by the theme (--button-padding)',
    'components/ui/JsonTree.vue': 'an indent calculated from the depth',
    'components/ui/ListEditor.vue': 'measured in script (--remove-top)',
    'components/ui/Popover.vue': 'sections that come in through the slot'
};
const OUTLINE_EXCEPTIONS: Record<string, string> = {
    'components/JsonInspector.vue': 'the dialog is focused by script; no ring',
    'components/blocks/player/ChoiceView.vue': 'Haunted City: separate cards undo the inset ring of ToggleCard',
    'components/pages/create/CreationRail.vue': 'an inset ring (offset only)',
    'components/ui/ComboBox.vue': 'the typing field inside the box hides its own ring; the box draws it',
    'components/ui/FieldShell.vue': 'the control inside hides its own ring; the shell draws it',
    'components/ui/InputGroup.vue': 'the input inside hides its own ring; the group draws it',
    'components/ui/JsonTree.vue': 'tree rows are focused by script, so the ring follows `:focus`, inset',
    'components/ui/Modal.vue': 'the dialog is focused by script; no ring',
    'components/ui/ThemeCard.vue': 'a transparent ring that turns solid when focused or selected, in the theme colors',
    'components/ui/ToggleCard.vue': 'an inset ring (color and offset only)'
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
const TEXT_DECLARATION = /(?:^|[;{\s])(?:font-size|opacity)\s*:/;
const OUTLINE_DECLARATION = /(?:^|[;{\s])outline(?:-[a-z]+)?\s*:/;
const SPACING_DECLARATION = /(?:^|[;{\s])(?:(?:padding|margin)(?:-[a-z]+)*|(?:row-|column-)?gap)\s*:/;

function filesDeclaring(declaration: RegExp): string[] {
    return vueFiles(SRC)
        .filter((file) =>
            [...readFileSync(file, 'utf-8').matchAll(STYLE_BLOCK)].some((block) => declaration.test(block[1]))
        )
        .map((file) => relative(SRC, file).split(sep).join('/'))
        .filter((file) => !file.startsWith(SHEET_DIR));
}

describe.each([
    { what: 'font-size or opacity', declaration: TEXT_DECLARATION, exceptions: TEXT_EXCEPTIONS },
    { what: 'padding, margin or gap', declaration: SPACING_DECLARATION, exceptions: SPACING_EXCEPTIONS },
    { what: 'outline (the focus ring)', declaration: OUTLINE_DECLARATION, exceptions: OUTLINE_EXCEPTIONS }
])('no $what in component styles', ({ declaration, exceptions }) => {
    const offenders = filesDeclaring(declaration);

    it('no file sets one unless it is listed', () => {
        expect(offenders.filter((file) => !(file in exceptions))).toEqual([]);
    });

    it('every listed file still needs its entry', () => {
        expect(Object.keys(exceptions).filter((file) => !offenders.includes(file))).toEqual([]);
    });
});
