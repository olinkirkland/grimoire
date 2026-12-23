import { parseWorld } from '@/schema/index';
import type { SheetBox } from '@/schema/sheet';
import { indexBinds } from '@/schema/world-index';
import { variableTarget } from '@/utils/character/text-variables';
import { describe, expect, it } from 'vitest';
import testWorld from './test-world.json';

function parsed() {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('test world content', () => {
    it('carries the full legacy Grimwild lists', () => {
        const sizes = Object.fromEntries(Object.entries(parsed().lists).map(([id, list]) => [id, list.items.length]));
        expect(sizes).toEqual({
            'heritage.folk': 36,
            'heritage.land': 36,
            'heritage.mood': 36,
            'story.backgrounds': 17,
            'story.traits': 12,
            'story.desires': 12,
            'look.age': 36,
            'look.body': 36,
            'look.clothing': 36,
            'look.eyes': 36,
            'look.hair': 36,
            'look.voice': 36,
            'weapon.styles': 5,
            'weapon.origins': 18,
            'magic.spell.style': 36,
            'magic.spell.essence': 36,
            'magic.spell.form': 36,
            'magic.schools': 8,
            'names.arabic': 49,
            'names.celtic': 49,
            'names.dwarven': 50,
            'names.english': 49,
            'names.fae': 50,
            'names.french': 50,
            'names.german': 50,
            'names.halfling': 50,
            'names.italian': 49,
            'names.japanese': 49,
            'names.orcish': 49,
            'names.slavic': 49,
            'names.spanish': 50,
            wises: 36
        });
    });

    it('writes wises as plain words, not ids', () => {
        for (const item of parsed().lists['wises']?.items ?? []) {
            expect(String(item)).not.toContain('-');
        }
    });

    it('gives every background three wises', () => {
        for (const entry of parsed().lists['story.backgrounds']?.items ?? []) {
            if (typeof entry === 'string') throw new Error(`Background "${entry}" has no wises`);
            expect(entry.payload, entry.id).toHaveLength(3);
        }
    });

    it('has the Fighter and Wizard, each naming its core talent and its other talents', () => {
        const world = parsed();
        const byPath = (id: string) => {
            const path = world.paths.find((candidate) => candidate.id === id);
            return [path?.coreTalent, ...(path?.talents ?? [])];
        };
        expect(world.talents.filter((talent) => talent.core).map((talent) => talent.id)).toEqual([
            'weapon-mastery',
            'spellcraft'
        ]);
        expect(byPath('fighter')).toEqual([
            'weapon-mastery',
            'arcane-training',
            'bulwark',
            'control',
            'got-your-back',
            'measured-tones',
            'swift-recovery',
            'tactician'
        ]);
        expect(byPath('wizard')).toEqual([
            'spellcraft',
            'alchemist',
            'archivist',
            'component-pouch',
            'colleagues',
            'countermagic',
            'mastered-theorem',
            'specialty-school'
        ]);
    });

    describe('Grimwild sheet', () => {
        const boxes = () => parsed().sheet?.pages[0]?.boxes ?? [];
        const label = (box: SheetBox) => box.title ?? `${box.content.kind} at ${box.x}, ${box.y}`;

        it('is one landscape page', () => {
            const pages = parsed().sheet?.pages ?? [];
            expect(pages).toHaveLength(1);
            expect(pages[0]?.orientation).toBe('landscape');
        });

        it('only uses binds the world has', () => {
            const binds = indexBinds(parsed());
            const used = new Set<string>();
            for (const box of boxes()) {
                if ('bind' in box.content && box.content.bind) used.add(box.content.bind);
                const text = [box.title ?? '', box.content.kind === 'text' ? box.content.body : ''].join(' ');
                for (const match of text.matchAll(/\{\{([^}]+)\}\}/g)) used.add((match[1] ?? '').trim());
            }
            expect(used.size).toBeGreaterThan(8);
            for (const path of used) expect(variableTarget(binds, path) ?? binds.get(path), path).toBeTruthy();
        });

        it('keeps margins of 0.02 and overlaps only where one box is layered in another', () => {
            const all = boxes();
            for (const box of all) {
                expect(box.x, label(box)).toBeGreaterThanOrEqual(0.02);
                expect(box.y, label(box)).toBeGreaterThanOrEqual(0.02);
                expect(box.x + box.w, label(box)).toBeLessThanOrEqual(0.98 + 1e-9);
                expect(box.y + box.h, label(box)).toBeLessThanOrEqual(0.98 + 1e-9);
            }
            const overlaps: string[] = [];
            all.forEach((a, i) =>
                all.slice(i + 1).forEach((b) => {
                    const across = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
                    const down = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
                    if (across > 1e-9 && down > 1e-9) overlaps.push(`${label(a)} > ${label(b)}`);
                })
            );
            expect(overlaps).toEqual([
                'Conditions > write-in at 0.315, 0.34',
                'Spark (+1d) > marks at 0.315, 0.705',
                'Thread > marks at 0.315, 0.92'
            ]);
        });
    });
});
