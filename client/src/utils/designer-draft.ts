import type { WorldDocument } from './world-library';

/**
 * Pure helpers the World Designer uses on its draft: a world document as stored, which may be unfinished.
 * Each helper returns a new document and leaves the one it was given alone, so the draft is replaced, never
 * changed in place. Parts the designer doesn't understand (a `steps` that isn't a list, a step that isn't an
 * object) are kept as they are wherever the change doesn't touch them.
 */

/** The label of a step the designer adds. World content, not app text (like `UNTITLED_WORLD`). */
export const NEW_STEP_LABEL = 'New step';

/** The world fields World Settings edits. */
export type WorldSettingKey = 'name' | 'description';

/** A deep copy of a document, so the draft shares nothing with the library. */
export function copyDocument(document: WorldDocument): WorldDocument {
    return JSON.parse(JSON.stringify(document)) as WorldDocument;
}

/** A document as comparable text: two drafts with the same text are the same. */
export function documentText(document: WorldDocument): string {
    return JSON.stringify(document);
}

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The draft's steps as stored: whatever `steps` holds when it is a list, else none. */
export function rawSteps(document: WorldDocument): unknown[] {
    return Array.isArray(document.steps) ? (document.steps as unknown[]) : [];
}

/** A raw step's id, or null when it has none that is a string. */
export function rawStepId(step: unknown): string | null {
    const id = record(step)?.id;
    return typeof id === 'string' ? id : null;
}

/** What the rail shows for a raw step: its label, else its id, else an empty string (the caller shows a fallback). */
export function rawStepLabel(step: unknown): string {
    const item = record(step);
    if (typeof item?.label === 'string' && item.label.trim()) return item.label;
    return typeof item?.id === 'string' ? item.id : '';
}

/** A raw step's blocks as stored: whatever `blocks` holds when it is a list, else none. */
export function rawStepBlocks(step: unknown): unknown[] {
    const blocks = record(step)?.blocks;
    return Array.isArray(blocks) ? (blocks as unknown[]) : [];
}

function withSteps(document: WorldDocument, steps: unknown[]): WorldDocument {
    return { ...document, steps };
}

/** An id `step-N` that no step of the document has. */
export function freshStepId(document: WorldDocument): string {
    const taken = new Set(rawSteps(document).map(rawStepId));
    let n = rawSteps(document).length + 1;
    while (taken.has(`step-${n}`)) n++;
    return `step-${n}`;
}

/** Adds a step named "New step" with no blocks at the end. Returns the new document and the step's index. */
export function addStep(document: WorldDocument): { document: WorldDocument; index: number } {
    const steps = rawSteps(document);
    const step = { id: freshStepId(document), label: NEW_STEP_LABEL, blocks: [] };
    return { document: withSteps(document, [...steps, step]), index: steps.length };
}

/** Renames the step at `index` (its label only; its id stays, so answers bound to it keep working). */
export function renameStep(document: WorldDocument, index: number, label: string): WorldDocument {
    const steps = rawSteps(document);
    const step = record(steps[index]);
    if (!step) return document;
    return withSteps(
        document,
        steps.map((item, i) => (i === index ? { ...step, label } : item))
    );
}

/** Moves the step at `index` by `delta` places. Returns the document unchanged when it can't move. */
export function moveStep(document: WorldDocument, index: number, delta: number): WorldDocument {
    const steps = [...rawSteps(document)];
    const target = index + delta;
    if (index < 0 || index >= steps.length || target < 0 || target >= steps.length) return document;
    const [step] = steps.splice(index, 1);
    steps.splice(target, 0, step);
    return withSteps(document, steps);
}

/** Removes the step at `index`. */
export function removeStep(document: WorldDocument, index: number): WorldDocument {
    const steps = rawSteps(document);
    if (index < 0 || index >= steps.length) return document;
    return withSteps(
        document,
        steps.filter((_step, i) => i !== index)
    );
}

/** A world setting as text: '' when it is missing or not a string. */
export function worldSetting(document: WorldDocument, key: WorldSettingKey): string {
    const value = document[key];
    return typeof value === 'string' ? value : '';
}

/**
 * Sets a world setting. An empty description is removed (it is optional); an empty name is kept, so the
 * problem shows instead of the name silently coming back.
 */
export function setWorldSetting(document: WorldDocument, key: WorldSettingKey, value: string): WorldDocument {
    if (key === 'description' && !value) {
        const { description: _gone, ...rest } = document;
        return rest as WorldDocument;
    }
    return { ...document, [key]: value };
}

/** What holds a list of blocks: a step, or a talent's page. `index` is its place in the draft's `steps` or `talents`. */
export interface BlockOwner {
    kind: 'step' | 'talent';
    index: number;
}

/** The stored list an owner lives in: `steps` or `talents`. */
function ownerList(document: WorldDocument, owner: BlockOwner): unknown[] {
    const list = owner.kind === 'step' ? document.steps : document.talents;
    return Array.isArray(list) ? (list as unknown[]) : [];
}

/** The stored blocks of an owner: whatever its `blocks` holds when it is a list, else none. */
export function ownerBlocks(document: WorldDocument, owner: BlockOwner): unknown[] {
    return rawStepBlocks(ownerList(document, owner)[owner.index]);
}

/** Applies `change` to the stored blocks of an owner; the document stays as it is when it returns null. */
function withOwnerBlocks(
    document: WorldDocument,
    owner: BlockOwner,
    change: (blocks: unknown[]) => unknown[] | null
): WorldDocument {
    const list = ownerList(document, owner);
    const item = record(list[owner.index]);
    if (!item) return document;
    const blocks = change([...rawStepBlocks(item)]);
    if (!blocks) return document;
    const key = owner.kind === 'step' ? 'steps' : 'talents';
    return { ...document, [key]: list.map((entry, i) => (i === owner.index ? { ...item, blocks } : entry)) };
}

/** Replaces the stored block at `blockIndex` of an owner (what a designer form emitted). */
export function replaceBlock(
    document: WorldDocument,
    owner: BlockOwner,
    blockIndex: number,
    block: unknown
): WorldDocument {
    return withOwnerBlocks(document, owner, (blocks) =>
        blockIndex < 0 || blockIndex >= blocks.length
            ? null
            : blocks.map((item, i) => (i === blockIndex ? block : item))
    );
}

/**
 * Inserts `block` into an owner: after the block at `after`, or at the end when `after` is null or out of range.
 * Returns the new document and the block's index, or index -1 (and the same document) when the owner isn't an
 * object.
 */
export function insertBlock(
    document: WorldDocument,
    owner: BlockOwner,
    block: unknown,
    after: number | null = null
): { document: WorldDocument; index: number } {
    let index = -1;
    const next = withOwnerBlocks(document, owner, (blocks) => {
        index = after !== null && after >= 0 && after < blocks.length ? after + 1 : blocks.length;
        blocks.splice(index, 0, block);
        return blocks;
    });
    return { document: next, index: next === document ? -1 : index };
}

/** Moves a block of an owner by `delta` places. Returns the document unchanged when it can't move. */
export function moveBlock(
    document: WorldDocument,
    owner: BlockOwner,
    blockIndex: number,
    delta: number
): WorldDocument {
    return withOwnerBlocks(document, owner, (blocks) => {
        const target = blockIndex + delta;
        if (blockIndex < 0 || blockIndex >= blocks.length || target < 0 || target >= blocks.length) return null;
        const [block] = blocks.splice(blockIndex, 1);
        blocks.splice(target, 0, block);
        return blocks;
    });
}

/** Removes a block of an owner. */
export function removeBlock(document: WorldDocument, owner: BlockOwner, blockIndex: number): WorldDocument {
    return withOwnerBlocks(document, owner, (blocks) =>
        blockIndex < 0 || blockIndex >= blocks.length ? null : blocks.filter((_block, i) => i !== blockIndex)
    );
}
