import { indexBinds } from '@/schema/world-index';
import { withEffects } from '@/utils/character/effects';
import { variableText } from '@/utils/character/text-variables';
import { computed } from 'vue';
import { useCharacterFields } from './use-field';

/**
 * What `{{bind.path}}` in a world's text shows, for RichText's `variable`: the character's answer at that path, with
 * the effects of their path and talents; '' without one.
 */
export function useVariables(): (path: string) => string {
    const { fields, world } = useCharacterFields();
    const binds = computed(() => (world.value ? indexBinds(world.value) : null));
    const shown = computed(() =>
        world.value && binds.value ? withEffects(world.value, fields.value, binds.value) : fields.value
    );
    return (path) => (world.value && binds.value ? variableText(world.value, shown.value, path, binds.value) : '');
}
