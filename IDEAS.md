# Ideas

Only ideas for the current vertical slice (Fighter + Wizard on `grimoire-worlds`). Older and longer-term ideas are in `archived-ideas/`.

- Designer:
    - I want to be able to "Group" blocks in a frame. If Blocks are in a frame, they don't show their own background/panel and remove all padding from their own component. Discuss how I can implement this. Frames have a property panel, too. They have two modes (select from drop-down), one that shows the typical background color and one that has a translucent glass effect background: backdrop-filter: blur(2px);
        - I think adding a frame can be like adding any other block, but then you can drag other blocks in/out of it. Those blocks then have a note at the top of their properties "Inside Frame X", with a button to select the frame from the block.
        - The Frame's properties panel has a list of the contained blocks.
    - Disable "World Problems" button if there are no problems. The modal also doesn't have a close button in the footer, since it already has an X.
    - Talents in the Data list with a page should have an icon at the far right of their list item of a page.
    - Problems in this world modal: For each item, add a button on the far right to go to the issue. it should jsut be an icon (no text) and it would take you to the path, talent, etc.

- For all modals, move the X into the header, and make the header full-width. Give hte header a small border on the bottom to separate it from the rest of the modal. ensure the X is in the far right, nicely centered. Title should be black, not green, and should have the same padding on all sides. Check all existing modals, if they have one button "Close" in the footer, remove it because it already has an X.

- Talents do not have a "Path". They exist independently and interchangeably. However, a Path may have a list of Talents, and have a core talent assigned to it.
    - Core Talents are separate from regular Talents, however. Core Talents do not define what Path theyre assigned to, Paths define what Core Talent they are based off of. That way we can have multiple Paths with core talents, but not multiple core talents wiht the same path. Make Core Talents their own category in Data Items.
    - Remove the "All" Data Item category in the left-bar.

- Designer:
    - Dragging the Steps to rearrange them: The graphic that appears to follow the cursor when you drag it has no background, and has a line through it. I believe the background isn't fitting itself to the size. I want it to look exactly like the little tile you just "picked up". Same actually goes for the blocks, seems like the background is shrinking its height to a fraction of what it is suppoesd to be when it's picked up. Maybe its being taken out of the flow somewhow? I'm sure this is a common issue. Maybe Lock the dimensions of the dragged overlay/clone to match the original tile's bounding box?
    - Remove "ADD DATA" label at the bottom of the left panel. Keep the buttons.
    - Data > Tables (DISCUSS FIRST):
        - They should be directly editable in the Designer.
        - Remove the JSON view.
        - Simple drag to rearrange (like the Steps, same three dots icon). Improve here and in Steps: Three dots becomes six dots (2x3) and only appears on hover.
        - These arne't really tables, they're simple 1d lists, so rename it from Tables to Lists.
        - Discuss: Should the list be editable on the canvas or in the properties? Should the Data section show a canvas section at all?
        - Remove all references to crucibles. Crucibles are just ways to display lists of 36 items. Let users define their own tags on data.
        - Data Item tags: Make tags a global feature of data items, and a tag picker should be a reusable component across the path properties panel, the talents properties panel, and the list properties panel.
            - Data Item sorting: Sort data items by name, always.
        - Let me change the name of a data item in the properties panel
    - World Settings > Default Theme:
        - Let users choose one of these themes: Grimwild Light, Grimwild Dark, High Fantasy, Woodland
        - Each theme has different COLORS and TYPOGRAPHY.
        - Themes are represented by small THEME CARDS (new component!) that contain the fonts on a "--background" color card, followed by the overlapping circles of the different theme colors.
    - For blocks on the canvas, in order to drag them you should click and drag on a handle. Add the 2x3 dots that only appears on hover, have it be the handle, on the top right (discuss alternative placements, if you have other ideas).
    - In Steps, or Data/\* some item in the list should be selected automatically (Always have something selected). If there's nothing selected, hide the properties (right) panel, and show a CTA to add an item in the left panel where the list (empty due to no items) would be.
    - Remove ADD DATA label at the bottom, and replace the +Path +Talent +Tabel buttons with one button, primary style, "New Data", which pops up a modal to select what kind of data (path/talent/list) and what to call it (the name).
- Theme should also be an app-wide setting modal, and a boolean (checkbox) setting indicating to always use this theme regardless of what theme a world has picked
    - App-wide settings: Need a settings button on the home page for app-wide settings, launches the app-wide settings modal. This modal also lets you view your relevant localstorage data (characters and worlds) and estimated sizes of each.

- Use the new checkbox ui component for the "Show unavailable talents", and add a ({count}) for that particular toggle.
- Popover: Seems to have black text on the --ink background color, which is not legible.

- Reference Card:
    - Remove title field entirely.
    - Designer: Adjust the way the badge works:
        - User always types in the badge text, no drop-down.
        - User can pick a badge color from primary/secondary/surface.

- Designer: Add-a-Block selector: Create small "Skeleton" blocks here to preview what they look like.
- Designer: New Steps should have uuids as their step ids, so should all the data items (Paths/talents/lists)
- Manage Worlds modal:
    - Title -> "Manage Worlds"
    - Remove Close button in footer
    - Default world should just be called Grimwild, not Grimwild (Default)
    - Make the modal wider, Put a button on the right side "Use", which becomes disabled and changes text to "Current" if it's the current world
    - Remove "In use" label
    - Remove the Delete button and add it to the World Settings modal that's accessible when you edit the world.
    - name should not be bolded, but dark primary when selected as current
    - Add a <p> at the top explaining what this modal is and what Worlds are.

- Home Page layout changes:
    - Reference image references\graphics\home-page-layout.png

    - World panel:
        - Remove globe icon
        - Remove book icon from Manage Worlds button
        - Put the current world text display on the left of the panel
        - Put the Manage Worlds button on the right

    - Home Page > Character Cards List:
        - I want the character cards to be on a horizontal scrollable carousel, slightly overlapping, and with a central card easily visible.
        - Don't have hte chevrons in the middle, instead put them below the carousel. Make it scrollable with a scrollwheel, or click and drag (so mobile can scroll).
        - The cards to the left and right of the currently selected card should rotate a tiny bit in that direction, not as extreme as in the reference image
