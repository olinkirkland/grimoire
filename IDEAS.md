# Ideas

Only ideas for the current vertical slice (Fighter + Wizard on `grimoire-worlds`). Older and longer-term ideas are in `archived-ideas/`.

- Designer:
    - I want to be able to "Group" blocks in a frame. If Blocks are in a frame, they don't show their own background/panel and remove all padding from their own component. Discuss how I can implement this. Frames have a property panel, too. They have two modes (select from drop-down), one that shows the typical background color and one that has a translucent glass effect background: backdrop-filter: blur(2px);
        - I think adding a frame can be like adding any other block, but then you can drag other blocks in/out of it. Those blocks then have a note at the top of their properties "Inside Frame X", with a button to select the frame from the block.
        - The Frame's properties panel has a list of the contained blocks.

- Themes (Hub is making a design page first: four theme palettes + fonts and Theme Card designs):
    - World Settings > Default Theme:
        - Let users choose one of these themes: Grimwild Light, Grimwild Dark, High Fantasy, Woodland
        - Each theme has different COLORS and TYPOGRAPHY.
        - Themes are represented by small THEME CARDS (new component!) that contain the fonts on a "--background" color card, followed by the overlapping circles of the different theme colors.

- Theme should also be an app-wide setting modal, and a boolean (checkbox) setting indicating to always use this theme regardless of what theme a world has picked
    - App-wide settings: Need a settings button on the home page for app-wide settings, launches the app-wide settings modal. This modal also lets you view your relevant localstorage data (characters and worlds) and estimated sizes of each.
