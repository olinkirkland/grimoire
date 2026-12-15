import type Adventurer from '@/adventurer';
import {
    getTalentSpec,
    isTalentId,
    TALENTS,
    type DataTalentId,
    type TalentData,
    type TalentDataMap,
    type TalentsData
} from '@/talents';
import { v4 as uuid } from 'uuid';
import { capitalizeFirstLetter } from './string-util';

export const Modify = {
    STATS: 'modify-stats'
} as const;

/**
 * Import an adventurer from a URI.
 * @param uri - The URI string to import.
 * @returns The raw decoded data. It is untrusted: run it through `loadAdventurer` from '@/schema' before use.
 */
export function decodeURI(uri: string): unknown {
    // Convert URL-safe Base64 back to standard Base64
    const base64String = uri
        .replace(/-/g, '+') // Replace '-' with '+'
        .replace(/_/g, '/'); // Replace '_' with '/'

    // Decode Base64 to UTF-8 string
    const jsonString = new TextDecoder().decode(Uint8Array.from(atob(base64String), (char) => char.charCodeAt(0)));

    // Parse JSON string to object
    return JSON.parse(jsonString);
}

/**
 * Export an adventurer to a URI for sharing or saving.
 * @param adventurer - The adventurer to export.
 * @returns The URI string.
 */
export function encodeURI(adventurer: Adventurer): string {
    // Convert JSON object to a string
    const copy = { ...adventurer };
    copy.id = uuid();
    const jsonString = JSON.stringify(copy);

    // Encode the string to UTF-8 and then Base64
    const base64String = btoa(
        new TextEncoder().encode(jsonString).reduce((acc, byte) => acc + String.fromCharCode(byte), '')
    );

    // Make the Base64 URL-safe
    const urlSafeBase64 = base64String
        .replace(/\+/g, '-') // Replace '+' with '-'
        .replace(/\//g, '_') // Replace '/' with '_'
        .replace(/=+$/, ''); // Remove trailing '='

    return urlSafeBase64;
}

const MARKOV_MAX_ATTEMPTS = 200; // Total generation attempts before giving up
const MARKOV_MAX_NAME_LENGTH = 40; // Safety cap on a single generated name

/**
 * Use Markov chains to generate a random adventurer name.
 * @param names - An array of names to use as a base for the Markov chain.
 * @returns A random name not already in the input, or null if none was found within the attempt cap.
 */
export function generateMarkovName(names: string[]): string | null {
    if (names.length === 0) return null;
    const model: Record<string, string[]> = {};

    // Determine the order of the Markov chain by the length of the average name
    const totalLength = names.reduce((sum, name) => sum + name.length, 0);
    const averageLength = Math.floor(totalLength / names.length);
    const order = averageLength > 6 ? 3 : 2;

    // Build model
    for (const name of names) {
        const padded = '^'.repeat(order) + name.toLowerCase() + '$';
        for (let i = 0; i <= padded.length - order; i++) {
            const prefix = padded.slice(i, i + order);
            const nextChar = padded[i + order];
            if (!model[prefix]) model[prefix] = [];
            model[prefix].push(nextChar);
        }
    }

    const known = new Set(names.map((name) => name.toLowerCase()));

    for (let attempt = 0; attempt < MARKOV_MAX_ATTEMPTS; attempt++) {
        let prefix = '^'.repeat(order);
        let name = '';
        while (name.length < MARKOV_MAX_NAME_LENGTH) {
            const possible = model[prefix];
            if (!possible) break;
            const next = possible[Math.floor(Math.random() * possible.length)];
            if (next === '$') break;
            name += next;
            prefix = prefix.slice(1) + next;
        }

        // Only the first acceptable name is needed
        if (name.length >= 3 && !known.has(name.toLowerCase())) {
            // Capitalize each word
            return name
                .split(' ')
                .map((word) => capitalizeFirstLetter(word))
                .join(' ');
        }
    }

    return null;
}

/**
 * Return a fresh copy of a talent's default data, if it stores any.
 * @param key - The talent id (e.g., inspiration, frenzy)
 * @returns The default data, or null for talents without data and unknown ids.
 */
export function getTalentTemplate<K extends DataTalentId>(key: K): TalentDataMap[K];
export function getTalentTemplate(key: string): TalentData | null;
export function getTalentTemplate(key: string): TalentData | null {
    if (!isTalentId(key)) return null;
    const spec = TALENTS[key];
    return 'defaults' in spec ? spec.defaults() : null;
}

/**
 * Return whether or not a talent belongs to a path (source).
 * @param talent - The talent id (e.g., bardic-lore, frenzy)
 * @param path - The path id (e.g., bard, druid)
 * @returns True if the talent belongs to the path (core talents included), false otherwise.
 */
export function isTalentInPath(talent: string, path: string): boolean {
    return getTalentSpec(talent)?.path === path;
}

/**
 * The sheet bubbles a talent fills: its own, plus `<id>-2` when its data says it was taken again.
 * @param talent - The talent id
 * @param talentsData - The adventurer's talent data
 */
export function talentBubbleKeys(talent: string, talentsData: TalentsData): string[] {
    const data = talentsData[talent];
    const takenAgain = typeof data === 'object' && data !== null && 'takenAgain' in data && Boolean(data.takenAgain);
    return takenAgain ? [talent, `${talent}-2`] : [talent];
}
