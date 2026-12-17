# Arvo (hint-free)

Arvo Regular, Bold and both italics (latin subset, woff2) with the TrueType hinting instructions removed, so Regular and
Bold render at matching sizes. Source files: `@fontsource/arvo` 5.3.1 (`files/arvo-latin-{400,700}-{normal,italic}.woff2`).
Licensed under the SIL Open Font License (`OFL.txt`); Arvo declares no Reserved Font Name, so the modified files keep the name.

Command (fonttools and brotli installed in a scratch folder, not part of the repo), run once per input file:

```
python -m fontTools.subset arvo-latin-400-normal.woff2 --no-hinting --unicodes='*' --flavor=woff2 --output-file=arvo-latin-400-normal.woff2
```
