import type { DataTalentId, TalentDataMap, TalentsData } from '@/talents';
import { v4 as uuid } from 'uuid';

export const CURRENT_SCHEMA_VERSION = 2;

export type Background = {
    name: string;
    wises: string[]; // Array of strings representing the three wises of the background
};

export interface Adventurer {
    // Version of the saved-character format (see src/schema). Data without it is version 0.
    schemaVersion: number;

    id: string;
    createdAt: number;
    updatedAt: number;

    // Options
    options: {
        useHeritage: boolean; // Whether to use heritage or a second background
        color: string; // Color on the sheet
        font: string; // Font on the sheet
    };

    // Name
    name: string;
    playerName: string;

    // Backgrounds
    // Choose two backgrounds, each with three wises, that detail your heritage or profession.
    heritage: Background;
    background: Background;

    // Heritage Crucibles
    heritageCrucibles: {
        folk: string;
        mood: string;
        land: string;
        wises: string;
    };

    // Traits
    // Choose 2 you very much are and 1 you definitely aren't: brave, caring, confident, curious, gentle, honest, honorable, persistent, protective, quiet, rash, stubborn.
    traits: string[];
    notTraits: string[];

    // Desires
    // Choose 2 you truly desire and 1 you definitely don't: belonging, glory, harmony, honor, justice, knowledge, love, power, renown, thrills, wealth, wisdom.
    desires: string[];
    notDesires: string[];

    // Features
    // Write down three distinctive features, words or short phrases that others soon notice about you, like strong hands, kind eyes, or a gravelly voice.
    features: string[];

    // Features Crucibles
    featuresCrucibles: {
        age: string;
        clothing: string;
        voice: string;
        body: string;
        eyes: string;
        hair: string;
    };

    // Path
    // Choose a path, gain its core talent, and pick either another talent from your path's list or a non-core talent from another path.
    path: string | null;

    // Talents
    // Talents are tracked in an array of strings. The character sheet gets bubbled in based on this.
    talents: string[];

    // Talent data is an object that contains customized information for each chosen talent.
    // It's stored in a key/value format, where the key is the talent id and the value's shape is defined per talent
    // in src/talents (see TalentDataMap).
    talentsData: TalentsData;

    // Stats
    // Begin with 1 in each stat, then assign 4 more points amongst them as you like, to a max of 3 in any single stat.
    stats: {
        brawn: number;
        agility: number;
        wits: number;
        presence: number;
    };

    // Arcs
    // Choose one or two character arcs to explore. Don't get too detailed—these will get fleshed out during play and can be changed anytime.
    arcs: { description: string }[];

    // Bonds
    // Describe your characters in detail. As you listen, choose one bond you have towards each PC, matching together an intensity and a nature of the bond.
    bonds: {
        name: string; // Name of the character you have this bond with
        intensity: string; // e.g. deep, complex, growing, lowkey, etc.
        nature: string; // e.g. affection, camaraderie, curiosity, etc.
        description: string; // Description of the bond
    }[];

    // Experience
    // Track the experience points as a number.
    experience: number;

    // Story Points
    // Track the story points as a number.
    storyPoints: number;

    // Spark
    // Track the spark points as a number.
    sparkPoints: number;

    // TODO: Conditions & Notes
    // TODO: Vex
}

/**
 * An adventurer known to have talent `K`'s data, e.g. the adventurer a talent's step component edits.
 * The wizard only shows a talent's step once its data exists.
 */
export type AdventurerWithTalent<K extends DataTalentId> = Adventurer & {
    talentsData: { [P in K]: TalentDataMap[P] };
};

/**
 * Create a brand new adventurer with default values.
 * @param name - The adventurer's name.
 */
export function createAdventurer(name: string): Adventurer {
    const adventurer = {} as Adventurer;
    adventurer.schemaVersion = CURRENT_SCHEMA_VERSION;
    adventurer.id = uuid();
    adventurer.createdAt = Date.now();
    adventurer.updatedAt = Date.now();

    adventurer.options = {
        useHeritage: true, // Default to true
        color: '#717854', // Default color
        font: 'Open Sans' // Default font
    };

    adventurer.name = name;
    adventurer.playerName = '';

    adventurer.heritageCrucibles = {
        folk: '',
        mood: '',
        land: '',
        wises: ''
    };

    adventurer.heritage = {
        name: '',
        wises: ['', '', '']
    };
    adventurer.background = {
        name: '',
        wises: ['', '', '']
    };
    adventurer.traits = [];
    adventurer.notTraits = [];
    adventurer.desires = [];
    adventurer.notDesires = [];
    adventurer.features = ['', '', ''];
    adventurer.featuresCrucibles = {
        age: '',
        clothing: '',
        voice: '',
        body: '',
        eyes: '',
        hair: ''
    };
    adventurer.path = null;
    adventurer.talents = [];
    adventurer.talentsData = {};
    adventurer.stats = {
        brawn: 1,
        agility: 1,
        wits: 1,
        presence: 1
    };
    adventurer.arcs = [];
    adventurer.bonds = [];
    adventurer.experience = 0;
    adventurer.storyPoints = 0;
    adventurer.sparkPoints = 0;
    return adventurer;
}

export default Adventurer;
