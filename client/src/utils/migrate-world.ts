import { stripBookPages } from './strip-book-pages';

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function records(list: unknown): Json[] {
    return Array.isArray(list) ? list.filter(isRecord) : [];
}

/** The badge an old text block's `variant` showed: no variant (or `plain`) meant the "Guide" ribbon. */
const VARIANT_BADGES: Record<string, string> = {
    plain: 'Guide',
    advice: 'Advice',
    optional: 'Optional',
    example: 'Example',
    growth: 'Growth'
};

function isOldTextBlock(block: Json): boolean {
    return block.type === 'text' && ('title' in block || 'variant' in block);
}

function hasOldTalents(document: Json): boolean {
    return records(document.talents).some((talent) => 'path' in talent);
}

function allBlocks(document: Json): Json[] {
    return [...records(document.steps), ...records(document.talents)].flatMap((owner) => records(owner.blocks));
}

/**
 * Whether `document` is in the format before core talents moved onto paths (2026-12-18): a talent that names its
 * `path`, or a text block with a `title` or `variant`. (A path without `coreTalent` is no sign: the designer
 * makes those while a world is being built.)
 */
export function isOldFormat(document: unknown): boolean {
    if (!isRecord(document)) return false;
    return hasOldTalents(document) || allBlocks(document).some(isOldTextBlock);
}

/** An old text block in the new shape: its variant as the badge text, its title folded in as a bold first line. */
function migrateTextBlock(block: Json): Json {
    const { title, variant, ...rest } = block;
    const badge = VARIANT_BADGES[typeof variant === 'string' ? variant : 'plain'] ?? VARIANT_BADGES.plain;
    const body = typeof rest.body === 'string' ? rest.body : '';
    const heading = typeof title === 'string' && title.trim() ? `**${title.trim()}**` : '';
    return { ...rest, ...(heading ? { body: body ? `${heading}\n${body}` : heading } : {}), badge };
}

function migrateBlocks(blocks: unknown): unknown {
    if (!Array.isArray(blocks)) return blocks;
    return blocks.map((block) =>
        isRecord(block) && block.type === 'text' && (isOldTextBlock(block) || !('badge' in block))
            ? migrateTextBlock(block)
            : block
    );
}

function withBlocks(owner: unknown): unknown {
    return isRecord(owner) && 'blocks' in owner ? { ...owner, blocks: migrateBlocks(owner.blocks) } : owner;
}

/** Old paths in the new shape: the core talent that named the path, and its other talents, now listed on it. */
function migratePaths(paths: unknown, talents: Json[]): unknown {
    if (!Array.isArray(paths)) return paths;
    return paths.map((path) => {
        if (!isRecord(path) || 'coreTalent' in path) return path;
        const own = talents.filter((talent) => talent.path === path.id && typeof talent.id === 'string');
        const core = own.find((talent) => talent.core === true);
        const others = own.filter((talent) => talent.core !== true).map((talent) => talent.id);
        return {
            ...path,
            ...(core ? { coreTalent: core.id } : {}),
            ...(others.length && !('talents' in path) ? { talents: others } : {})
        };
    });
}

/**
 * A world document, or a character's world snapshot (same `steps` / `talents` / `paths` lists), in today's
 * format, so documents saved before a format change still load. Runs before validating anything stored,
 * imported or shared:
 * - book page numbers are dropped (see `stripBookPages`);
 * - talents no longer name their `path`: each path gets `coreTalent` (its talent marked core) and `talents` (its
 *   other talents);
 * - text blocks lose `title` (folded into the text as a bold first line) and `variant` (now the `badge` text;
 *   a block without one showed "Guide", so it gets that badge).
 * A document already in today's format comes back unchanged. Returns a new value; anything that isn't an
 * object comes back as it is.
 */
export function migrateWorld<T>(input: T): T {
    const clean = stripBookPages(input);
    if (!isOldFormat(clean)) return clean;
    const next: Json = { ...(clean as Json) };
    const talents = records(next.talents);
    if ('paths' in next) next.paths = migratePaths(next.paths, talents);
    if (Array.isArray(next.talents))
        next.talents = next.talents.map((talent) => {
            if (!isRecord(talent)) return talent;
            const { path: _path, ...rest } = talent;
            return withBlocks(rest);
        });
    if (Array.isArray(next.steps)) next.steps = next.steps.map(withBlocks);
    return next as T;
}
