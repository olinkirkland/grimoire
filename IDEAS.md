# Ideas

- New Data -> Turn it into individualized data type buttons. So when Paths is the currently selected tab, New Data -> "New Path", Talents? New Data -> New Talent, Lists? New Data -> New List
    - Get rid of the NEw Data modal, just add an untitled Path, Talent, or List with a uuid as its id and a name "Untitled Path", "Untitled Talent", or "Untitled List". If that name already exists, append a number or increment an existing appended number in parentheses, creating items called Untitled Path (2), Untitled Talent (5), etc. This naming should also apply if someone creates like, "Countermagic" if it already exists as a Talent, it would rename to Countermagic (2).
- Combobox:
    - Find out if there are other instances of that outdated approach where you're using with the buttons under a input field to add chips. Ensure those are all being handled by a new combo box component
    - Update the chip styling to be slightly larger, with full-round left and right sides. Keep the chip simple, but chips should be able to be rearranged by click-dragging them left/right
    - Known Instances:
        - For instances of the TAGS selection field, make it a combobox (type custom or select from drop-down).
        - for instances of the LISTS selection field, make it a combobox (type custom or select from drop-down).
- The Data panel (that covers the area where the canvas is) is just too wide, the fields don't look good in it. Discuss with me what alternative solutions are, and provide screenshots of examples you find online? I think we need to make it narrower (not full width!) I'm considering moving the Name and id readout over into the properties panel, and set it back to how it is laid out in Steps. Then the other stuff (Text, Growth, Tags, etc.) would all be in a form on the canvas, but the canvas would not be a different color this time, it would have the same color as properties, so it doesn't look as disconnected.
- Discuss: Use the popover component for tooltips? I don't want the default native hover effect (that's typical for alt text on images) appearing on any of my buttons or text. It's fine for images but not acceptable elsewhere, rather use a tooltip (popover component).
- Choose a World modal:
    - Never use the "Not allowed" mouse cursor. For disabled elements, don't show a hover state.
- Designer: Under the name of a Talent, the label "Players who pick this talent get its page right after the talent step." I don't want this label here since it's not actually appearing in teh app. It looks like a subtitle that will appear to the user, which is misleading. Put that text above the Talent Properties button in the side-bar.

- When suggesting for an input list:
    - Each entry has its own suggestion.
    - Suggestions may be either different (unique suggestion for each entry) or the same (same suggestion for each entry).
    - If the user is able to add new entries to the input list, the suggestions template/list must be the same.
