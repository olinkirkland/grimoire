import { describe, expect, it } from 'vitest';
import { generatedRuleMessage, ruleMessage } from './prerequisite-message';

const names = { path: (id: string) => id.toUpperCase(), talent: (id: string) => `[${id}]` };
const t = (key: string, params: Record<string, string>) => `${key}(${params.name})`;

describe('prerequisite messages', () => {
    it('generates a message from the rule, and prefers the rule’s own', () => {
        expect(generatedRuleMessage({ kind: 'path', path: 'wizard' }, names, t)).toBe(
            'Create.Talents.rule.path(WIZARD)'
        );
        expect(generatedRuleMessage({ kind: 'talent', talent: 'spellcraft', not: true }, names, t)).toBe(
            'Create.Talents.rule.talent-not([spellcraft])'
        );
        expect(ruleMessage({ kind: 'tag', tag: 'arcane' }, names, t)).toBe('Create.Talents.rule.tag(arcane)');
        expect(ruleMessage({ kind: 'tag', tag: 'arcane', message: 'Mages only' }, names, t)).toBe('Mages only');
    });
});
