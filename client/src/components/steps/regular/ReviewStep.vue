<template>
    <StepFrame>
        <Card>
            <p v-html="$t('Step.Review.instructions')"></p>

            <!-- Colors -->
            <ButtonBar class="color-bar">
                <Button
                    :disabled="!adventurer.path"
                    v-for="color in colors"
                    :key="color.name"
                    @click="onClickChangeColor(color.value)"
                    :pressed="color.value === props.adventurer.options.color"
                >
                    <div class="color-box w-5 h-5" :style="{ backgroundColor: color.value }"></div>
                    <span class="hide-on-mobile"> {{ t(`Color.${color.name}`) }}</span>
                </Button>
            </ButtonBar>

            <div class="flex full-width items-start gap-4 flex-wrap">
                <!-- Export -->
                <div class="share gap-4 max-md:w-full max-md:flex-col">
                    <Button @click="onClickPrint" :disabled="!adventurer.path">
                        <i class="fas fa-print"></i>
                        {{ $t('Step.Review.Print.label') }}
                    </Button>
                    <Button @click="onClickShare" :disabled="isSharing">
                        <i class="fas" :class="isSharing ? 'fa-spinner fa-spin' : 'fa-share-nodes'"></i>
                        {{ $t(isSharing ? 'Step.Review.Share.loading' : 'Step.Review.Share.label') }}
                    </Button>
                    <p v-if="shareNote" class="share__note" role="status">{{ shareNote }}</p>
                </div>
            </div>

            <Card class="preview-card h-fit" v-if="adventurer.path">
                <div
                    ref="previewFrame"
                    class="preview relative w-full overflow-hidden"
                    :style="{ height: previewHeight }"
                >
                    <CharacterSheet
                        class="preview__sheet"
                        :style="{ transform: `scale(${previewScale})` }"
                        :adventurer="adventurer"
                    />
                </div>
            </Card>
        </Card>

        <Card v-if="!adventurer.path" glass>
            <p v-html="t('Step.Review.Error.instructions')"></p>
            <Button @click="onClickGoToPath" primary>
                <i class="fas fa-arrow-left"></i>
                <span>{{ t('Step.Review.Error.button') }}</span>
            </Button>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { BASE_URL, PageName, router } from '@/router';
import CharacterSheet from '@/components/sheet/CharacterSheet.vue';
import { Step } from '@/step';
import { trackEvent } from '@/tracker';
import { encodeURI } from '@/utils/adventurer-util';
import { createEntry } from '@/utils/shortened-url-util';
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer,
        required: true
    },
    changeStep: {
        type: Function as unknown as () => (step: string) => void,
        required: true
    }
});

const isSharing = ref(false);
const shareNote = ref('');
const previewFrame = ref<HTMLElement | null>(null);
const previewScale = ref(0.3);
const previewHeight = ref('auto');
// A sheet page is 11in wide and 8.5in tall at 96px/in
const SHEET_WIDTH = 11 * 96;
const SHEET_HEIGHT = 8.5 * 96;
let resizeObserver: ResizeObserver | undefined;
let noteTimer: ReturnType<typeof setTimeout> | undefined;

const colors = [
    {
        name: 'midnight',
        value: '#1a1a1a'
    },
    {
        name: 'forest',
        value: '#717854'
    },
    {
        name: 'blood',
        value: '#7a2727'
    },
    {
        name: 'gold',
        value: '#ab8450'
    },
    {
        name: 'mud',
        value: '#826262'
    },
    {
        name: 'bone',
        value: '#7a6c63'
    },
    {
        name: 'tapestry',
        value: '#4f3d61'
    }
];

onMounted(() => {
    if (!previewFrame.value || typeof ResizeObserver === 'undefined') return;
    resizeObserver = new ResizeObserver(updatePreviewScale);
    resizeObserver.observe(previewFrame.value);
    updatePreviewScale();
});

onBeforeUnmount(() => {
    resizeObserver?.disconnect();
    clearTimeout(noteTimer);
});

// Shrink the sheet to the card's width; show the first page only
function updatePreviewScale() {
    const width = previewFrame.value?.clientWidth;
    if (!width) return;
    previewScale.value = width / SHEET_WIDTH;
    previewHeight.value = `${SHEET_HEIGHT * previewScale.value}px`;
}

function onClickGoToPath() {
    props.changeStep(Step.PATH);
}

function onClickChangeColor(color: string) {
    props.adventurer.options.color = color;
}

// The sheet opens in a new tab and prints itself once its fonts have loaded
function onClickPrint() {
    const { href } = router.resolve({ name: PageName.SHEET, params: { id: props.adventurer.id } });
    window.open(href, '_blank');
}

async function copyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
    }
}

// Copy the short link; fall back to the full /i/ link when the short-link service is unavailable
async function onClickShare() {
    isSharing.value = true;
    shareNote.value = '';
    const encoded = encodeURI(props.adventurer);
    let link = `${window.location.origin}${BASE_URL}i/${encoded}`;
    let isShort = false;
    try {
        const semanticId = await createEntry(encoded);
        link = `${window.location.origin}${BASE_URL}s/${semanticId}`;
        isShort = true;
    } catch (e) {
        console.error('Short link creation failed:', e);
    }
    await copyText(link);
    isSharing.value = false;
    shareNote.value = t(isShort ? 'Step.Review.Share.short-copied' : 'Step.Review.Share.full-copied');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (shareNote.value = ''), 4000);

    trackEvent('copy-uri', {
        name: props.adventurer.name,
        path: props.adventurer.path,
        stats: {
            brawn: props.adventurer.stats.brawn,
            agility: props.adventurer.stats.agility,
            wits: props.adventurer.stats.wits,
            presence: props.adventurer.stats.presence
        },
        talents: props.adventurer.talents
    });
}
</script>

<style scoped lang="scss">
.preview-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0;
    overflow: hidden;
    box-shadow: var(--shadow-sm);
}

.share {
    display: flex;
}

.preview {
    pointer-events: none;
    user-select: none;
}

.preview__sheet {
    position: absolute;
    top: 0;
    left: 0;
    width: 11in;
    transform-origin: top left;
}

.share__note {
    align-self: center;
    opacity: 0.8;
}

.color-box {
    border-radius: 100%;
    border: 1px solid var(--surface-border);
}

@media (max-width: 768px) {
    .share > * {
        width: 100%;
        :deep(.btn__content) {
            justify-content: center;
        }
    }
}
</style>
