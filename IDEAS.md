# Ideas

- Image Picker update:
    - I want to be clear: Image selection may be used for other purposes, so keep the Image Picker block generic. It should have a `bind`, but it is an IMAGE PICKER block, not a PORTRAIT block. So ensure the wording is suitably generic wherever it's used.
    - User-facing block:
        - File name not shown
        - In the modal, add a footer with "Cancel" and "Use". Clicking an image shouldn't apply it to the model without confirmation.
        - In the Modal, start with all categories collapsed. Category headers should be full-width, too.
    - Designer-facing:
        - Portraits offered modal:
            - Rename to "Available Images"
            - Images in a 2 wide tile layout, similar to Windows Explorer "Tiles" view, with wide tiles and a small image on the left side of the tile.
            - Checkbox on the far left of each tile, followed by the thumbnail, followed by the file name (remove the semantic name that's generated with capitalization etc., remove the code responsible for generating that name, too)
- Storage: Discuss changing the storage logic to IndexedDB. Add a debug button to reset the IndexedDB, that only appears if the address bar is localhost. A "DEBUG MODE" state should be the go-between state, probably a pinia store? (In case I add more debug features later that rely on the debug logic)
