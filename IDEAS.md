# Ideas

- Server hosting (local DB groomed as #33; hosting deferred by the user): Discuss: I want to spin up a database with a table, do it in a straightforward way, so setup happens automatically when I'm running it locally. What's the easiest way to implement this so that I can also later deploy it somewhere for free/cheap? Alternatives to Railway?

- Community Edition: groomed as #36–#45. Not yet covered: CE changes outside Paths & Talents (rulebook chapters before p.53, heritage/background talents pp.89–90, the shared sheet pages).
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
