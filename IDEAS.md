# Ideas

- Crucible Block: Remove it, it will be replaced.
- Replace it with a new feature: The Suggestion add-on option to the Text Input or the Text List.
    - Checkbox "Suggestion": If enabled, it adds a frame to the component, a 10% opacity frame with no border. this frame contains, after the compoennt:
        -   1. Always a badge in gray "Suggestion".
        -   2. Some text describing the suggestion, designer defines it.
        -   3. A button to randomize, and a button to open a modal to view the list(s) being used to generate the randomization.
    - The Modal: Player can see the list(s) and string template(s) being used. Buttons let them randomly choose from each list or lock once they like a word they found.
        - Player can choose from a list of string templates. (e.g., {weapon_type} of {weapon_damage_type}, {weapon_damage_type} {weapon_type})
        - If there's just one list, pick randomly from it and don't show the modal button
    - Designer assigns the lists and string templates (string templates are optional, if none are assigned, just show words next to each other)
- Designer > Frame: When a block is inside a frame, it loses its 'personal' frame, to neatly nest in the frame. However, the 'personal' frame is still rendered in Edit mode (test mode looks correct). I want this 'personal' frame (that prevents the block's components from floating on the empty background) to be hidden in Edit mode when that block is nested in a Frame, to better represent what the block will look like later.
