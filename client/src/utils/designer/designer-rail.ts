import { pickerStepIndex, talentPages } from './catalog-groups';
import { rawSteps } from './designer-draft';
import type { WorldDocument } from '@/utils/world/world-library';

/** A place on the designer's step rail that the canvas can show. */
export type RailPlace = { view: 'catalog' } | { view: 'step'; index: number } | { view: 'talent'; index: number };

function placeKey(place: RailPlace): string {
    return place.view === 'catalog' ? 'catalog' : `${place.view}-${place.index}`;
}

/**
 * Where a place sits on the rail, top to bottom, or -1: Paths & Talents, then each step, with the talent pages under
 * the first step holding a talent picker (or under Paths & Talents when no step holds one), as the rail lists them.
 */
export function railPosition(document: WorldDocument, place: RailPlace): number {
    const pages = talentPages(document).map((page) => `talent-${page.index}`);
    const picker = pickerStepIndex(document);
    const order = ['catalog', ...(picker === -1 ? pages : [])];
    rawSteps(document).forEach((_, index) => {
        order.push(`step-${index}`);
        if (index === picker) order.push(...pages);
    });
    return order.indexOf(placeKey(place));
}
