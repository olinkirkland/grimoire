import { describe, expect, it, vi } from 'vitest';

// Real English strings, through vue-i18n's global composer (the app's `t` needs a component instance)
vi.mock('@/i18n/locale', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/i18n/locale')>();
    const global = original.default.global;
    return {
        ...original,
        t: (key: string, data?: Record<string, unknown>) =>
            global.t(key, data ?? {}).replaceAll(/<br\s*\/?>/g, '<span class="br"></span>')
    };
});

import { createAdventurer, type Adventurer } from '@/adventurer';
import { migrate } from '@/schema';
import { buildTalentNotes } from './notes';

const theorems = [
    { name: 'Ember Lance', magicSchool: 'evocation' },
    { name: 'Veil of Ash', magicSchool: 'illusion' }
];
const domain = (name: string) => ({
    name,
    description: `${name} desc`,
    tenets: `${name} tenets`,
    magic: `${name} magic`
});
const crucibles = { style: 'quick', essence: 'fire', form: 'lance' };

function make(path: string, talents: string[], talentsData: Record<string, unknown>): Adventurer {
    const adventurer = createAdventurer('Fixture');
    adventurer.path = path;
    adventurer.talents = talents;
    adventurer.talentsData = talentsData;
    return adventurer;
}

// Each fixture: [label, path, talents, talentsData]. Together they reach every case of the old painter switch.
const FIXTURES: [string, string, string[], Record<string, unknown>][] = [
    [
        'psion awakened mind',
        'psion',
        ['awakened-mind', 'echo'],
        { 'awakened-mind': { bastions: ['telepathy', 'transposition'] } }
    ],
    ['psion empty awakened mind', 'psion', ['awakened-mind'], { 'awakened-mind': { bastions: [] } }],
    [
        'artificer infusion',
        'artificer',
        ['infusion', 'grenades'],
        {
            infusion: {
                touchstones: 'bellows, quicksilver, lens',
                arcana: 'Skyhook',
                babble: 'Boondspire',
                babbleCrucibles: { prefix: '', suffix: '' }
            }
        }
    ],
    [
        'artificer empty infusion',
        'artificer',
        ['infusion'],
        { infusion: { touchstones: '', arcana: '', babble: '', babbleCrucibles: { prefix: '', suffix: '' } } }
    ],
    [
        'adventurer custom',
        'adventurer',
        ['custom', 'mighty'],
        { custom: { name: 'Lucky', description: 'Rolls well', growth: 'More luck' } }
    ],
    [
        'bard inspiration + bardic lore + warcry (non-path)',
        'bard',
        ['inspiration', 'bardic-lore', 'warcry'],
        {
            inspiration: {
                bardicInstrument: 'whistling',
                methods: ['lute', 'cutting-wit'],
                learningMethods: ['dance']
            },
            'bardic-lore': { wises: ['old kings', 'sea shanties', ''] }
        }
    ],
    [
        'bard empty bardic lore',
        'bard',
        ['inspiration', 'bardic-lore'],
        { inspiration: { bardicInstrument: '' }, 'bardic-lore': { wises: [] } }
    ],
    [
        'berserker frenzy both',
        'berserker',
        ['frenzy'],
        { frenzy: { frenzySources: ['pain', 'fear'], notFrenzySources: ['anger'], scars: ['left eye', 'back', ''] } }
    ],
    [
        'berserker frenzy not only',
        'berserker',
        ['frenzy'],
        { frenzy: { frenzySources: [], notFrenzySources: ['anger'], scars: ['', '', ''] } }
    ],
    [
        'berserker frenzy yes only',
        'berserker',
        ['frenzy'],
        { frenzy: { frenzySources: ['pain'], notFrenzySources: [], scars: ['jaw'] } }
    ],
    [
        'berserker frenzy none',
        'berserker',
        ['frenzy'],
        { frenzy: { frenzySources: [], notFrenzySources: [], scars: [] } }
    ],
    [
        'cleric channel divinity',
        'cleric',
        ['channel-divinity'],
        {
            'channel-divinity': {
                god: { name: 'Aure', epithet: 'the Bright' },
                holySymbol: '',
                godDomain: 'Storms',
                tenets: ['Shelter travelers', '', 'Repay kindness'],
                domains: [domain('Wrath'), { name: 'Healing', description: '', tenets: '', magic: '' }, domain('')]
            }
        }
    ],
    [
        'druid wild shape + animal companion + true shape + primordial bonds',
        'druid',
        ['wild-shape', 'animal-companion', 'true-shape', 'primordial-bonds'],
        {
            'wild-shape': { druidicTells: 'mossy hair' },
            'animal-companion': {
                name: 'Bramble',
                description: 'a badger',
                takenAgain: true,
                tricks: ['fetch', 'guard'],
                flaws: ['greedy']
            },
            'true-shape': { shape: 'wolf', wildTalents: ['keen nose', 'pack tactics'] },
            'primordial-bonds': {
                bonds: {
                    fire: { name: 'Fire', intensity: 'deep', nature: 'awe', description: '' },
                    water: { name: 'Water', intensity: '', nature: '', description: '' },
                    earth: { name: 'Earth', intensity: 'lowkey', nature: '', description: '' },
                    air: { name: 'Air', intensity: '', nature: 'curiosity', description: '' }
                }
            }
        }
    ],
    [
        'druid empty companion + true shape without wild talents',
        'druid',
        ['wild-shape', 'animal-companion', 'true-shape'],
        {
            'wild-shape': { druidicTells: '' },
            'animal-companion': { name: '', description: '', takenAgain: false, tricks: [], flaws: [] },
            'true-shape': { shape: 'bear', wildTalents: [] }
        }
    ],
    [
        'fighter weapon mastery + arcane training',
        'fighter',
        ['weapon-mastery', 'arcane-training'],
        {
            'weapon-mastery': { origin: "my father's blade", originCrucible: '', style: 'duelist' },
            'arcane-training': { spellCrucibles: crucibles, builder: { theorem: '', magicSchool: '' }, theorems }
        }
    ],
    [
        'fighter empty origin',
        'fighter',
        ['weapon-mastery'],
        { 'weapon-mastery': { origin: '', originCrucible: '', style: '' } }
    ],
    [
        'monk discipline',
        'monk',
        ['discipline'],
        {
            discipline: {
                martialArtsStyle: { concepts: 'flow', stances: 'crane', weapons: 'staff' },
                martialArtsCrucibles: { concepts: '', stances: '', weapons: '' }
            }
        }
    ],
    [
        'monk empty discipline',
        'monk',
        ['discipline'],
        {
            discipline: {
                martialArtsStyle: { concepts: '', stances: '', weapons: '' },
                martialArtsCrucibles: { concepts: '', stances: '', weapons: '' }
            }
        }
    ],
    [
        'paladin oathsworn + divine blessing',
        'paladin',
        ['oathsworn', 'divine-blessing'],
        {
            oathsworn: { builder: '', tenets: ['Protect', 'Endure', 'Forgive'] },
            'divine-blessing': { god: { name: 'Tor', epithet: '' }, holySymbol: '', domain: domain('War') }
        }
    ],
    [
        'ranger quarry + trophies',
        'ranger',
        ['quarry', 'trophies'],
        {
            quarry: { traps: ['snare', 'pit'] },
            trophies: {
                trophies: [
                    { name: 'wolf fang', description: 'from the alpha' },
                    { name: 'antler', description: '' }
                ]
            }
        }
    ],
    ['ranger empty traps', 'ranger', ['quarry'], { quarry: { traps: [] } }],
    [
        'rogue expertise + eldritch affinity',
        'rogue',
        ['expertise', 'eldritch-affinity'],
        {
            expertise: {
                skillset: 'skullduggery',
                guildTraits: ['ancient', 'ruthless'],
                notGuildTraits: ['secretive'],
                crimeBuilder: '',
                crime: 'stole a crown'
            },
            'eldritch-affinity': { magicPaths: ['shadow'], techniques: ['blink'] }
        }
    ],
    [
        'rogue empty expertise',
        'rogue',
        ['expertise'],
        { expertise: { skillset: '', guildTraits: [], notGuildTraits: [], crimeBuilder: '', crime: '' } }
    ],
    [
        'sorcerer sorcery + eldritch growth + wisps',
        'sorcerer',
        ['sorcery', 'eldritch-growth', 'wisps'],
        {
            sorcery: { magicPaths: ['flame'], techniques: ['burst'], wildSurgeCrucibles: { a: '', b: '' } },
            'eldritch-growth': { name: 'third eye' },
            wisps: { traits: ['bright', 'loyal'] }
        }
    ],
    [
        'sorcerer empty wisps',
        'sorcerer',
        ['sorcery', 'wisps'],
        { sorcery: { magicPaths: [], techniques: [], wildSurgeCrucibles: { a: '', b: '' } }, wisps: { traits: [] } }
    ],
    [
        'warlock pact + otherworldly form on warlock',
        'warlock',
        ['pact', 'otherworldly-form'],
        {
            pact: {
                patron: {
                    name: 'The Hollow',
                    communication: 'dreams',
                    followers: 'a few',
                    details: 'old',
                    color: 'violet',
                    patronCrucibles: { nature: 'cold', desires: 'souls' }
                }
            },
            'otherworldly-form': { effects: ['horns', 'glowing-eyes'] }
        }
    ],
    [
        'bard with otherworldly form (non-path)',
        'bard',
        ['inspiration', 'otherworldly-form'],
        {
            inspiration: { bardicInstrument: 'harp' },
            'otherworldly-form': { effects: ['horns'] }
        }
    ],
    [
        'wizard spellcraft + arcane specialty + alchemist + mastered theorem',
        'wizard',
        ['spellcraft', 'specialty-school', 'alchemist', 'mastered-theorem'],
        {
            spellcraft: { spellCrucibles: crucibles, builder: { theorem: '', magicSchool: '' }, theorems },
            'specialty-school': { magicSchool: 'evocation' },
            alchemist: {
                spellCrucibles: crucibles,
                builder: { theorem: '', magicSchool: '' },
                theorems: [theorems[1]]
            },
            'mastered-theorem': { theorem: 1 }
        }
    ],
    [
        'wizard empty alchemist + unknown key',
        'wizard',
        ['spellcraft', 'alchemist'],
        {
            spellcraft: { spellCrucibles: crucibles, builder: { theorem: '', magicSchool: '' }, theorems: [] },
            alchemist: { spellCrucibles: crucibles, builder: { theorem: '', magicSchool: '' }, theorems: [] },
            'removed-talent': { anything: true },
            'jack-of-all-trades': { 'modify-stats': 1 }
        }
    ],
    ['cleric no talentsData, non-path talents', 'cleric', ['mighty', 'familiar'], {}]
];

// Added with the registry port; the 26 above predate it
const GUARD_FIXTURES: [string, string, string[], Record<string, unknown>][] = [
    [
        'mastered theorem without spellcraft theorem',
        'wizard',
        ['spellcraft', 'mastered-theorem'],
        {
            spellcraft: { spellCrucibles: crucibles, builder: { theorem: '', magicSchool: '' }, theorems },
            'mastered-theorem': { theorem: 5 }
        }
    ],
    [
        'mastered theorem without spellcraft',
        'fighter',
        ['weapon-mastery', 'mastered-theorem'],
        {
            'mastered-theorem': { theorem: 0 }
        }
    ]
];

// Community Edition paths
const CE_FIXTURES: [string, string, string[], Record<string, unknown>][] = [
    [
        'swashbuckler panache + natural moxie + the legend of',
        'swashbuckler',
        ['natural-moxie', 'the-legend-of'],
        {
            panache: {
                entanglements: ['spurned patron', 'bitter rival', ''],
                creeds: ['accept-every-challenge', 'a-good-story'],
                customCreed: 'never leave a debt unpaid'
            },
            'natural-moxie': { skills: ['charm', 'parkour'] },
            'the-legend-of': { name: 'The Crimson Phantom' }
        }
    ],
    [
        'swashbuckler empty panache + empty talents',
        'swashbuckler',
        ['natural-moxie', 'the-legend-of'],
        {
            panache: { entanglements: ['', '', ''], creeds: [], customCreed: '' },
            'natural-moxie': { skills: [] },
            'the-legend-of': { name: '' }
        }
    ],
    [
        'witch hidden magic + bailiwick + familiar + herbalism + homely hovel',
        'witch',
        ['bailiwick', 'familiar', 'herbalism', 'homely-hovel', 'evil-eye'],
        {
            'hidden-magic': {
                words: ['star', 'storm', 'dream'],
                customWords: 'hearth',
                affliction: 'ancestral-ghosts',
                customAffliction: ''
            },
            bailiwick: { word: 'star', title: 'The Witch of Sacred Stars' },
            familiar: { name: 'Brimpsy', description: 'soot toad' },
            herbalism: { herbs: ['Snakeberry', ' Blastbane '] },
            'homely-hovel': { hovel: 'whimsical cottage', traits: ['traveling', 'healing'], customTrait: '' }
        }
    ],
    [
        'witch custom affliction + partial talents',
        'witch',
        ['bailiwick', 'familiar', 'herbalism', 'homely-hovel'],
        {
            'hidden-magic': { words: [], customWords: '', affliction: 'putrid-smell', customAffliction: 'no shadow' },
            bailiwick: { word: '', title: 'The Witch of Howling Gales' },
            familiar: { name: '', description: 'paper pixie' },
            herbalism: { herbs: ['', 'Moonpetal'] },
            'homely-hovel': { hovel: '', traits: [], customTrait: 'the hearth never goes out' }
        }
    ],
    [
        'witch empty hidden magic + empty talents',
        'witch',
        ['bailiwick', 'familiar', 'herbalism', 'homely-hovel'],
        {
            'hidden-magic': { words: [], customWords: '', affliction: '', customAffliction: '' },
            bailiwick: { word: '', title: '' },
            familiar: { name: '', description: '' },
            herbalism: { herbs: ['', ''] },
            'homely-hovel': { hovel: '', traits: [], customTrait: '' }
        }
    ],
    [
        'summoner vassal + monster menagerie + portal network',
        'summoner',
        ['monster-menagerie', 'portal-network', 'shared-soul'],
        {
            vassal: { form: 'gangly frog-like creature that leaps', aspects: ['telepathic', ' Lurker ', '', ''] },
            'monster-menagerie': {
                creatures: [
                    { form: 'sleek squid-like creature that floats', aspects: 'Windcaller' },
                    { form: 'ember wisp', aspects: '' }
                ]
            },
            'portal-network': { travel: 'shadows', customTravel: '' }
        }
    ],
    [
        'summoner partial vassal + custom travel',
        'summoner',
        ['monster-menagerie', 'portal-network'],
        {
            vassal: { form: '', aspects: ['', '', 'big enough to ride', ''] },
            'monster-menagerie': {
                creatures: [
                    { form: '', aspects: 'Bulwark' },
                    { form: '', aspects: '' }
                ]
            },
            'portal-network': { travel: 'trees', customTravel: 'mirrors' }
        }
    ],
    [
        'summoner empty vassal + empty talents',
        'summoner',
        ['monster-menagerie', 'portal-network'],
        {
            vassal: { form: '', aspects: ['', '', '', ''] },
            'monster-menagerie': {
                creatures: [
                    { form: '', aspects: '' },
                    { form: '', aspects: '' }
                ]
            },
            'portal-network': { travel: '', customTravel: '' }
        }
    ]
];

describe('buildTalentNotes', () => {
    it.each(FIXTURES)('%s', (_label, path, talents, talentsData) => {
        expect(buildTalentNotes(make(path, talents, talentsData))).toMatchSnapshot();
    });

    it.each(GUARD_FIXTURES)('%s', (_label, path, talents, talentsData) => {
        expect(buildTalentNotes(make(path, talents, talentsData))).toMatchSnapshot();
    });

    it.each(CE_FIXTURES)('%s', (_label, path, talents, talentsData) => {
        expect(buildTalentNotes(make(path, talents, talentsData))).toMatchSnapshot();
    });
});

describe('pact note after migration', () => {
    it('prints the followers choice of a v1 save', () => {
        const v1 = {
            ...createAdventurer('Old'),
            schemaVersion: 1,
            path: 'warlock',
            talentsData: { pact: { patron: { name: 'N', followers: 'many', followerSize: 'some' } } }
        };
        expect(buildTalentNotes(migrate(v1))[0]).toContain('followers? many');
    });
});
