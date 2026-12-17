/** A complete Wizard for the test world. */
export function sampleCharacter() {
    return {
        schemaVersion: 1,
        id: 'sample-ilsa',
        worldId: 'test-world',
        worldSnapshot: {},
        fields: {
            'identity.name': 'Ilsa',
            'heritage.folk': 'elves',
            'heritage.name': 'Elves of the Misty Isles',
            'heritage.wises': ['cartography', 'local spirits', 'lost relics'],
            background: 'hunter',
            'background.wises': ['survival', 'tracks', 'wildlife behavior'],
            'personality.traits': { plus: ['Curious', 'Stubborn'], minus: ['Quiet'] },
            'personality.desires': { plus: ['Knowledge', 'Thrills'], minus: ['Wealth'] },
            'personality.features': ['wiry', 'faded robes', 'ink-stained fingers'],
            path: 'wizard',
            'talents.chosen': ['spellcraft', 'mastered-theorem'],
            'talents.spellcraft.theorems': ['Flaming Claw', 'Slime Wall', 'Dazzling Aura', 'Spirit Gate'],
            'talents.mastered-theorem.theorem': 'Slime Wall',
            stats: { brawn: 1, agility: 2, wits: 3, presence: 2 }
        }
    };
}
