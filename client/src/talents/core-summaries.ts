// Sheet notes of the core talents (`TalentSpec.summarize`). Keep this file free of component imports (see types.ts).
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { capitalizeFirstLetter, joinStrings, removeHtmlTags } from '@/utils/string-util';
import type * as D from './data-types';

/** "Name (school) • Name (school)" */
export const theoremList = (theorems: D.Theorem[]): string =>
    joinStrings(theorems.map(({ name, magicSchool }) => `${name} (${magicSchool})`));

/** The adventurer path lists every chosen talent in the notes, since its sheet has no talent bubbles. */
export function summarizeCustom(_data: D.CustomData, adventurer: Adventurer): string[] {
    const talentNamesAndDescriptions = adventurer.talents.map(
        (l) =>
            t(`Step.Talents.${capitalizeFirstLetter(l)}.name`).toUpperCase() +
            ': ' +
            removeHtmlTags(t(`Step.Talents.${capitalizeFirstLetter(l)}.description`))
    );
    return [
        t(`Step.Custom.Painter.talents-heading`),
        joinStrings(talentNamesAndDescriptions, '\n'),
        '   ',
        t(`Step.Custom.Painter.notes-heading`)
    ];
}

const methodList = (methods: string[]): string =>
    joinStrings(
        methods.map((m) => t(`Step.Inspiration.Method.${m}`)),
        ` ${t('and')} `
    );

export function summarizeInspiration(data: D.InspirationData): string[] {
    const notes: string[] = [];
    const methods = data.methods ?? [];
    const learning = data.learningMethods ?? [];
    if (methods.length > 0) notes.push(t('Step.Inspiration.Painter.methods', { methods: methodList(methods) }));
    if (learning.length > 0) notes.push(t('Step.Inspiration.Painter.learning', { methods: methodList(learning) }));
    if (data.bardicInstrument.length > 0)
        notes.push(t('Step.Inspiration.Painter.own-method', { method: data.bardicInstrument }));
    return notes;
}

const frenzySourceList = (sources: string[]): string =>
    joinStrings(
        sources.map((s) => t(`Step.Frenzy.Frenzy-source.${s}`).toLowerCase()),
        ` ${t('and')} `
    );

export function summarizeFrenzy(data: D.FrenzyData): string[] {
    const notes: string[] = [];
    const { frenzySources, notFrenzySources } = data;
    if (frenzySources.length > 0 && notFrenzySources.length > 0) {
        notes.push(
            t(`Step.Frenzy.Painter.sources`, {
                sources: frenzySourceList(frenzySources),
                notSources: frenzySourceList(notFrenzySources)
            })
        );
    } else if (notFrenzySources.length > 0) {
        notes.push(t(`Step.Frenzy.Painter.sources-only-no`, { notSources: frenzySourceList(notFrenzySources) }));
    } else if (frenzySources.length > 0) {
        notes.push(t(`Step.Frenzy.Painter.sources-only-yes`, { sources: frenzySourceList(frenzySources) }));
    }
    notes.push(t(`Step.Frenzy.Painter.scars`, { scars: joinStrings(data.scars) }));
    return notes;
}

export function summarizeChannelDivinity(data: D.ChannelDivinityData): string[] {
    const notes: string[] = [];
    if (data.godDomain) notes.push(t('Step.Channel-divinity.Painter.god-domain', { domain: data.godDomain }));
    const tenets = (data.tenets ?? []).filter(Boolean);
    if (tenets.length > 0) notes.push(t('Step.Channel-divinity.Painter.tenets', { tenets: joinStrings(tenets) }));
    data.domains.forEach((rite, index) => {
        if (!rite.name) return;
        const kind = index === 0 ? 'major' : 'minor';
        notes.push(
            rite.magic
                ? t(`Step.Channel-divinity.Painter.${kind}-rite`, { name: rite.name, magic: rite.magic })
                : t(`Step.Channel-divinity.Painter.${kind}-rite-name`, { name: rite.name })
        );
    });
    return notes;
}

export function summarizeWildShape(data: D.WildShapeData): string[] {
    return data.druidicTells.length > 0
        ? [t('Step.Wild-shape.Painter.druidic-tells', { tells: data.druidicTells })]
        : [];
}

export function summarizeWeaponMastery(data: D.WeaponMasteryData): string[] {
    const { origin } = data;
    return origin.length > 0 ? [t('Step.Weapon-mastery.Painter.weapon-origin', { origin })] : [];
}

export function summarizeDiscipline(data: D.DisciplineData): string[] {
    const { concepts, stances, weapons } = data.martialArtsStyle;
    const parts: string[] = [];
    if (concepts.length > 0) parts.push(t('Step.Discipline.Painter.concepts', { concepts }));
    if (stances.length > 0) parts.push(t('Step.Discipline.Painter.stances', { stances }));
    if (weapons.length > 0) parts.push(t('Step.Discipline.Painter.weapons', { weapons }));
    return [t(`Step.Discipline.Painter.martial-arts-style`, { style: joinStrings(parts) })];
}

export function summarizeQuarry(data: D.QuarryData): string[] {
    return data.traps.length > 0 ? [t(`Step.Quarry.Painter.traps`, { traps: joinStrings(data.traps) })] : [];
}

const guildTraitList = (traits: string[]): string =>
    joinStrings(traits.map((trait) => t(`Step.Expertise.Thieves-guild.Table.${trait}`)));

export function summarizeExpertise(data: D.ExpertiseData): string[] {
    const notes: string[] = [];
    const { guildTraits, notGuildTraits, crime } = data;
    const skills = data.skills ?? [];
    if (skills.length > 0)
        notes.push(
            t('Step.Expertise.Painter.skills', {
                skills: joinStrings(skills.map((skill) => t(`Step.Natural-moxie.Skills.${skill}.name`)))
            })
        );
    if (guildTraits.length > 0)
        notes.push(t(`Step.Expertise.Painter.guild-traits`, { traits: guildTraitList(guildTraits) }));
    if (notGuildTraits.length > 0)
        notes.push(t(`Step.Expertise.Painter.not-guild-traits`, { traits: guildTraitList(notGuildTraits) }));
    if (crime.length > 0) notes.push(t(`Step.Expertise.Painter.criminal-history`, { crime }));
    return notes;
}

export function summarizeSorcery(data: D.SorceryData): string[] {
    const twists = data.twists ?? [];
    if (twists.length === 0) return [];
    return [
        t('Step.Sorcery.Painter.twists', {
            twists: joinStrings(twists.map((twist) => t(`Step.Sorcery.Twists.${twist}`)))
        })
    ];
}

export function summarizePact(data: D.PactData): string[] {
    const { name, followers, communication, color, details } = data.patron;
    return [t(`Step.Pact.Painter.patron`, { name, followerSize: followers, communication, color, details })];
}

export function summarizeSpellcraft(data: D.SpellcraftData): string[] {
    return [t(`Step.Spellcraft.Painter.theorems`, { theorems: theoremList(data.theorems) })];
}

export function summarizePanache(data: D.PanacheData): string[] {
    const notes: string[] = [];
    const entanglements = data.entanglements.filter((e) => e.trim().length > 0);
    if (entanglements.length > 0)
        notes.push(t('Step.Panache.Painter.entanglements', { entanglements: joinStrings(entanglements) }));
    const creeds = [
        ...data.creeds.map((creed) => t(`Step.Panache.Creed.Table.${creed}`)),
        ...(data.customCreed.trim() ? [data.customCreed.trim()] : [])
    ];
    if (creeds.length > 0) notes.push(t('Step.Panache.Painter.creeds', { creeds: joinStrings(creeds) }));
    return notes;
}

export function summarizeInfusion(data: D.InfusionData): string[] {
    const notes: string[] = [];
    if (data.arcana?.trim()) notes.push(t('Step.Infusion.Painter.arcana', { arcana: data.arcana.trim() }));
    if (data.touchstones?.trim())
        notes.push(t('Step.Infusion.Painter.touchstones', { touchstones: data.touchstones.trim() }));
    return notes;
}

export function summarizeAwakenedMind(data: D.AwakenedMindData): string[] {
    const bastions = (data.bastions ?? []).map((bastion) => t(`Step.Awakened-mind.Bastions.${bastion}`));
    return bastions.length > 0 ? [t('Step.Awakened-mind.Painter.bastions', { bastions: joinStrings(bastions) })] : [];
}

export function summarizeHiddenMagic(data: D.HiddenMagicData): string[] {
    const notes: string[] = [];
    const words = [
        ...data.words.map((word) => t(`Step.Hidden-magic.Words.${word}`)),
        ...(data.customWords.trim() ? [data.customWords.trim()] : [])
    ];
    if (words.length > 0) notes.push(t('Step.Hidden-magic.Painter.words', { words: joinStrings(words) }));
    const affliction =
        data.customAffliction.trim() ||
        (data.affliction ? t(`Step.Hidden-magic.Afflictions.Table.${data.affliction}`) : '');
    if (affliction) notes.push(t('Step.Hidden-magic.Painter.affliction', { affliction }));
    return notes;
}

export function summarizeVassal(data: D.VassalData): string[] {
    const notes: string[] = [];
    const form = data.form.trim();
    if (form) notes.push(t('Step.Vassal.Painter.form', { form }));
    const aspects = data.aspects.map((aspect) => aspect.trim()).filter((aspect) => aspect.length > 0);
    if (aspects.length > 0) notes.push(t('Step.Vassal.Painter.aspects', { aspects: joinStrings(aspects) }));
    return notes;
}
