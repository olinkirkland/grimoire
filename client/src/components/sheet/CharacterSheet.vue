<template>
    <div ref="root" class="sheet-pages w-full min-w-0 flex flex-col items-center gap-6" data-sheet>
        <template v-for="(page, pageIndex) in world.sheet?.pages ?? []" :key="pageIndex">
            <SheetPaper
                :page="page"
                :context="context"
                :available="available"
                :paper="paper"
                @fit="(box, fit) => onFit(pageIndex, box, fit)"
            />
            <SheetPaper
                v-for="extra in extras(pageIndex, page)"
                :key="extra.key"
                :page="extra.page"
                :context="context"
                :available="available"
                :paper="paper"
                :continuation="extra.continuation"
                data-sheet-extra
            />
        </template>
    </div>
</template>

<script setup lang="ts">
import type { BoxFit } from '@/composables/use-sheet-fit';
import { useElementWidth } from '@/composables/use-element-width';
import type { FieldValue } from '@/schema/character';
import type { SheetPage } from '@/schema/sheet';
import type { World } from '@/schema/world';
import { CONTINUATION_MARGIN, type Slice } from '@/utils/sheet/sheet-fit';
import { DEFAULT_PAPER, type PaperId } from '@/utils/sheet/sheet-paper';
import { computed, reactive, ref, watch } from 'vue';
import { sheetContext } from './sheet-context';
import SheetPaper from './SheetPaper.vue';

// A system's printed sheet, filled in from a character's answers; without `fields`, a blank sheet. The fonts are
// those of the theme around it, the colors always black on white. A box whose content is too long for it (even at
// the smallest text) goes on extra pages of the same orientation, each under the box's repeated title.
const props = withDefaults(
    defineProps<{ world: World; fields?: Readonly<Record<string, FieldValue>>; paper?: PaperId }>(),
    { fields: undefined, paper: DEFAULT_PAPER }
);

const context = computed(() => sheetContext(props.world, props.fields));
const root = ref<HTMLElement | null>(null);
const available = useElementWidth(root);

/** How each box ended up, by page and box. Boxes report again whenever they are measured. */
const fits = reactive(new Map<string, BoxFit>());
watch(
    () => props.world,
    () => fits.clear()
);

function onFit(page: number, box: number, fit: BoxFit) {
    fits.set(`${page}:${box}`, fit);
}

interface Extra {
    key: string;
    page: SheetPage;
    continuation: { pt: number | null; slice: Slice };
}

/** The extra pages after a page: one for each slice after the first of each box that has several. */
function extras(pageIndex: number, page: SheetPage): Extra[] {
    const list: Extra[] = [];
    page.boxes.forEach((box, boxIndex) => {
        const fit = fits.get(`${pageIndex}:${boxIndex}`);
        fit?.slices.slice(1).forEach((slice, index) => {
            list.push({
                key: `${pageIndex}:${boxIndex}:${index}`,
                page: {
                    orientation: page.orientation,
                    boxes: [{ ...box, y: CONTINUATION_MARGIN, h: 1 - 2 * CONTINUATION_MARGIN }]
                },
                continuation: { pt: fit.pt, slice }
            });
        });
    });
    return list;
}
</script>

<style lang="scss">
@media print {
    // Pages follow each other with nothing between them
    .sheet-pages {
        display: block !important;
    }
}
</style>
