# Ideas

Only ideas for the current vertical slice (Fighter + Wizard on `grimoire-worlds`). Older and longer-term ideas are in `archived-ideas/`.

- Designer:
    - I want to be able to "Group" blocks in a frame. If Blocks are in a frame, they don't show their own background/panel and remove all padding from their own component. Discuss how I can implement this. Frames have a property panel, too. They have two modes (select from drop-down), one that shows the typical background color and one that has a translucent glass effect background: backdrop-filter: blur(2px);
        - I think adding a frame can be like adding any other block, but then you can drag other blocks in/out of it. Those blocks then have a note at the top of their properties "Inside Frame X", with a button to select the frame from the block.
        - The Frame's properties panel has a list of the contained blocks.
    - Disable "World Problems" button if there are no problems. The modal also doesn't have a close button in the footer, since it already has an X.
    - Talents in the Data list with a page should have an icon at the far right of their list item of a page.
    - Problems in this world modal: For each item, add a button on the far right to go to the issue. it should jsut be an icon (no text) and it would take you to the path, talent, etc.

- For all modals, move the X into the header, and make the header full-width. Give hte header a small border on the bottom to separate it from the rest of the modal. ensure the X is in the far right, nicely centered. Title should be black, not green, and should have the same padding on all sides.

- Talents do not have a "Path". They exist independently and interchangeably. However, a Path may have a list of Talents, and have a core talent assigned to it.
    - Core Talents are separate from regular Talents, however. Core Talents do not define what Path theyre assigned to, Paths define what Core Talent they are based off of. That way we can have multiple Paths with core talents, but not multiple core talents wiht the same path.
