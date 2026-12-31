import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { catalogIssues } from './catalog-issues';
import type { WorldDocument } from '@/utils/world/world-library';

const messages = (issues: { path: string; message: string }[] | undefined) =>
    (issues ?? []).map((issue) => `${issue.path}: ${issue.message}`);

describe('catalog issues', () => {
    it('lists each path’s and talent’s own problems and dangling links, by stored place', () => {
        const document: WorldDocument = {
            id: 'w',
            name: 'W',
            paths: [
                { id: 'fighter', name: 'Fighter', description: 'Fights.', coreTalent: 'mastery' },
                { id: 'Bad Id', name: 'Bad', description: 'x', coreTalent: 'mastery' },
                { id: 'wizard', name: 'Wizard', description: 'Casts.', coreTalent: 'ghost', talents: ['lost', 'nope'] },
                { id: 'rogue', name: 'Rogue', description: 'Sneaks.', coreTalent: '' },
                { id: 'monk', name: 'Monk', description: 'Meditates.' }
            ],
            talents: [
                'junk',
                { id: 'mastery', name: 'Mastery', core: true, text: 'T', blocks: [{ type: 'nope' }] },
                {
                    id: 'lost',
                    name: 'Lost',
                    core: true,
                    text: 'T',
                    prerequisites: [
                        { kind: 'talent', talent: 'gone' },
                        { kind: 'tag', tag: 'arcane' }
                    ]
                },
                { id: 'mastery', name: 'Again', core: false, text: 'T' },
                { id: 'stray', name: 'Stray', path: 'fighter', core: false, text: 'T' }
            ]
        };
        const issues = catalogIssues(document);
        expect(issues.paths.get(0)).toBeUndefined();
        expect(messages(issues.paths.get(1))[0]).toMatch(/^id: /);
        expect(messages(issues.paths.get(2))).toEqual([
            'coreTalent: "ghost" is not an existing talent',
            'talents[0]: "lost" is a core talent; name it as a path\'s core talent instead',
            'talents[1]: "nope" is not an existing talent'
        ]);
        expect(messages(issues.paths.get(3))[0]).toMatch(/^coreTalent: /);
        // No core talent at all is fine.
        expect(issues.paths.get(4)).toBeUndefined();
        expect(issues.talents.get(0)?.length).toBeGreaterThan(0);
        // A page's blocks are checked by their own forms.
        expect(issues.talents.get(1)).toBeUndefined();
        expect(messages(issues.talents.get(2))).toEqual([
            'prerequisites[0].talent: "gone" is not an existing talent',
            'prerequisites[1].tag: No path or talent gives the tag "arcane"'
        ]);
        expect(messages(issues.talents.get(3))).toEqual(['id: Duplicate talent id "mastery"']);
        // Talents no longer name a path.
        expect(messages(issues.talents.get(4))[0]).toMatch(/path/);
    });

    it('never throws, whatever the draft holds', () => {
        expect(catalogIssues({ id: 'w', name: 'W', paths: 'x', talents: 5 })).toEqual({
            paths: new Map(),
            talents: new Map()
        });
    });

    it('reports only the variables that no block of the draft answers', () => {
        const document: WorldDocument = {
            id: 'w',
            name: 'W',
            paths: [{ id: 'p', name: 'P', description: '{{name}} {{inner}} {{nope}}' }],
            talents: [
                {
                    id: 't',
                    name: 'T',
                    core: false,
                    text: '{{talents.t.name}}',
                    growth: '{{gone}}',
                    blocks: [{ type: 'text-field', label: 'N', bind: 'talents.t.name' }]
                }
            ],
            steps: [
                {
                    id: 's',
                    label: 'S',
                    blocks: [
                        { type: 'text-field', label: 'N', bind: 'name' },
                        { type: 'frame', blocks: [{ type: 'text-field', label: 'I', bind: 'inner' }] }
                    ]
                }
            ]
        };
        const issues = catalogIssues(document);
        expect(messages(issues.paths.get(0))).toEqual(['description: "{{nope}}" shows nothing: no block binds "nope"']);
        expect(messages(issues.talents.get(0))).toEqual(['growth: "{{gone}}" shows nothing: no block binds "gone"']);
    });

    it('has nothing to report for the test world, trackers included', () => {
        const issues = catalogIssues(testWorld as unknown as WorldDocument);
        expect([issues.paths.size, issues.talents.size]).toEqual([0, 0]);
    });
});
