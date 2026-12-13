import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { Path } from '@/path';
import { isTalentInPath } from '@/utils/adventurer-util';
import { capitalizeFirstLetter, joinStrings, removeHtmlTags } from '@/utils/string-util';
import { Talent } from './registry';

const theoremList = (theorems: { name: string; magicSchool: string }[]) =>
    joinStrings(theorems.map(({ name, magicSchool }) => `${name} (${magicSchool})`));

const frenzySourceList = (sources: string[]) =>
    joinStrings(
        sources.map((s) => t(`Step.Frenzy.Frenzy-source.${s}`).toLowerCase()),
        ` ${t('and')} `
    );

/**
 * The lines written into the sheet's notes section: non-path talents first, then each talent's notes in
 * `talentsData` order. Pure: the painter draws the result.
 */
export function buildTalentNotes(adventurer: Adventurer): string[] {
    const notesArray: string[] = [];

    // `any`: untyped view of talentsData for the switch below, where each case reads its own talent's fields.
    // Goes away when the switch moves into the talent registry (#8).
    const looseTalentsData: Record<string, any> = adventurer.talentsData;

    for (const [key, talent] of Object.entries(looseTalentsData)) {
        switch (key) {
            case Talent.BARDSONG:
                notesArray.push(
                    `${t(`Step.Bardsong.Painter.bardic-instrument`, { instrument: talent.bardicInstrument })}`
                );
                break;
            case Talent.FRENZY:
                if (talent.frenzySources.length > 0 && talent.notFrenzySources.length > 0) {
                    notesArray.push(
                        t(`Step.Frenzy.Painter.sources`, {
                            sources: frenzySourceList(talent.frenzySources),
                            notSources: frenzySourceList(talent.notFrenzySources)
                        })
                    );
                } else if (talent.notFrenzySources.length > 0) {
                    notesArray.push(
                        t(`Step.Frenzy.Painter.sources-only-yes`, {
                            notSources: frenzySourceList(talent.notFrenzySources)
                        })
                    );
                } else if (talent.frenzySources.length) {
                    notesArray.push(
                        t(`Step.Frenzy.Painter.sources-only-no`, { sources: frenzySourceList(talent.frenzySources) })
                    );
                }
                notesArray.push(t(`Step.Frenzy.Painter.scars`, { scars: joinStrings(talent.scars) }));
                break;
            case Talent.CHANNEL_DIVINITY:
                talent.domains.forEach((domain: any, index: number) => {
                    notesArray.push(
                        t(`Step.Channel-divinity.Painter.${index === 0 ? 'major' : 'minor'}-domain`, { ...domain })
                    );
                });
                break;
            case Talent.WILD_SHAPE:
                if (talent.druidicTells.length > 0)
                    notesArray.push(`${t('Step.Wild-shape.Painter.druidic-tells', { tells: talent.druidicTells })}`);
                break;
            case Talent.WEAPON_MASTERY: {
                const { origin } = talent;
                if (origin.length > 0) notesArray.push(`${t('Step.Weapon-mastery.Painter.weapon-origin', { origin })}`);
                break;
            }
            case Talent.DISCIPLINE: {
                const { concepts, stances, weapons } = talent.martialArtsStyle;
                const partsArray = [];
                if (concepts.length > 0) partsArray.push(t('Step.Discipline.Painter.concepts', { concepts }));
                if (stances.length > 0) partsArray.push(t('Step.Discipline.Painter.stances', { stances }));
                if (weapons.length > 0) partsArray.push(t('Step.Discipline.Painter.weapons', { weapons }));
                notesArray.push(t(`Step.Discipline.Painter.martial-arts-style`, { style: joinStrings(partsArray) }));
                break;
            }
            case Talent.HUNTERS_MARK:
                if (talent.traps.length > 0)
                    notesArray.push(t(`Step.Hunters-mark.Painter.traps`, { traps: joinStrings(talent.traps) }));
                break;
            case Talent.EXPERTISE: {
                const { guildTraits, notGuildTraits, crime } = talent;
                const traitList = (traits: string[]) =>
                    joinStrings(traits.map((trait) => t(`Step.Expertise.Thieves-guild.Table.${trait}`)));
                if (guildTraits.length > 0)
                    notesArray.push(t(`Step.Expertise.Painter.guild-traits`, { traits: traitList(guildTraits) }));
                if (notGuildTraits.length > 0)
                    notesArray.push(
                        t(`Step.Expertise.Painter.not-guild-traits`, { traits: traitList(notGuildTraits) })
                    );
                if (crime.length > 0) notesArray.push(t(`Step.Expertise.Painter.criminal-history`, { crime }));
                break;
            }
            case Talent.PACT:
                notesArray.push(t(`Step.Pact.Painter.patron`, { ...talent.patron }));
                break;
            case Talent.SPELLCRAFT:
                notesArray.push(t(`Step.Spellcraft.Painter.theorems`, { theorems: theoremList(talent.theorems) }));
                break;
            case Talent.CUSTOM: {
                notesArray.push(t(`Step.Custom.Painter.talents-heading`));
                const talentNamesAndDescriptions = adventurer.talents.map(
                    (l) =>
                        t(`Step.Talents.${capitalizeFirstLetter(l)}.name`).toUpperCase() +
                        ': ' +
                        removeHtmlTags(t(`Step.Talents.${capitalizeFirstLetter(l)}.description`))
                );
                notesArray.push(joinStrings(talentNamesAndDescriptions, '\n'));
                notesArray.push('   ');
                notesArray.push(t(`Step.Custom.Painter.notes-heading`));
                break;
            }
            case Talent.BARDIC_LORE:
                if (talent.wises.length > 0)
                    notesArray.push(
                        `${t('Step.Bardic-lore.Painter.wises', { wises: joinStrings(looseTalentsData[Talent.BARDIC_LORE].wises) })}`
                    );
                break;
            case Talent.WARSONGS:
                notesArray.push(`${t('Step.Warsongs.Painter.warsongs', { warsongs: joinStrings(talent.songs) })}`);
                break;
            case Talent.TRUE_SHAPE: {
                const { shape, wildTalents } = talent;
                if (shape.length > 0) {
                    if (wildTalents.length > 0) {
                        notesArray.push(
                            `${t('Step.True-shape.Painter.true-shape', { shape, wildTalents: joinStrings(wildTalents, ', ') })}`
                        );
                    } else {
                        notesArray.push(
                            `${t('Step.True-shape.Painter.true-shape-no-wild-talent', { shape: t(`Step.True-shape.${shape}`) })}`
                        );
                    }
                }
                break;
            }
            case Talent.ARCANE_TRAINING:
                // On fighters the painter writes the theorems on the sheet instead
                if (talent.theorems.length > 0 && adventurer.path !== Path.FIGHTER)
                    notesArray.push(
                        `${t('Step.Arcane-training.Painter.theorems', { theorems: theoremList(talent.theorems) })}`
                    );
                break;
            case Talent.PRIMORDIAL_FORCES:
                // On monks the painter circles the forces instead
                if (adventurer.path !== Path.MONK)
                    notesArray.push(
                        t(`Step.Primordial-forces.Painter.primordial-forces`, {
                            forces: joinStrings(
                                talent.forces.map((force: string) => t(`Step.Primordial-forces.${force}`))
                            )
                        })
                    );
                break;
            case Talent.PRIMORDIAL_BONDS: {
                const primordialBonds = Object.values(talent.bonds).map((bond) => {
                    const { name, intensity, nature } = bond as { name: string; intensity: string; nature: string };
                    const intensityAndNature = `${joinStrings([intensity, nature], ' ')}`;
                    return intensity || nature ? `${name} (${intensityAndNature})` : name;
                });
                notesArray.push(t(`Step.Primordial-bonds.Painter.bonds`, { bonds: joinStrings(primordialBonds) }));
                break;
            }
            case Talent.DIVINE_BLESSING: {
                const { god, domain } = talent;
                const combinedName = joinStrings([god.name, god.epithet], ', ');
                notesArray.push(`${t('Step.Divine-blessing.Painter.god', { name: combinedName })}`);
                if (domain) notesArray.push(t('Step.Channel-divinity.Painter.minor-domain', { ...domain }));
                break;
            }
            case Talent.ANIMAL_COMPANION: {
                const { tricks, flaws } = talent;
                if (!talent.name && !talent.description) {
                    notesArray.push(t(`Step.Animal-companion.Painter.no-animal-name`));
                } else {
                    notesArray.push(
                        t(`Step.Animal-companion.Painter.animal-name`, {
                            name: joinStrings([talent.name, talent.description])
                        })
                    );
                }
                const tricksAndFlaws = [];
                if (tricks.length > 0)
                    tricksAndFlaws.push(t(`Step.Animal-companion.Painter.tricks`, { tricks: joinStrings(tricks) }));
                if (flaws.length > 0)
                    tricksAndFlaws.push(t(`Step.Animal-companion.Painter.flaws`, { flaws: joinStrings(flaws) }));
                if (tricksAndFlaws.length > 0) notesArray.push(joinStrings(tricksAndFlaws, ' ... '));
                break;
            }
            case Talent.TROPHIES: {
                const trophiesArray = talent.trophies.map(
                    ({ name, description }: { name: string; description: string }) =>
                        name + (description ? ` (${description})` : '')
                );
                notesArray.push(t(`Step.Trophies.Painter.trophies`, { trophies: joinStrings(trophiesArray) }));
                break;
            }
            case Talent.ELDRITCH_GROWTH:
                notesArray.push(t(`Step.Eldritch-growth.Painter.eldritch-growth`, { growth: talent.name }));
                break;
            case Talent.WISPS:
                if (talent.traits.length > 0)
                    notesArray.push(
                        t(`Step.Wisps.Painter.wisp-traits`, {
                            traits: joinStrings(talent.traits.map((trait: string) => t(`Step.Wisps.Traits.${trait}`)))
                        })
                    );
                break;
            case Talent.OTHERWORLDLY_FORM:
                // On warlocks the painter circles the effects instead
                if (adventurer.path !== Path.WARLOCK)
                    notesArray.push(
                        t(`Step.Otherworldly-form.Painter.otherworldly-form`, {
                            effects: joinStrings(talent.effects)
                        })
                    );
                break;
            case Talent.ARCANE_SPECIALTY:
                notesArray.push(
                    t(`Step.Arcane-specialty.Painter.arcane-specialty`, {
                        magicSchool: t(
                            `Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(talent.magicSchool)}.label`
                        )
                    })
                );
                break;
            case Talent.ALCHEMIST:
                if (talent.theorems.length > 0)
                    notesArray.push(t(`Step.Alchemist.Painter.recipes`, { recipes: theoremList(talent.theorems) }));
                break;
            case Talent.FAMILIAR:
                notesArray.push(
                    t(`Step.Familiar.Painter.familiar`, { name: talent.name, description: talent.description })
                );
                break;
            case Talent.MASTERED_THEOREM: {
                const masteredTheorem = looseTalentsData[Talent.SPELLCRAFT].theorems[talent.theorem];
                notesArray.push(
                    t(`Step.Mastered-theorem.Painter.mastered-theorem`, {
                        theorem: masteredTheorem.name,
                        magicSchool: t(
                            `Step.Spellcraft.Magic-schools.${capitalizeFirstLetter(masteredTheorem.magicSchool)}.label`
                        )
                    })
                );
                break;
            }
        }
    }

    // Non-path talents go first
    const nonPathTalents = adventurer.talents.filter((talent) => !isTalentInPath(talent, adventurer.path!));
    if (nonPathTalents.length > 0)
        notesArray.unshift(
            t(`Step.Talents.Painter.non-path-talents`, {
                talents: joinStrings(nonPathTalents.map((l) => t(`Step.Talents.${capitalizeFirstLetter(l)}.name`)))
            })
        );

    return notesArray;
}
