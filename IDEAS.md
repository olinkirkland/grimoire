# Ideas

- Designer > Data > Lists:
    - Right now they have an id, name, text, and a payload. I think name and text is fine, but rename "text" to "description".
    - The way it's displayed in the designer is a bit difficult to use. I want to get rid of the expand/collapse feature in this list, and display lists in a table, with id, name, text, and payload (payload displayed as a minified JSON). Nothing takes up more than 2 lines; if it does it gets truncated with '...'
    - Rearrange the table with the sortable the way you have it now in the list, but have the grabbable thumb appear floating over the left side, the same as how it's done iwth blocks in the Steps section
    - Payload should NOT have a target, that target should be determined by the block in which teh list is being used. Payload should be plain editable code block (JSON) with a JSON validator included. I know this is technically a big change, so discuss it with me first, and if it's a good change or complicates things. This is largely due to me wanting to separate concerns and make these lists more versatile.