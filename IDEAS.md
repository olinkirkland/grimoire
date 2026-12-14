# Ideas

- Increment the version to 2.0.0

- Consent banner should be two buttons, not a button bar.

- Rework on the exported sheet:
    - Small caps are much too small.
    - Don't use the Swash font, give me a few fonts to choose from.
    - Sheet should show only the talents the user has chosen, not the other ones from the same path.
    - increase the line height for legibility.
    - Consider the references/ui-components folder and the styled astro components in it for the diamond shaped icons (xp-box) and the bubbles. I don't want the sheet to have "hand-drawn" elements, the "hand-drawn" style should be reserved for the Play Mode, which will come later.
        - I want three new Vue components for ui-elements in the sheet: round, square, and diamond bubbles. Perhaps just one bubble component actually, with three modes. Bubble should also be able to be filled or "Marked".
    - Discuss: Why did you add "Open Sheet" button/screen?
        - The back button in it goes back to the first step instead of going back to Review
    - Share as URL vs Create Short Link: Should be one button. Automatically returns the Short Link, but if that fails returns the full URL.
    
- Server: Discuss: I want to spin up a database with a table, do it in a straightforward way, so setup happens automatically when I'm running it locally. What's the easiest way to implement this so that I can also later deploy it somewhere for free/cheap? Alternatives to Railway?

- Implement the Community Edition content from the references/ folder
    - Analysis first: Rulebook (references\Grimwild Community Edition (Pages).pdf), Sheets (references\Character Sheets.pdf)
        - Create a folder references/paths
        - Extract the different Paths from the Sheets pdf, storing an individual pdf in references/paths/{path-name}/{path-name}\_sheet.pdf
            - The path name should be all lower-case and hyphen separated if it's multiple words
        - For each path, extract the additional information from the Rulebook by storing a PDF of the relevant pages for the Path alongside the pdf from the last step in references/paths/{path-name}\_rules.pdf
            - Paths & Talents section in the Rulebook starts on page 53. Artificer Path is 55-56, Bard is 57-58, and so on.
    - Implementation step will come later, add it to IDEAS.md as something to do when I prompt you. When Tasks are empty ask me about discussing the implementation.
        - Start with analysis (what's different overall? Any structural changes that affect everything?)
        - Create a list of text that needs changing, and page numbers that need updating. (Not Path or Talent stuff, only ui).
        - Once that analysis is complete, we'll go path by path, and determine what needs to be changed. One path at a time.

- I want to add a new feature: A Worlds mode, in which a user (GM) can create a "World" by custommizing and restricting what the players can enter for heritage, background, even what talents are available. The world designer would be another page accessible from the Home page (Instead of clicking New Adventurer).
    - Worlds can be added/removed from the home screen, a new panel horizontally next to the Adventurer selector (beneath on Mobile)
    - It's possible to add a World from a local JSON file
    - It's possible to remove a World
    - Implement the current World as the "Default" one that also can't be deleted
    - Adventurers now also store an object for the "World" they were created in
    - How much of the content gets packed into a "World" preset? All of it, ideally, except for UI. Even UI, though, might get changed by a World? These worlds are essentially content cartridges that change almost everything about the app. Each step needs to be updated to allow for variations, and the World Designer will allow variations to be selected.

- Rename "New Adventurer" to "New Character". In App Settings, "Adventurers are stored locally..." -> "Data is stored locally..."
- New Adventurer should be new, XL button. A big CTA. Remove the "+" icon.
- Settings button should be floating bottom right, and add the word "Settings". On mobile, it goes back into the flow and sits at the bottom beneath Adventurers and Worlds.
- Move Attribution info into a modal, can be opened by clicking a button under the new Settings button "Attribution". Add new info to the attribution info from here: https://groov-games.itch.io/grimwild-community-edition
- **Retire the global `.flex` and `.center` helpers (and `.page`) (from the #23/#24 review):** `styles.scss` defines `.flex` (flex-start alignment, 1rem gap) and `.center`, loaded after Tailwind, so they override `items-*`, `justify-*` and `gap-*` on the same element. #23 worked around it with 84 important-suffix utilities (`items-center!`, `gap-0!`, …); #24 kept `display: flex` in scoped SCSS instead. Replace the ~40 `flex`/`center` usages (and `Card`'s root) with utilities, delete the helpers, and drop the `!` suffixes. #25 found the same with the global `.page` class: page-level gap, align and justify stay in SCSS on the home, sheet, adventurer and lost pages. Now unblocked (#25 merged).
