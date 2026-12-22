# Ideas

- Fix: Looks like there's some issues with the frames. Edit/Test looks good but when I actually play it with all blocks in frames on Heritage, I see two tall, empty panels (one, then vertically after it, the other). The JSON preview shows this as the step structure:

▼ steps: 6 items
  ▼ 0: 3 keys
    id: "heritage"
    label: "Heritage"
    ▼ blocks: 2 items
      ▼ 0: 4 keys
        type: "frame"
        style: "plain"
        layout: "vertical"
        ▶ blocks: 2 items
      ▼ 1: 4 keys
        type: "frame"
        style: "plain"
        layout: "vertical"
        ▼ blocks: 2 items
          ▼ 0: 3 keys
            type: "text"
            body: "**Wises**\nOnce you set your heritage, give it three **wises**, traits commonly shared by most people from your heritage."
            badge: "Guide"
          ▼ 1: 4 keys
            type: "text-list"
            count: 3
            ▶ placeholders: 3 items
            bind: "heritage.wises"
