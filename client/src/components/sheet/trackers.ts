/**
 * Play trackers printed next to a talent on the sheet (castings, pools, push boxes).
 *
 * Prototype data for the Wizard sheet only (#10). It belongs on each talent's registry entry, where `TalentSpec`
 * already reserves a `tracker` field; move it there when the dynamic sheet replaces the PNG painter.
 */
export interface SheetTracker {
    /** Key under `Sheet.Trackers` in the translations. */
    label: string;
    shape: 'square' | 'circle';
    /** Boxes available from the start. */
    boxes: number;
    /** Boxes unlocked later (growth), drawn in gray. */
    extra?: number;
    /** One big box for a die pool, e.g. Alchemist's potions. */
    large?: boolean;
    /** Box and label side by side instead of label above boxes. */
    inline?: boolean;
}

export const TALENT_TRACKERS: Record<string, SheetTracker[]> = {
    spellcraft: [
        { label: 'spells', shape: 'square', boxes: 4, extra: 3 },
        { label: 'potent-spells', shape: 'square', boxes: 2, extra: 3 }
    ],
    alchemist: [{ label: 'potions', shape: 'square', boxes: 1, large: true }],
    familiar: [{ label: 'push', shape: 'square', boxes: 1, inline: true }],
    'mastered-theorem': [{ label: 'potent', shape: 'square', boxes: 1, inline: true }],
    'prepared-spell': [{ label: 'story', shape: 'circle', boxes: 1, inline: true }]
};
