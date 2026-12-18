import type { Prerequisite } from '@/schema/world';

/** Finds the names the generated message uses; an id it doesn't know shows as itself. */
export interface RuleNames {
    path: (id: string) => string;
    talent: (id: string) => string;
}

/** Translates an interface key with its parameters (vue-i18n's `t`). */
export type Translate = (key: string, params: Record<string, string>) => string;

/** The message a rule makes when it has none of its own ("Needs Spellcraft", "Not for the Wizard path"). */
export function generatedRuleMessage(rule: Prerequisite, names: RuleNames, t: Translate): string {
    const name =
        rule.kind === 'path' ? names.path(rule.path) : rule.kind === 'talent' ? names.talent(rule.talent) : rule.tag;
    return t(`Create.Talents.rule.${rule.kind}${rule.not ? '-not' : ''}`, { name });
}

/** What the player sees for a rule: its own message, else the generated one. */
export function ruleMessage(rule: Prerequisite, names: RuleNames, t: Translate): string {
    return rule.message || generatedRuleMessage(rule, names, t);
}
