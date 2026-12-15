// Sheet notes of the path talents (`TalentSpec.summarize`). Keep this file free of component imports (see types.ts).
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { Path } from '@/path';
import { capitalizeFirstLetter, joinStrings } from '@/utils/string-util';
import { domainNote, theoremList } from './core-summaries';
import type * as D from './data-types';

const magicSchoolLabel = (magicSchool: string): string =>
    t(`Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(magicSchool)}.label`);

export function summarizeBardicLore(data: D.BardicLoreData): string[] {
    return data.wises.length > 0 ? [t('Step.Bardic-lore.Painter.wises', { wises: joinStrings(data.wises) })] : [];
}

export function summarizeWarcry(data: D.WarcryData): string[] {
    return [t('Step.Warcry.Painter.warsongs', { warsongs: joinStrings(data.songs) })];
}

export function summarizeTrueShape(data: D.TrueShapeData): string[] {
    const { shape, wildTalents } = data;
    if (shape.length === 0) return [];
    if (wildTalents.length > 0)
        return [t('Step.True-shape.Painter.true-shape', { shape, wildTalents: joinStrings(wildTalents, ', ') })];
    return [t('Step.True-shape.Painter.true-shape-no-wild-talent', { shape: t(`Step.True-shape.${shape}`) })];
}

export function summarizeArcaneTraining(data: D.ArcaneTrainingData, adventurer: Adventurer): string[] {
    // Fighter sheets have a theorems field, where the painter writes them instead
    if (data.theorems.length === 0 || adventurer.path === Path.FIGHTER) return [];
    return [t('Step.Arcane-training.Painter.theorems', { theorems: theoremList(data.theorems) })];
}

export function summarizePrimordialForces(data: D.PrimordialForcesData, adventurer: Adventurer): string[] {
    // Monk sheets list the forces, which the painter circles instead
    if (adventurer.path === Path.MONK) return [];
    const forces = data.forces.map((force) => t(`Step.Primordial-forces.${force}`));
    return [t(`Step.Primordial-forces.Painter.primordial-forces`, { forces: joinStrings(forces) })];
}

export function summarizePrimordialBonds(data: D.PrimordialBondsData): string[] {
    const bonds = Object.values(data.bonds).map(({ name, intensity, nature }) =>
        intensity || nature ? `${name} (${joinStrings([intensity, nature], ' ')})` : name
    );
    return [t(`Step.Primordial-bonds.Painter.bonds`, { bonds: joinStrings(bonds) })];
}

export function summarizeDivineBlessing(data: D.DivineBlessingData): string[] {
    const { god, domain } = data;
    const notes = [t('Step.Divine-blessing.Painter.god', { name: joinStrings([god.name, god.epithet], ', ') })];
    if (domain) notes.push(domainNote(domain, 'minor'));
    return notes;
}

export function summarizeAnimalCompanion(data: D.AnimalCompanionData): string[] {
    const { name, description, tricks, flaws } = data;
    const notes = [
        !name && !description
            ? t(`Step.Animal-companion.Painter.no-animal-name`)
            : t(`Step.Animal-companion.Painter.animal-name`, { name: joinStrings([name, description]) })
    ];
    const tricksAndFlaws: string[] = [];
    if (tricks.length > 0)
        tricksAndFlaws.push(t(`Step.Animal-companion.Painter.tricks`, { tricks: joinStrings(tricks) }));
    if (flaws.length > 0) tricksAndFlaws.push(t(`Step.Animal-companion.Painter.flaws`, { flaws: joinStrings(flaws) }));
    if (tricksAndFlaws.length > 0) notes.push(joinStrings(tricksAndFlaws, ' ... '));
    return notes;
}

export function summarizeTrophies(data: D.TrophiesData): string[] {
    const trophies = data.trophies.map(({ name, description }) => name + (description ? ` (${description})` : ''));
    return [t(`Step.Trophies.Painter.trophies`, { trophies: joinStrings(trophies) })];
}

export function summarizeEldritchGrowth(data: D.EldritchGrowthData): string[] {
    return [t(`Step.Eldritch-growth.Painter.eldritch-growth`, { growth: data.name })];
}

export function summarizeWisps(data: D.WispsData): string[] {
    if (data.traits.length === 0) return [];
    const traits = data.traits.map((trait) => t(`Step.Wisps.Traits.${trait}`));
    return [t(`Step.Wisps.Painter.wisp-traits`, { traits: joinStrings(traits) })];
}

export function summarizeOtherworldlyForm(data: D.OtherworldlyFormData, adventurer: Adventurer): string[] {
    // Warlock sheets list the effects, which the painter circles instead
    if (adventurer.path === Path.WARLOCK) return [];
    return [t(`Step.Otherworldly-form.Painter.otherworldly-form`, { effects: joinStrings(data.effects) })];
}

export function summarizeSpecialtySchool(data: D.SpecialtySchoolData): string[] {
    return [t(`Step.Specialty-school.Painter.arcane-specialty`, { magicSchool: magicSchoolLabel(data.magicSchool) })];
}

export function summarizeAlchemist(data: D.AlchemistData): string[] {
    return data.theorems.length > 0
        ? [t(`Step.Alchemist.Painter.recipes`, { recipes: theoremList(data.theorems) })]
        : [];
}

export function summarizeFamiliar(data: D.FamiliarData): string[] {
    return [t(`Step.Familiar.Painter.familiar`, { name: data.name, description: data.description })];
}

/** Reads the chosen theorem from spellcraft; no line when spellcraft or that theorem is missing. */
export function summarizeMasteredTheorem(data: D.MasteredTheoremData, adventurer: Adventurer): string[] {
    const theorems: D.Theorem[] = adventurer.talentsData.spellcraft?.theorems ?? [];
    const theorem: D.Theorem | undefined = theorems[data.theorem];
    if (!theorem) return [];
    return [
        t(`Step.Mastered-theorem.Painter.mastered-theorem`, {
            theorem: theorem.name,
            magicSchool: magicSchoolLabel(theorem.magicSchool)
        })
    ];
}

export function summarizeNaturalMoxie(data: D.NaturalMoxieData): string[] {
    if (data.skills.length === 0) return [];
    const skills = data.skills.map((skill) => t(`Step.Natural-moxie.Skills.${skill}.name`));
    return [t('Step.Natural-moxie.Painter.skills', { skills: joinStrings(skills) })];
}

export function summarizeTheLegendOf(data: D.TheLegendOfData): string[] {
    return data.name.trim() ? [t('Step.The-legend-of.Painter.name', { name: data.name.trim() })] : [];
}
