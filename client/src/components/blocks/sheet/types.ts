import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';

/** Every sheet view gets the world and the character's answers next to its own block. */
export interface SheetViewProps<B> {
    block: B;
    world: World;
    fields: Readonly<Record<string, FieldValue>>;
}
