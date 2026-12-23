import type { ValidationError } from '@/schema';
import { sheetBoxSchema, type SheetBox, type SheetOrientation } from '@/schema/sheet';
import { moveItem, removeAt } from '@/utils/array';
import type { BlockIssue } from '@/utils/block-fields';
import { formatJsonPath } from '@/utils/json-path';
import { parseMarkup, plainText } from '@/utils/markup';
import { record } from '@/utils/record';
import type { WorldDocument } from '@/utils/world/world-library';

/**
 * Pure helpers the Designer uses on the draft's printed sheet, as stored: the draft may hold any shape there (no
 * `pages`, a `pages` that isn't a list, a box that isn't an object), so nothing here assumes one. Each change returns
 * a new document and leaves the one it was given alone. Indexes are always places in the stored lists, never in the
 * lenient reading of them (which leaves broken boxes out).
 */

/** The draft's sheet pages as stored: whatever `sheet.pages` holds when it is a list, else none. */
export function rawSheetPages(document: WorldDocument): unknown[] {
    const pages = record(document.sheet)?.pages;
    return Array.isArray(pages) ? (pages as unknown[]) : [];
}

/** The boxes of the stored page at `page`, as stored: none when the page or its `boxes` isn't there. */
export function rawPageBoxes(document: WorldDocument, page: number): unknown[] {
    const boxes = record(rawSheetPages(document)[page])?.boxes;
    return Array.isArray(boxes) ? (boxes as unknown[]) : [];
}

/** A stored page's orientation; portrait unless it says landscape, as the sheet is read. */
export function rawOrientation(page: unknown): SheetOrientation {
    return record(page)?.orientation === 'landscape' ? 'landscape' : 'portrait';
}

function withPages(document: WorldDocument, pages: unknown[]): WorldDocument {
    if (!pages.length) {
        const { sheet: _sheet, ...rest } = document;
        return rest as WorldDocument;
    }
    return { ...document, sheet: { ...(record(document.sheet) ?? {}), pages } };
}

/** Adds an empty portrait page after the last one, making the sheet when there is none. Returns its index. */
export function addSheetPage(document: WorldDocument): { document: WorldDocument; index: number } {
    const pages = rawSheetPages(document);
    return {
        document: withPages(document, [...pages, { orientation: 'portrait', boxes: [] }]),
        index: pages.length
    };
}

/** Removes the page at `index`. Removing the last page removes the `sheet` itself. */
export function removeSheetPage(document: WorldDocument, index: number): WorldDocument {
    const pages = rawSheetPages(document);
    if (index < 0 || index >= pages.length) return document;
    return withPages(document, removeAt(pages, index));
}

/** Moves the page at `from` to `to`. The same document when either is out of range or they are the same. */
export function moveSheetPage(document: WorldDocument, from: number, to: number): WorldDocument {
    const pages = rawSheetPages(document);
    if (from === to || from < 0 || to < 0 || from >= pages.length || to >= pages.length) return document;
    return withPages(document, moveItem(pages, from, to));
}

/** Sets the page's orientation; box fractions stay as they are. A page that isn't an object becomes an empty one. */
export function setSheetOrientation(
    document: WorldDocument,
    index: number,
    orientation: SheetOrientation
): WorldDocument {
    const pages = rawSheetPages(document);
    if (index < 0 || index >= pages.length) return document;
    const page = record(pages[index]) ?? { boxes: [] };
    if (page.orientation === orientation) return document;
    return withPages(
        document,
        pages.map((item, i) => (i === index ? { ...page, orientation } : item))
    );
}

/** One stored box, as the box list and the drawer show it. */
export interface SheetBoxEntry {
    /** Its place in the stored page's `boxes`. */
    index: number;
    raw: unknown;
    /** The title as plain text, else null. */
    title: string | null;
    /** The content's kind when it has one that is text. */
    kind: string | null;
    /** What is wrong with it, with the key path inside the box. */
    issues: BlockIssue[];
    /** Whether the sheet draws it (the lenient reading leaves a box with problems out). */
    drawn: boolean;
}

const BOX_PATH = /^sheet\.pages\[(\d+)\]\.boxes\[(\d+)\](.*)$/;

/** The problems of a stored box: its own schema's, then the world's (links to binds), without duplicates. */
function boxIssues(raw: unknown, found: readonly BlockIssue[]): BlockIssue[] {
    const result = sheetBoxSchema.safeParse(raw);
    const own = result.success
        ? []
        : result.error.issues.map((issue) => ({ path: formatJsonPath(issue.path), message: issue.message }));
    const issues = record(raw) ? [...own, ...found] : [{ path: '', message: 'Not a box' }];
    return issues.filter(
        (issue, i) => issues.findIndex(({ path, message }) => path === issue.path && message === issue.message) === i
    );
}

/** The stored boxes of a page, in drawing order, with what the box list needs. `errors` are the world's problems. */
export function sheetBoxEntries(
    document: WorldDocument,
    page: number,
    errors: readonly ValidationError[]
): SheetBoxEntry[] {
    const found = new Map<number, BlockIssue[]>();
    for (const { path, message } of errors) {
        const match = BOX_PATH.exec(path);
        if (!match || Number(match[1]) !== page) continue;
        const list = found.get(Number(match[2])) ?? [];
        list.push({ path: match[3].replace(/^\./, ''), message });
        found.set(Number(match[2]), list);
    }
    return rawPageBoxes(document, page).map((raw, index) => {
        const box = record(raw);
        const content = record(box?.content);
        const issues = boxIssues(raw, found.get(index) ?? []);
        const title = typeof box?.title === 'string' ? plainText(parseMarkup(box.title)).trim() : '';
        return {
            index,
            raw,
            title: title || null,
            kind: typeof content?.kind === 'string' ? content.kind : null,
            issues,
            drawn: !issues.length
        };
    });
}

/** The page to draw: its orientation and the boxes without problems, each with its place in the stored `boxes`. */
export function drawnPage(
    document: WorldDocument,
    page: number,
    errors: readonly ValidationError[]
): { orientation: SheetOrientation; boxes: SheetBox[]; indexes: number[] } {
    const drawn = sheetBoxEntries(document, page, errors).filter((entry) => entry.drawn);
    return {
        orientation: rawOrientation(rawSheetPages(document)[page]),
        boxes: drawn.map((entry) => sheetBoxSchema.parse(entry.raw)),
        indexes: drawn.map((entry) => entry.index)
    };
}
