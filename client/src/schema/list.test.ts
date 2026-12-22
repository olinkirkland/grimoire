import { describe, expect, it } from 'vitest';
import { listSchema } from './list';

describe('listSchema', () => {
    it("takes an item's description and payload", () => {
        const list = { items: ['elf', { id: 'dwarf', label: 'Dwarf', description: 'Short.', payload: ['stone'] }] };
        expect(listSchema.safeParse(list).success).toBe(true);
    });

    it('no longer takes the old `text` key', () => {
        const list = { items: [{ id: 'dwarf', label: 'Dwarf', text: 'Short.' }] };
        expect(listSchema.safeParse(list).success).toBe(false);
    });
});
