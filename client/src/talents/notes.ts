import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { isTalentInPath } from '@/utils/adventurer-util';
import { capitalizeFirstLetter, joinStrings } from '@/utils/string-util';
import { getTalentSpec } from './registry';

/**
 * The lines written into the sheet's notes section: non-path talents first, then each talent's `summarize` lines in
 * `talentsData` order. Unknown keys and talents without `summarize` add nothing. Pure: the painter draws the result.
 */
export function buildTalentNotes(adventurer: Adventurer): string[] {
    const notes: string[] = [];
    for (const [key, data] of Object.entries(adventurer.talentsData)) {
        const lines = getTalentSpec(key)?.summarize?.(data, adventurer);
        if (lines) notes.push(...lines);
    }

    const { path } = adventurer;
    const nonPathTalents = path
        ? adventurer.talents.filter((talent) => !isTalentInPath(talent, path))
        : adventurer.talents;
    if (nonPathTalents.length > 0)
        notes.unshift(
            t(`Step.Talents.Painter.non-path-talents`, {
                talents: joinStrings(nonPathTalents.map((l) => t(`Step.Talents.${capitalizeFirstLetter(l)}.name`)))
            })
        );

    return notes;
}
