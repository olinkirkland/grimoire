<template>
    <div class="talent-page flex flex-col gap-3 mx-auto w-full" data-talent-page-header>
        <h2 class="flex items-center gap-2.5">
            <TalentIcon :core="core" :label="t(core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')" />
            <span>{{ name || t('Designer.Catalog.untitled-talent') }}</span>
        </h2>
        <p v-if="!exists" class="talent-page__note" data-talent-missing>{{ t('Designer.Canvas.talent-missing') }}</p>
        <template v-else>
            <p class="talent-page__note">{{ t('Designer.Canvas.page-intro') }}</p>
            <div class="flex flex-wrap gap-3">
                <Button mini data-action="talent-properties" @click="designer.selectTalent(index)">
                    <i class="fas fa-sliders-h"></i>
                    <span>{{ t('Designer.Canvas.talent-properties') }}</span>
                </Button>
                <Button v-if="!page" mini primary data-action="add-page" @click="designer.startTalentPage(index)">
                    <i class="fas fa-plus"></i>
                    <span>{{ t('Designer.Talent.add-page') }}</span>
                </Button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import { useDesignerStore } from '@/store/designer-store';
import { hasTalentPage, rawItemName, rawItems, rawTalentCore } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The top of a talent page on the canvas: the talent's diamond and name, a button to its properties and, while it
// has no page, Add a page (which starts an empty block list).
const props = defineProps<{ index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const raw = computed(() => (designer.draft ? rawItems(designer.draft, 'talents')[props.index] : undefined));
const exists = computed(() => typeof raw.value === 'object' && raw.value !== null && !Array.isArray(raw.value));
const name = computed(() => rawItemName(raw.value));
const core = computed(() => rawTalentCore(raw.value));
const page = computed(() => hasTalentPage(raw.value));
</script>

<style scoped lang="scss">
.talent-page {
    max-width: 96rem;
}

.talent-page__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
