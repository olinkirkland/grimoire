import type { Character } from '@/schema/character';
import { indexBinds } from '@/schema/world-index';
import type { World } from '@/schema/world';
import { sourceOptions } from './block-options';

/** What a home deck card shows about one saved character. */
export interface CharacterSummary {
    id: string;
    /** Path badge, e.g. "II • Wizard". Empty until a path is chosen. */
    badge: string;
    name: string;
    /** "heritage • path" line. */
    subtitle: string;
    wises: string[];
    /** Trait chips. */
    chips: string[];
    /** Short glyph for the emblem frame; defaults to the name's first letter. */
    emblem?: string;
}

/**
 * The bind paths a card reads. A world doesn't say which of its answers are "the name" or "the
 * wises" yet, so these follow the test world; this is the one place to change them.
 */
export const SUMMARY_BINDS = {
    name: 'identity.name',
    path: 'path',
    /** The first one answered wins. */
    heritage: ['heritage.name', 'heritage.folk'],
    /** Read in order, then cut to MAX_WISES. */
    wises: ['heritage.wises', 'background.wises'],
    /** A plus/minus pick; its plus side becomes the chips. */
    traits: 'personality.traits'
} as const;

export const MAX_WISES = 3;

const NUMERALS: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
];

export function toRoman(value: number): string {
    let rest = Math.floor(value);
    let out = '';
    for (const [amount, numeral] of NUMERALS) {
        while (rest >= amount) {
            out += numeral;
            rest -= amount;
        }
    }
    return out;
}

function strings(value: unknown): string[] {
    const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
    return list
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean);
}

/**
 * Builds a card summary. Labels come from the world: an answer picked from a table or the paths
 * shows that option's label; anything typed shows as written. `unnamed` is shown without a name.
 */
export function characterSummary(character: Character, world: World, unnamed: string): CharacterSummary {
    const fields = character.fields;
    const binds = indexBinds(world);

    /** The label of each answer at `bind`, looked up in the options its block offers. */
    function labels(bind: string, answers = strings(fields[bind])): string[] {
        const block = binds.get(bind)?.block;
        const source = block && 'source' in block && typeof block.source === 'string' ? block.source : undefined;
        if (!source) return answers;
        const options = sourceOptions(source, world, fields);
        return answers.map((answer) => options.find((option) => option.id === answer)?.label ?? answer);
    }

    const pathId = strings(fields[SUMMARY_BINDS.path])[0];
    const pathIndex = world.paths.findIndex((path) => path.id === pathId);
    const path = pathIndex >= 0 ? world.paths[pathIndex] : undefined;

    const heritage = SUMMARY_BINDS.heritage.map((bind) => labels(bind)[0]).find(Boolean);
    const traits = fields[SUMMARY_BINDS.traits];
    const plus = traits && typeof traits === 'object' && 'plus' in traits ? traits.plus : [];

    return {
        id: character.id,
        badge: path ? `${toRoman(pathIndex + 1)} • ${path.name}` : '',
        name: strings(fields[SUMMARY_BINDS.name])[0] ?? unnamed,
        subtitle: [heritage, path?.name].filter(Boolean).join(' • '),
        wises: SUMMARY_BINDS.wises.flatMap((bind) => strings(fields[bind])).slice(0, MAX_WISES),
        chips: labels(SUMMARY_BINDS.traits, strings(plus))
    };
}
