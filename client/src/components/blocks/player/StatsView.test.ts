import type { StatsBlock } from '@/blocks/stats';
import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';
import { mountComponent } from '@/utils/mount-component-test-helper';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { computed, defineComponent, h, nextTick, ref } from 'vue';
import StatsView from './StatsView.vue';
import TextView from './TextView.vue';
import { provideFieldContext } from './use-field';

/** The Stats block and a text showing brawn, in a world whose Fighter adds 1 to brawn and takes 1 from wits. */
function mount(start: Record<string, FieldValue>) {
    const world = structuredClone(testWorld) as unknown as World;
    for (const path of world.paths)
        if (path.id === 'fighter')
            path.effects = [
                { kind: 'stat', bind: 'stats', stat: 'brawn', amount: 1 },
                { kind: 'stat', bind: 'stats', stat: 'wits', amount: -1 }
            ];
    const block = world.steps
        .flatMap((step) => step.blocks)
        .find((candidate): candidate is StatsBlock => candidate.type === 'stats');
    if (!block) throw new Error('fixture changed');
    const fields = ref(start);
    const Host = defineComponent(() => {
        provideFieldContext({
            fields: computed(() => fields.value),
            world: computed(() => world),
            write: (bind, value) => {
                if (value !== undefined) fields.value = { ...fields.value, [bind]: value };
            }
        });
        return () => [h(StatsView, { block }), h(TextView, { block: { type: 'text', body: 'Brawn {{stats.brawn}}' } })];
    });
    const { root } = mountComponent(() => h(Host));
    const stat = (index: number) => root.querySelectorAll('.stats-view li')[index];
    return {
        root,
        fields,
        value: (index: number) => stat(index).querySelector('.stats-view__value')?.textContent,
        notes: (index: number) =>
            [...stat(index).querySelectorAll('[data-stat-bonus]')].map((note) => note.textContent?.trim()),
        buttons: (index: number) => [...stat(index).querySelectorAll('button')]
    };
}

describe('StatsView', () => {
    it('shows the total with a note for each bonus', () => {
        const { root, value, notes } = mount({ path: 'fighter', stats: { brawn: 3, agility: 2, wits: 2 } });
        expect([value(0), value(1), value(2)]).toEqual(['4', '2', '1']);
        expect([notes(0), notes(1), notes(2)]).toEqual([['+1 from Fighter'], [], ['−1 from Fighter']]);
        expect(root.querySelector('.text-view')?.textContent).toContain('Brawn 4');
    });

    it('costs no points, keeps the limits on the player’s own rating and saves only that', async () => {
        const { root, fields, value, buttons } = mount({ path: 'fighter', stats: { brawn: 2 } });
        const points = () => root.querySelector('.stats-view p')?.textContent;
        expect(points()).toContain('3 points left');
        expect(value(0)).toBe('3');
        const [, raise] = buttons(0);
        expect(raise.disabled).toBe(false);
        raise.click();
        await nextTick();
        expect(value(0)).toBe('4');
        expect(fields.value.stats).toMatchObject({ brawn: 3 });
        expect(points()).toContain('2 points left');
        expect(buttons(0)[1].disabled).toBe(true);
    });

    it('drops the bonus with the path', async () => {
        const { fields, value, notes } = mount({ path: 'fighter', stats: { brawn: 3 } });
        fields.value = { ...fields.value, path: 'wizard' };
        await nextTick();
        expect(value(0)).toBe('3');
        expect(notes(0)).toEqual([]);
    });
});
