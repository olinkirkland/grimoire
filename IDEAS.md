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

- Suggestion Modal:
    - For instances of launching a suggestion launch button, use the wand-magic-sparkles icon instead of the current arrow to the top right
