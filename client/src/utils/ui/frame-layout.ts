/**
 * The layout classes of a frame's block list, shared by the player view and the designer canvas: one block under
 * another (`vertical`, the default), or equal columns side by side (`horizontal`, styled in `styles.scss`), which
 * stack under the `max-md` breakpoint.
 */
export function frameLayoutClasses(layout: unknown): string[] {
    return layout === 'horizontal' ? ['frame-layout--horizontal'] : ['flex', 'flex-col'];
}

/** Whether a frame with `style` draws its panel: `plain` and `glass` do. */
export function framePanel(style: unknown): boolean {
    return style === 'plain' || style === 'glass';
}
