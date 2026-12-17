import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { theoremList } from '@/talents/core-summaries';
import { joinStrings } from '@/utils/string-util';

/**
 * Write-in boxes the official sheets print inside a talent (spell theorems, magic paths, bastions), filled from the
 * adventurer's talent data. Values are player text: render them as text, never as HTML.
 */
export interface WriteIn {
    /** Key under `Sheet.Fields`. */
    label: string;
    value: (adventurer: Adventurer) => string;
}

function magicPathsAndTechniques(data: { magicPaths?: string[]; techniques?: string[] } | undefined): string {
    if (!data) return '';
    return joinStrings([
        ...(data.magicPaths ?? []).map((path) => t(`Step.Sorcery.Magic-paths.${path}`)),
        ...(data.techniques ?? []).map((technique) => t(`Step.Sorcery.Magic-techniques.${technique}`))
    ]);
}

export const TALENT_WRITE_INS: Record<string, WriteIn[]> = {
    'awakened-mind': [
        {
            label: 'bastions',
            value: (a) =>
                joinStrings(
                    (a.talentsData['awakened-mind']?.bastions ?? []).map((b) => t(`Step.Awakened-mind.Bastions.${b}`))
                )
        }
    ],
    sorcery: [{ label: 'magic-paths', value: (a) => magicPathsAndTechniques(a.talentsData.sorcery) }],
    'eldritch-affinity': [
        { label: 'magic-paths', value: (a) => magicPathsAndTechniques(a.talentsData['eldritch-affinity']) }
    ],
    'arcane-training': [
        { label: 'spell-theorems', value: (a) => theoremList(a.talentsData['arcane-training']?.theorems ?? []) }
    ]
};

/** Talents whose notes line would repeat what a write-in box already shows. */
export const SHOWN_IN_WRITE_INS = ['arcane-training', 'awakened-mind'];

/** Player text for a talent's `field` trackers (pool boxes with a write-in beside them), in tracker order. */
export function fieldValues(id: string, adventurer: Adventurer): string[] {
    if (id === 'channel-divinity')
        return (adventurer.talentsData['channel-divinity']?.domains ?? []).map((d) => d.name);
    if (id === 'divine-blessing') return [adventurer.talentsData['divine-blessing']?.domain.name ?? ''];
    return [];
}

/** The cleric's god, written in the path bar where other paths print "Trackers". */
export function clericGod(adventurer: Adventurer): string {
    const god = adventurer.talentsData['channel-divinity']?.god;
    return god ? joinStrings([god.name, god.epithet].filter(Boolean), ', ') : '';
}

/** The paladin's three tenets, for the tenets box under the path talents. */
export function paladinTenets(adventurer: Adventurer): string[] {
    const tenets = adventurer.talentsData.oathsworn?.tenets ?? [];
    return [0, 1, 2].map((i) => tenets[i] ?? '');
}
