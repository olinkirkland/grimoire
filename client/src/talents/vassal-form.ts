// The build-a-vassal crucible, shared by the Vassal and Monster Menagerie steps.
import vassalData from '@/assets/data/vassal.json';
import { t } from '@/i18n/locale';

const pick = (items: string[]): string => items[Math.floor(Math.random() * items.length)];

/** A random basic form from the crucible, e.g. "gangly frog-like creature that leaps". */
export function randomVassalForm(): string {
    return t('Step.Vassal.Form.template', {
        shape: t(`Step.Vassal.Shapes.${pick(vassalData.shapes)}`),
        creature: t(`Step.Vassal.Creatures.${pick(vassalData.creatures)}`),
        movement: t(`Step.Vassal.Movements.${pick(vassalData.movements)}.verb`)
    });
}
