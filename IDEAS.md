# Ideas

- Match heights of components to 32px:
    - Buttons (already this height)
    - Input fields
    - Data Tree items

- Component refactor and consolidation
    - Right now there are several places where there are whole new components that were created to perform almost identical functions as existing components. I want to avoid this, and keep the basic component roster tight.
    - Consider the files and folders in `client > components`.
        - `blocks/` is separated into `blocks/designer/` and `blocks/player/`, where the block that appears to a player has a corresponding one that appears in designer mode that can be edited.
        - `designer/` contains components only available to the designer mode.
        - `ui/` contains base components used by both the designer and the player, like `ChipList.vue` and `Button.vue`
    - Analyze which components can be consolidated. I'm interested in the `ui/` building block components.

- Drag and Drop into frame: When dragging an item into a frame, and the frame ALREADY has one item in it, the new item won't let itself be dropped and no preview is shown in the frame of the new item. I was able to reproduce this regularly but rearranged and then saved and then reloaded and the issue didn't occur again.

- Since we have Frames now, ensure that none of the blocks (besides frames) have an integrated card acting as their background, unless it makes sense for them to be. Then get rid of the logic that hides their card when placing them in a frame (since they don't have a card this logic is no longer required).

- Designer > Right Rail:
    - Put Frame at the top, and organize the rest of the blocks by category, there should be 3-5 categories total and separate them with <hr> elements and add padding around those.

- Block Renaming: Discuss each change with me first, if you think it's necessary. Make sure there are no overall naming conflicts.
    - Input Text -> Text Input

- RICH TEXT EDITING: Designer > Text Editing:
    - Currently, in a lot of places the user can edit using markdown with **bold** and _italic_ and {{variable}}. I want this to be doable in a graphic way, with buttons.
        - Undo/Redo buttons, Vertical rule, Bold btn, Italic btn, Variable btn, Toggle button "Rich Text/Markdown" for debugging when something's wrong with the markdown
        - Variable button, when toggled, enables a textfield where the user can enter a variable (Bind) in a popover
        - Remove the hint "Supports **bold** ..." etc."
        - I've implemented the visual part of this for the text area, I believe this should not require additional ui (beyond the variable/bind popover). Ensure that clicking the buttons doesn't deselect (and in fact, selects if it isn't already) the component.