// Shapes of the per-talent entries in `Adventurer.talentsData`.
// These describe the saved-character format: never rename a key here without a schema migration.
// Optional fields are written by step components but are not part of the talent's defaults.

export interface Crucibles {
    prefix: string;
    suffix: string;
}

export interface God {
    name: string;
    epithet: string;
}

export interface Domain {
    name: string;
    description: string;
    tenets: string;
    magic: string;
}

export interface Theorem {
    name: string;
    magicSchool: string;
}

/** Shared by spellcraft, arcane training and alchemist. */
export interface TheoremBuilderData {
    spellCrucibles: {
        style: string;
        essence: string;
        focus: string;
        form?: string; // Written by the step's "form" table; the defaults use `focus`
    };
    builder: {
        theorem: string;
        magicSchool: string;
    };
    theorems: Theorem[];
}

// Core talents

export interface CustomData {
    name: string;
    description: string;
    growth: string;
}

export interface BardsongData {
    bardicInstrument: string;
}

export interface FrenzyData {
    frenzySources: string[];
    notFrenzySources: string[];
    scars: string[];
}

export interface ChannelDivinityData {
    god: God;
    holySymbol: string;
    domains: Domain[];
}

export interface WildShapeData {
    druidicTells: string;
    druidicTellsCrucible?: string;
}

export interface WeaponMasteryData {
    origin: string;
    originCrucible: string;
    style: string;
}

export interface MartialArts {
    concepts: string;
    stances: string;
    weapons: string;
}

export interface DisciplineData {
    martialArtsStyle: MartialArts;
    martialArtsCrucibles: MartialArts;
}

export interface OathswornData {
    builder: string;
    tenets: string[];
}

export interface HuntersMarkData {
    traps: string[];
}

export interface ExpertiseData {
    skillset: string;
    guildTraits: string[];
    notGuildTraits: string[];
    crimeBuilder: string;
    crime: string;
}

export interface SorceryData {
    magicPaths: string[];
    techniques: string[];
    wildSurgeCrucibles: {
        a: string;
        b: string;
    };
}

export interface PactData {
    patron: {
        name: string;
        communication: string;
        followerSize: string;
        followers?: string; // Written by the step's follower buttons; the defaults use `followerSize`
        details: string;
        color: string;
        patronCrucibles: {
            nature: string;
            desires: string;
        };
    };
}

export type SpellcraftData = TheoremBuilderData;

export interface IngenuityData {
    babble: string;
    babbleCrucibles: Crucibles;
}

// Path talents

export interface BardicLoreData {
    wises: string[];
}

export interface JackOfAllTradesData {
    'modify-stats': number; // Extra stat points; key is `Modify.STATS`
}

export interface WarsongsData {
    songs: string[];
}

export interface HerbalismData {
    crucibles: Crucibles;
}

export interface PrimordialForcesData {
    takenAgain: boolean;
    forces: string[]; // fire, water, earth, air
}

export interface AnimalCompanionData {
    name: string;
    description: string;
    takenAgain: boolean;
    tricks: string[];
    flaws: string[];
}

export interface PrimordialBond {
    name: string;
    intensity: string;
    nature: string;
    description: string;
}

export interface PrimordialBondsData {
    bonds: {
        fire: PrimordialBond;
        water: PrimordialBond;
        earth: PrimordialBond;
        air: PrimordialBond;
    };
}

export interface TrueShapeData {
    shape: string;
    wildTalents: string[];
}

export type ArcaneTrainingData = TheoremBuilderData;

export interface DivineBlessingData {
    god: God;
    holySymbol: string;
    domain: Domain;
}

export interface TrophiesData {
    trophies: { name: string; description: string }[];
}

export interface EldritchAffinityData {
    magicPaths: string[];
    techniques: string[];
}

export interface EldritchGrowthData {
    name: string;
}

export interface WispsData {
    traits: string[];
}

export interface OtherworldlyFormData {
    effects: string[];
}

export type AlchemistData = TheoremBuilderData;

export interface ArcaneSpecialtyData {
    magicSchool: string;
}

export interface FamiliarData {
    name: string;
    description: string;
}

export interface MasteredTheoremData {
    theorem: number; // Index into the combined spellcraft + arcane training theorems, -1 for none
}
