# Ideas

Only ideas for the current vertical slice (Fighter + Wizard on `grimoire-worlds`). Older and longer-term ideas are in `archived-ideas/`.

- Toggle card style update: the user will share a reference image; ask multiple-choice questions to clarify before designing it. Give me a standalone HTML file with variations, strictly using the design rules, colors, fonts, etc. we've laid out. 4 variations, numbered.
- Path card style update: path cards are big, fancy toggle cards, restyled with the toggle cards plus extras of their own. Give me a standalone HTML file with variations, strictly using the design rules, colors, fonts, etc. we've laid out. 4 variations, numbered.
- Popover / tooltip redesign: the current popover (e.g. the talent lock's `LockPopover`) needs work. Build one global popover that opens as a popover on desktop views and as a modal on mobile views, used everywhere the app shows a tooltip or popover. Consider references/graphics/popover.png, I want sectioned popovers that use the design system's padding and colors, but essentially are wrappers for HTML I can put in so styling works inside the popover. Add a notch on the top/bottom depending on where it's appearing. On mobile this should appear as a full-width, full-height modal (like all modals do on mobile). Give me a standalone HTML file with variations, strictly using the design rules, colors, fonts, etc. we've laid out. 4 variations, numbered.
- Discuss: Why are designer fields in their own directory, instead of in the universal components/ui? I'd prefer all ui components that aren't unique to the designer to be in the components/ui folder. Checkboxes and drop-downs belong to this generic grouping in my opinion, but I want to hear your reasoning.
- Designer:
    - Widen the side panels a little. The side panels should have the same width.
    - Add Step should be a CTA.
    - Move World Settings to the header. Remove the word "WORLD" from the header in the top left above the world name. Instead, just put the name. World Settings should open a modal. Ink color test, not green.
    - Remove the little edit buttons on blocks
    - Clicking outside of a selectable block deselects it.
    - Discuss feature: Rearranging a block should be possible by clicking and dragging.
        - Dragging should smoothly transition the blocks to indicate where it's gonna land with a simple dashed line with some padding.
        - Remove the up/down arrows in the properties panel. Only dragging rearranges.
        - While dragging, the dragged block leaves a translucent "shadow" where it was, whereas where it's gonna land is a simple dashed line with some padding. This is to make it clear to the user where it was, and where it's going.
    - Paths & Talents: Right now there isn't a way to edit non-visual data like tables. Discuss the following concept with me before implementing it:
        - Repalce the Paths & Talents button with a button bar that toggles the left panel's content between two modes:
            - 1: Steps (It's the current mode)
                - Steps lose their focused buttons.
                    - No rearranging a step from the left with thte arrows. Instead, implement a drag-and-drop functionality with a handle that can be dragged to do it represented by a vertical arrangement of three small dots (find a fontawesome icon, if you can't find one use your best estimate of a good handle icon from fontawesome)
                    - No deleting a step from here either, that functionality is exclusively through the step properties panel
                    - No renaming a step from here either, that functionality is exclusively through the step properties panel
                - NEW: Step Properties panel appears on the right when no blocks are selected in a step. Pressing escape while a block is selected deselects it, clicking anywhere but the block also deselects.
                - Add Step moves to the bottom of the panel. Use a flex box with flex-1 for the list so it doesn't overlap with the button.
            - 2: Data: The Steps are hidden and instead show a list of data pieces: Paths, Talents, Crucibles, and other data.
                - It's possible to filter at the top, and search. Scrolling the list should not scroll the filters/search.
                - Icons indicate the data type.
                - Add Data button at the bottom of the panel. Use a flex box with flex-1 for the list so it doesn't overlap with the button.
