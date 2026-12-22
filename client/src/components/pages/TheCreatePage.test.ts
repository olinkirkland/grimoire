import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('TheCreatePage layout', () => {
    // jsdom has no layout, so this reads the template: the column sits in a flex section and would shrink to its
    // content's width, collapsing frames (`container-type: inline-size`, no intrinsic width) to almost nothing.
    it('gives the step column full width', () => {
        const source = readFileSync('src/components/pages/TheCreatePage.vue', 'utf8');
        const column = source.match(/<div class="([^"]*\bcreate__column\b[^"]*)"/);
        expect(column?.[1].split(/\s+/)).toContain('w-full');
    });
});
