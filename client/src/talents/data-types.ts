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
        form: string;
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

export interface InspirationData {
    /** Free text: the player's own inspiration method(s). */
    bardicInstrument: string;
    // Optional: Community Edition picks, missing from earlier saves
    /** Inspiration methods you know (keys of `inspiration-methods.json`). */
    methods?: string[];
    /** The inspiration method you're learning. */
    learningMethods?: string[];
}

export interface FrenzyData {
    frenzySources: string[];
    notFrenzySources: string[];
    scars: string[];
}

export interface ChannelDivinityData {
    god: God;
    /** No longer offered by the step (the Community Edition has no holy symbol); kept for saved data. */
    holySymbol: string;
    /** The god's rites: the major rite first, then the two minor ones. Named after v1.4's domains. */
    domains: Domain[];
    // Optional: Community Edition fields, missing from earlier saves
    /** The god's domain of influence, e.g. "Storms". */
    godDomain?: string;
    /** The god's 3 tenets. */
    tenets?: string[];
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

export interface QuarryData {
    traps: string[];
}

export interface ExpertiseData {
    /** v1.4 skillset; the Community Edition picks `skills` instead. Kept so old saves still load. */
    skillset: string;
    /** Three skill ids from `assets/data/expertise-skills.json`; missing in saves made before the CE text. */
    skills?: string[];
    guildTraits: string[];
    notGuildTraits: string[];
    crimeBuilder: string;
    crime: string;
}

export interface SorceryData {
    /** The chosen sources (`magicPaths` in saves; the CE calls them sources). */
    magicPaths: string[];
    techniques: string[];
    /** How your magical twists manifest (`wild-surge`, `vex`, `curse`); missing in saves made before the CE text. */
    twists?: string[];
    wildSurgeCrucibles: {
        a: string;
        b: string;
    };
}

export interface PactData {
    patron: {
        name: string;
        communication: string;
        followers: string;
        details: string;
        color: string;
        patronCrucibles: {
            nature: string;
            desires: string;
        };
    };
}

export type SpellcraftData = TheoremBuilderData;

export interface AwakenedMindData {
    /** The bastions chosen as touchstones (2 to start, +1 at levels 3 and 6). Optional: older saves have none. */
    bastions: string[];
}

export interface InfusionData {
    /** The touchstones you know (6 to start, +2 at levels 2, 4 and 6), as free text. */
    touchstones: string;
    /** The major arcana you have created (3 to start, +1 at levels 2, 4 and 6), as free text. */
    arcana: string;
    babble: string;
    babbleCrucibles: Crucibles;
}

// Path talents

export interface BardicLoreData {
    wises: string[];
}

/** The Witch's two herb names for the session, smashed from the herbalism crucible (free text). */
export interface HerbalismData {
    herbs: string[];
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
    /** No longer offered by the step (the Community Edition has no holy symbol); kept for saved data. */
    holySymbol: string;
    /** The paladin's one rite: name and magic only. Named after v1.4's minor domain. */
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

export interface SpecialtySchoolData {
    magicSchool: string;
}

export interface FamiliarData {
    name: string;
    description: string;
}

export interface MasteredTheoremData {
    theorem: number; // Index into the combined spellcraft + arcane training theorems, -1 for none
}

export interface PanacheData {
    /** Past entanglements: two smashed from the crucible, then one you don't know yet. */
    entanglements: string[];
    /** Chosen creed ids (up to 2), from `assets/data/creeds.json`. */
    creeds: string[];
    /** A creed of the player's own. */
    customCreed: string;
}

export interface NaturalMoxieData {
    /** Two Expertise skill ids, from `assets/data/expertise-skills.json`. */
    skills: string[];
}

export interface TheLegendOfData {
    /** What people have taken to calling you. */
    name: string;
}

export interface HiddenMagicData {
    /** Chosen words of power, from `assets/data/words-of-power.json` (6 to start, +2 at levels 2, 4 and 6). */
    words: string[];
    /** Words of power of the player's own, as free text. */
    customWords: string;
    /** Optional strange affliction id, from `assets/data/afflictions.json`; '' for none. */
    affliction: string;
    /** An affliction of the player's own; printed instead of the chosen one when set. */
    customAffliction: string;
}

export interface BailiwickData {
    /** The word of power of your magical domain, from `assets/data/words-of-power.json`; '' for none. */
    word: string;
    /** The title other witches know you by, e.g. "The Witch of Sacred Stars". */
    title: string;
}

export interface HomelyHovelData {
    /** The homestead, e.g. "whimsical cottage". */
    hovel: string;
    /** Up to two wondrous trait ids, from `assets/data/homely-hovel.json`. */
    traits: string[];
    /** A wondrous trait of the player's own. */
    customTrait: string;
}

export interface VassalData {
    /** The vassal's basic form, smashed from the build-a-vassal crucible, e.g. "gangly frog-like creature, leaping". */
    form: string;
    /** Its aspects as free text: 2 to start, +1 at levels 3 and 6 (four slots, blanks left out of the sheet). */
    aspects: string[];
}

/** One more creature bound by Monster Menagerie. */
export interface MenagerieCreature {
    /** Its basic form, as the vassal's. */
    form: string;
    /** Its own aspects, as free text. */
    aspects: string;
}

export interface MonsterMenagerieData {
    /** The two creatures bound besides the core vassal (three in all). */
    creatures: MenagerieCreature[];
}

export interface PortalNetworkData {
    /** How you travel, from `assets/data/portal-network.json`; '' for none. */
    travel: string;
    /** A way of travel of the player's own; printed instead of the chosen one when set. */
    customTravel: string;
}
