import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { childrenBare, frameLayoutClasses, framePanel } from './frame-layout';

describe('frame layout', () => {
    it('lays horizontal frames out in columns and anything else vertically', () => {
        expect(frameLayoutClasses('horizontal')).toEqual(['frame-layout--horizontal']);
        expect(frameLayoutClasses('vertical')).toEqual(['flex', 'flex-col']);
        expect(frameLayoutClasses(undefined)).toEqual(['flex', 'flex-col']);
    });

    it('draws a panel for plain and glass frames unless they sit inside a panel', () => {
        expect(['none', 'plain', 'glass'].map((style) => framePanel(style, false))).toEqual([false, true, true]);
        expect(['none', 'plain', 'glass'].map((style) => framePanel(style, true))).toEqual([false, false, false]);
    });

    it('makes the blocks inside drop their panel inside any panel, however deep', () => {
        expect(['none', 'plain', 'glass'].map((style) => childrenBare(style, false))).toEqual([false, true, true]);
        expect(childrenBare('none', true)).toBe(true);
    });

    it('styles horizontal frames as equal columns that stack when the frame itself is narrow', () => {
        const scss = readFileSync('src/assets/scss/styles.scss', 'utf8');
        expect(scss).toMatch(
            /\.frame-layout--horizontal \{[\s\S]*?grid-auto-columns: minmax\(0, 1fr\);[\s\S]*?@container \(width < 40rem\) \{\s*grid-auto-flow: row;/
        );
    });
});
