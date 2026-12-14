# Ideas

- Server hosting (local DB groomed as #33; hosting deferred by the user): Discuss: I want to spin up a database with a table, do it in a straightforward way, so setup happens automatically when I'm running it locally. What's the easiest way to implement this so that I can also later deploy it somewhere for free/cheap? Alternatives to Railway?

- Implement the Community Edition content from the references/ folder
    - Analysis first (PDF split groomed as #34): Rulebook (references\Grimwild Community Edition (Pages).pdf), Sheets (references\Character Sheets.pdf)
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
