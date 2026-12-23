import { describe, expect, it } from 'vitest';
import { problemTarget } from './problem-target';

describe('problemTarget', () => {
    it('finds steps and their blocks', () => {
        expect(problemTarget('steps[2].blocks[1].bind')).toEqual({ kind: 'step', index: 2, block: [1] });
        expect(problemTarget('steps[0].id')).toEqual({ kind: 'step', index: 0, block: null });
    });
    it('finds talents, talent page blocks, paths and lists', () => {
        expect(problemTarget('talents[3].prerequisites[0].x')).toEqual({ kind: 'talent', index: 3 });
        expect(problemTarget('talents[3].blocks[2]')).toEqual({ kind: 'talent-page', index: 3, block: [2] });
        expect(problemTarget('paths[1].id')).toEqual({ kind: 'path', index: 1 });
        expect(problemTarget('paths[0].coreTalent')).toEqual({ kind: 'path', index: 0 });
        expect(problemTarget('paths[0].talents[2]')).toEqual({ kind: 'path', index: 0 });
        expect(problemTarget('lists.heritage-folk.items[0]')).toEqual({ kind: 'list', id: 'heritage-folk' });
        expect(problemTarget('lists["a b"].label')).toEqual({ kind: 'list', id: 'a b' });
    });
    it('is null for anything else', () => {
        expect(problemTarget('')).toBeNull();
        expect(problemTarget('name')).toBeNull();
    });
});

describe('problemTarget for the sheet', () => {
    it('finds a sheet page, and a box on it', () => {
        expect(problemTarget('sheet.pages[1].orientation')).toEqual({ kind: 'sheet-page', index: 1 });
        expect(problemTarget('sheet.pages[0]')).toEqual({ kind: 'sheet-page', index: 0 });
        expect(problemTarget('sheet.pages[2].boxes[3].content.bind')).toEqual({
            kind: 'sheet-box',
            page: 2,
            box: 3
        });
    });
    it('is null for a sheet path that names no page', () => {
        expect(problemTarget('sheet')).toBeNull();
        expect(problemTarget('sheet.pages')).toBeNull();
    });
});
