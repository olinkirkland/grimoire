import en from '@/i18n/locales/en/translations.json';
import { describe, expect, it } from 'vitest';
import { blockTypes } from './registry';

/** The translations the app looks up by a block's type name: `Designer.Blocks.<type>.<key>`. */
const KEYS = ['name', 'description'] as const;

describe('block type translations', () => {
    const texts: Record<string, Partial<Record<string, string>>> = en.Designer.Blocks;

    it.each(blockTypes.flatMap(({ type }) => KEYS.map((key) => ({ type, key }))))(
        'has Designer.Blocks.$type.$key',
        ({ type, key }) => {
            expect(texts[type]?.[key]?.trim(), `Designer.Blocks.${type}.${key} is missing`).toBeTruthy();
        }
    );

    it('has none for a type that is gone', () => {
        expect(Object.keys(texts).sort()).toEqual(blockTypes.map(({ type }) => type).sort());
    });
});
