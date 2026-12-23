import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// Text size and muting come from the global style sheet (#222): body 16px, `.secondary` 14px, `<small>` 12px, `.muted`
// for fainter text, `.disabled` for a disabled look. A component's `<style>` block never sets `font-size` or
// `opacity`. Two lists keep this honest, and a file on either list that no longer needs its entry fails, so the lists
// only shrink.
const SRC = join(__dirname, '..');

// Not cleaned yet (#223 empties this list). Some of these also hold an approved kind of exception (a fade, a
// miniature) that moves to APPROVED when its file is cleaned.
const NOT_CLEANED = [
    'App.vue',
    'components/JsonInspector.vue',
    'components/blocks/designer/FrameForm.vue',
    'components/blocks/designer/ImagePickerForm.vue',
    'components/blocks/player/BlockMissing.vue',
    'components/blocks/player/ChoiceView.vue',
    'components/blocks/player/PlusMinusView.vue',
    'components/blocks/player/StatsView.vue',
    'components/blocks/player/SuggestionFrame.vue',
    'components/blocks/player/SuggestionModal.vue',
    'components/blocks/player/TalentCard.vue',
    'components/blocks/player/TalentPickerView.vue',
    'components/blocks/player/TrackerView.vue',
    'components/designer/BlockPalette.vue',
    'components/designer/BlockProblems.vue',
    'components/designer/CanvasBlockFrame.vue',
    'components/designer/DataCanvas.vue',
    'components/designer/DataPanel.vue',
    'components/designer/DataProperties.vue',
    'components/designer/DesignerCanvas.vue',
    'components/designer/DesignerTopBar.vue',
    'components/designer/ListItemProperties.vue',
    'components/designer/ListItemTable.vue',
    'components/designer/ListProperties.vue',
    'components/designer/ProblemsModal.vue',
    'components/designer/PropertiesDrawer.vue',
    'components/designer/RailListItem.vue',
    'components/designer/SheetBoxKindFields.vue',
    'components/designer/SheetBoxPalette.vue',
    'components/designer/SheetCanvas.vue',
    'components/designer/SheetPanel.vue',
    'components/designer/SheetProperties.vue',
    'components/designer/StepProperties.vue',
    'components/designer/StepRail.vue',
    'components/designer/TalentPageField.vue',
    'components/designer/TalentPageHeader.vue',
    'components/designer/WorldSettingsForm.vue',
    'components/modals/ChooseImagesModal.vue',
    'components/modals/ManageWorldsModal.vue',
    'components/modals/PickWorldModal.vue',
    'components/modals/SettingsModal.vue',
    'components/pages/TheHomePage.vue',
    'components/pages/create/CreationRail.vue',
    'components/pages/home/CharacterGrid.vue',
    'components/pages/home/HomeHeader.vue',
    'components/pages/home/QuickActionPanel.vue',
    'components/ui/Button.vue',
    'components/ui/CharacterCard.vue',
    'components/ui/Modal.vue',
    'components/ui/Popover.vue',
    'components/ui/ToggleCard.vue'
];

// Approved exceptions, each with its reason.
const APPROVED: Record<string, string> = {
    'components/ui/CollapsibleSection.vue': 'icon size (the chevron)',
    'components/ui/ImageFrame.vue': 'icon size (the placeholder portrait)',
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
        const listed = new Set([...NOT_CLEANED, ...Object.keys(APPROVED)]);
        expect(offenders.filter((file) => !listed.has(file))).toEqual([]);
    });

    it('every listed file still needs its entry', () => {
        const stale = [...NOT_CLEANED, ...Object.keys(APPROVED)].filter((file) => !offenders.includes(file));
        expect(stale).toEqual([]);
    });

    it('no file is on both lists, and none is in components/ui/ or the sheet by accident', () => {
        expect(NOT_CLEANED.filter((file) => file in APPROVED)).toEqual([]);
        expect(NOT_CLEANED.filter((file) => file.startsWith(SHEET_DIR))).toEqual([]);
    });
});
