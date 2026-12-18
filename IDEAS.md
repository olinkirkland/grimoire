# Ideas

Only ideas for the current vertical slice (Fighter + Wizard on `grimoire-worlds`). Older and longer-term ideas are in `archived-ideas/`.

- Designer:
    - For unsaved changes, simply add a \* to the Save button.
    - Remove icons from the following buttons: World Settings, Export JSON,
    - Move the Block's delete button to the bottom of the panel, make it red.
    - I want to be able to "Group" blocks in a frame. If Blocks are in a frame, they don't show their own background/panel and remove all padding from their own component. Discuss how I can implement this. Frames have a property panel, too. They have two modes (select from drop-down), one that shows the typical background color and one that has a translucent glass effect background: backdrop-filter: blur(2px);
        - I think adding a frame can be like adding any other block, but then you can drag other blocks in/out of it. Those blocks then have a note at the top of their properties "Inside Frame X", with a button to select the frame from the block.
        - The Frame's properties panel has a list of the contained blocks.

- Remove the animation for the step bar contents changing. Unfortunately there's just too much movement right now. Just let it be un-animated.
