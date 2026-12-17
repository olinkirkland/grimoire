import WORDS from '../data/words-list.json';
const flatWordsList: string[] = Object.values(WORDS).flat();

// Select partsCount random words from the flatWordsList and join them with hyphens.
// Uniqueness is enforced by the database's UNIQUE constraint (see createDataEntry).
export function generateSemanticId(partsCount: number = 4): string {
    const selectedWords: string[] = [];
    const wordsListLength = flatWordsList.length;

    while (selectedWords.length < partsCount) {
        const randomIndex = Math.floor(Math.random() * wordsListLength);
        const word = flatWordsList[randomIndex];
        if (!selectedWords.includes(word)) selectedWords.push(word);
    }

    return selectedWords.join('-');
}
