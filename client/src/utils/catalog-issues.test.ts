import { describe, expect, it } from 'vitest';
import { catalogIssues } from './catalog-issues';
import type { WorldDocument } from './world-library';

const messages = (issues: { path: string; message: string }[] | undefined) =>
    (issues ?? []).map((issue) => `${issue.path}: ${issue.message}`);

describe('catalog issues', () => {
    it('lists each path’s and talent’s own problems and dangling links, by stored place', () => {
        const document: WorldDocument = {
            id: 'w',
            name: 'W',
            paths: [
                { id: 'fighter', name: 'Fighter', description: 'Fights.' },
                { id: 'Bad Id', name: 'Bad', description: 'x' },
                { id: 'wizard', name: 'Wizard', description: 'Casts.' }
            ],
            talents: [
                'junk',
                { id: 'mastery', name: 'Mastery', path: 'fighter', core: true, text: 'T', blocks: [{ type: 'nope' }] },
                {
                    id: 'lost',
                    name: 'Lost',
                    path: 'rogue',
                    core: true,
                    text: 'T',
                    prerequisites: [
                        { kind: 'talent', talent: 'gone' },
                        { kind: 'tag', tag: 'arcane' }
                    ]
                },
                { id: 'mastery', name: 'Again', path: 'fighter', core: false, text: 'T' }
            ]
        };
        const issues = catalogIssues(document);
        expect(issues.paths.get(0)).toBeUndefined();
        expect(messages(issues.paths.get(1))[0]).toMatch(/^id: /);
        expect(messages(issues.paths.get(2))).toEqual([': Path "wizard" has 0 core talents; it needs exactly 1']);
        expect(issues.talents.get(0)?.length).toBeGreaterThan(0);
        // A page's blocks are checked by their own forms.
        expect(issues.talents.get(1)).toBeUndefined();
        expect(messages(issues.talents.get(2))).toEqual([
            'path: "rogue" is not an existing path',
            'prerequisites[0].talent: "gone" is not an existing talent',
            'prerequisites[1].tag: No path or talent gives the tag "arcane"'
        ]);
        expect(messages(issues.talents.get(3))).toEqual(['id: Duplicate talent id "mastery"']);
    });

    it('never throws, whatever the draft holds', () => {
        expect(catalogIssues({ id: 'w', name: 'W', paths: 'x', talents: 5 })).toEqual({
            paths: new Map(),
            talents: new Map()
        });
    });
});
