# Ideas

- Small hint text is too small to read. Bump it up a little bit from an effective font size of 10px to 12px.
- Let's implement a new addition to the Input Text block: Markov
    - Reference the old Markov feature in the legacy client to implement this.
    - In the designer, the suggestion field section becomes a drop-down instead of a checkbox. Suggestion Type: (None), List Suggestion, Markov Suggestion. This way, the List Suggestion and Markov Suggestion can't be active at the same time.
    - Markov has a badge option and text field for instructions. ("Name Generator" / "Generate a name from name tables using markov chains or roll for a random name from the selected tables. _This does not use generative AI._")
    - Markov has a list of lists you can add/remove using checkboxes, and a generate button to generate new words using a Markov generator. Also a Roll button that randomly chooses a word from the list. Don't implement the custom name tables button/feature from legacy (since we have the whole world designer feature now).
- Designer > Plus and Minus block: Need a better name for this. I also want it visually to properly match the legacy one. Screenshot of two side-by-side in the legacy app: references\screenshots\choose-2-and-1.png
    - Since they're side-by-side in the legacy app, should there be a way to adjust layouts like that? I was thinking an "H-Group" feature? Similar to frames, but a layout of some sort?
        - Solution Idea (discuss first): Frames can be nested, have a new style "none" which is the default, and get a layout option (button bar: Vertical/Horizontal where vertical is default)
