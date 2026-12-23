import type { JsonPathSegment } from '@/utils/json-path';
import type { CrossRefIssue } from './cross-refs';
import { indexBinds } from './world-index';
import type { Effect, World } from './world';

/** An effect of a path or talent must name, by its bind, an existing Stats block and one of its stats, or a list. */
export function checkEffects(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);
    const check = (effects: readonly Effect[] | undefined, owner: JsonPathSegment[]) =>
        effects?.forEach((effect, e) => {
            const at = [...owner, 'effects', e];
            const block = binds.get(effect.bind)?.block;
            if (effect.kind === 'list') {
                if (block?.type !== 'text-list')
                    errors.push({
                        path: [...at, 'bind'],
                        message: `"${effect.bind}" is not an existing Input Text List`
                    });
            } else if (block?.type !== 'stats')
                errors.push({ path: [...at, 'bind'], message: `"${effect.bind}" is not an existing Stats block` });
            else if (!block.stats.some((stat) => stat.id === effect.stat))
                errors.push({
                    path: [...at, 'stat'],
                    message: `The Stats block at "${effect.bind}" has no stat "${effect.stat}"`
                });
        });
    world.paths.forEach((path, i) => check(path.effects, ['paths', i]));
    world.talents.forEach((talent, i) => check(talent.effects, ['talents', i]));
    return errors;
}

/**
 * The world without the effects issues point into: a broken effect costs only itself, never its path or talent.
 * `rest` holds every other issue.
 */
export function withoutBrokenEffects(world: World, issues: CrossRefIssue[]): { world: World; rest: CrossRefIssue[] } {
    const own = ({ path }: CrossRefIssue) => (path[0] === 'paths' || path[0] === 'talents') && path[2] === 'effects';
    const gone = new Set(issues.filter(own).map(({ path }) => `${path[0]}.${path[1]}.${path[3]}`));
    if (!gone.size) return { world, rest: issues };
    const trim = <T extends { effects?: Effect[] }>(key: 'paths' | 'talents', items: T[]): T[] =>
        items.map((item, i) =>
            item.effects
                ? { ...item, effects: item.effects.filter((_effect, e) => !gone.has(`${key}.${i}.${e}`)) }
                : item
        );
    return {
        world: { ...world, paths: trim('paths', world.paths), talents: trim('talents', world.talents) },
        rest: issues.filter((issue) => !own(issue))
    };
}
