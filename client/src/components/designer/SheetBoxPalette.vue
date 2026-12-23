<template>
    <section :aria-label="t('Designer.Sheet.palette-title')" data-sheet-palette>
        <h3 class="sheet-palette__title mb-3">{{ t('Designer.Sheet.palette-title') }}</h3>
        <ul class="flex flex-col gap-2">
            <li v-for="kind in SHEET_KINDS" :key="kind">
                <ListButton
                    v-tooltip="reason(kind)"
                    :aria-label="label(kind)"
                    :aria-disabled="reason(kind) ? 'true' : undefined"
                    :class="{ 'sheet-palette__tile--off': reason(kind) }"
                    :data-add-box="kind"
                    @click="add(kind)"
                >
                    <i class="sheet-palette__icon fas" :class="ICONS[kind]" aria-hidden="true"></i>
                    <span class="flex flex-col gap-1">
                        <strong>{{ t(`Designer.Sheet.Kinds.${kind}`) }}</strong>
                        <span class="sheet-palette__description">{{ t(`Designer.Sheet.tiles.${kind}`) }}</span>
                    </span>
                </ListButton>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import ListButton from '@/components/ui/ListButton.vue';
import { vTooltip } from '@/directives/tooltip';
import type { SheetContentKind } from '@/schema/sheet';
import { useDesignerStore } from '@/store/designer-store';
import { SHEET_KINDS } from '@/utils/sheet-box-name';
import { canAddKind, needsAnswer } from '@/utils/sheet-box-new';
import { useI18n } from 'vue-i18n';

// The box palette of the Sheet tab's drawer: a tile for each kind of box. Clicking one (or Enter or Space on it) adds
// that box to the page shown, selects it and opens its form. A kind that needs a question the system doesn't have yet
// is disabled with `aria-disabled`, not `disabled`, so it stays focusable and says what is missing.
const { t } = useI18n();
const designer = useDesignerStore();

const ICONS: Record<SheetContentKind, string> = {
    text: 'fa-align-left',
    answer: 'fa-comment-dots',
    'write-in': 'fa-pen',
    choices: 'fa-list-ul',
    stats: 'fa-dice-d20',
    marks: 'fa-check-square',
    talents: 'fa-star',
    image: 'fa-image'
};

/** Why a kind can't be added now; '' when it can. */
function reason(kind: SheetContentKind): string {
    if (canAddKind(designer.loaded?.world, kind)) return '';
    return needsAnswer(kind) ? t(`Designer.Sheet.needs.${kind}`) : '';
}

function label(kind: SheetContentKind): string {
    const base = t('Designer.Sheet.add-tile', { name: t(`Designer.Sheet.Kinds.${kind}`) });
    const why = reason(kind);
    return why ? `${base}. ${why}` : base;
}

function add(kind: SheetContentKind) {
    if (!reason(kind)) designer.addSheetBox(kind);
}
</script>

<style scoped lang="scss">
.sheet-palette__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.sheet-palette__icon {
    width: 2.4rem;
    text-align: center;
    color: var(--surface-dark);
}

.sheet-palette__description {
    font-size: 1.2rem;
    color: var(--surface-dark);
}

.sheet-palette__tile--off {
    opacity: 0.6;
}
</style>
