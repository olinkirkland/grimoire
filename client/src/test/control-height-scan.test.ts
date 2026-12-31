import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// One-line inputs and dropdowns are as high as the buttons (#248): a component that draws one sets its height from
// `--control-height`. Checkboxes and hidden file inputs are left out.
const SRC = join(__dirname, '..');
const CONTROL = /<input\b(?![^>]*type="(?:checkbox|file)")|<select\b|role="combobox"/;

/** The template alone: a script may mention an input in a comment. */
function templateOf(path: string): string {
    return readFileSync(join(SRC, path), 'utf8')
        .split(/<script\b/)[0]
        .replace(/<!--[\s\S]*?-->/g, '');
}

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((path) => path.endsWith('.vue'));
const withControl = files.filter((path) => CONTROL.test(templateOf(path)));

describe('control height', () => {
    it('finds the components with inputs', () => {
        expect(withControl.length).toBeGreaterThan(5);
    });

    it.each(withControl)('%s uses the shared height', (path) => {
        expect(readFileSync(join(SRC, path), 'utf8')).toContain('var(--control-height)');
    });
});
