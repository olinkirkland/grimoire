import type { BlockTypeName } from '@/blocks/registry';

/** The block palette's groups, in order: frames, text, inputs, choices and numbers. Every block type is in one. */
export const PALETTE_GROUPS: readonly (readonly BlockTypeName[])[] = [
    ['frame'],
    ['text'],
    ['text-field', 'text-list'],
    ['choice', 'plus-minus', 'image-picker', 'path-picker', 'talent-picker'],
    ['stats', 'tracker']
];
