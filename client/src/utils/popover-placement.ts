export type PopoverSide = 'below' | 'above';

/** Gap in px between the anchor and the panel (room for the notch). */
export const POPOVER_GAP = 10;
/** Keeps the panel this far from the viewport's side edges. */
export const POPOVER_MARGIN = 8;

/** Opens below the anchor unless that does not fit (with `gap` px between them) and there is more room above. */
export function choosePlacement(
    anchor: { top: number; bottom: number },
    panelHeight: number,
    viewportHeight: number,
    gap = POPOVER_GAP
): PopoverSide {
    const needed = panelHeight + gap;
    const roomBelow = viewportHeight - anchor.bottom;
    const roomAbove = anchor.top;
    return roomBelow >= needed || roomBelow >= roomAbove ? 'below' : 'above';
}

/**
 * Centers the panel on the anchor, then keeps it inside the viewport. Returns the panel's left edge relative to the
 * anchor's left edge, and the notch's x relative to the panel's left edge (both px).
 */
export function horizontalOffsets(
    anchor: { left: number; width: number },
    panelWidth: number,
    viewportWidth: number
): { left: number; notch: number } {
    const center = anchor.left + anchor.width / 2;
    const maxLeft = Math.max(POPOVER_MARGIN, viewportWidth - POPOVER_MARGIN - panelWidth);
    const panelLeft = Math.min(Math.max(center - panelWidth / 2, POPOVER_MARGIN), maxLeft);
    return { left: panelLeft - anchor.left, notch: center - panelLeft };
}
