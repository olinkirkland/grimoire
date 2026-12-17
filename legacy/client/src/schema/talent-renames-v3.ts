/**
 * Grimwild v1.4 -> Community Edition talent ids (schema v3).
 * Only renames live here: the same talent under a new name, maybe with tweaked rules. A renamed talent keeps its
 * saved data under the new id. Talents the CE removed are not listed; they are dropped on load once they leave the
 * registry (see `dropUnregisteredTalents` in `./migrate`).
 */
export const TALENT_RENAMES_V3: Readonly<Record<string, string>> = {
    // Core talents
    bardsong: 'inspiration', // CE bard core: same per-session pool to bolster allies and sway foes
    'hunters-mark': 'quarry', // CE ranger core: same mark-your-prey core talent
    ingenuity: 'infusion', // CE artificer core: same gadget-crafting core talent

    // Path talents
    warsongs: 'warcry', // Berserker: twice per session borrow the bard core (v1.4 bardsong, CE inspiration's effects)
    'disturbed-mind': 'tumultuous-mind', // Psion: CE Tumultuous Mind is Disturbed Mind's text (set a response, pass vex)
    'mind-thief': 'mind-blast', // Psion: critical bastion roll + mental collateral damage + one-time ritual-level effect
    'according-to-plan': 'mastermind', // Rogue: per-session flashback to subterfuge, montage roll, GM takes suspense
    'subtle-casting': 'metamagic', // Sorcerer: subtle casting is now one of Metamagic's touchstones
    ritualist: 'blood-rituals', // Warlock: +1d on a ritual and replace one of its anchors with yourself
    'eldritch-weaponry': 'magus', // Warlock: the weapon-and-magic talent, now an enchanted weapon
    'arcane-specialty': 'specialty-school', // Wizard: same text: specialty school on all theorems, spark on a critical
    arcanist: 'archivist', // Wizard: gain minor and major arcana, drop fewer dice when rolling an arcana's pool
    automatons: 'animate-objects', // Artificer: three helpers with 2d power pools that assist with 1d
    'double-barreled-blunderbuss': 'wandslinger' // Artificer: weapon with six shot types, once per session secondary effect
};

/**
 * v1.4 ids whose name the CE reuses for a different talent, dropped before the renames above run.
 * v1.4 Tumultuous Mind (spend power points for potency on defense) has no CE counterpart; the CE gives its name to
 * Disturbed Mind.
 * v1.4 Familiar (Wizard) and Herbalism (Druid) left their paths; the CE gives both names to Witch talents with new
 * rules (Herbalism: trivial and minor potions instead of minor and major). The registry knows the ids again, so they
 * are dropped here rather than on load.
 */
export const TALENT_IDS_REPLACED_V3: readonly string[] = ['tumultuous-mind', 'familiar', 'herbalism'];
