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
                    <div class="color-box" :style="{ backgroundColor: color.value }"></div>
                    <span class="hide-on-mobile"> {{ t(`Color.${color.name}`) }}</span>
                </Button>
            </ButtonBar>

            <div class="flex wrap full-width">
                <!-- Export -->
                <div class="share">
                    <Button @click="onClickOpenSheet" :disabled="!adventurer.path">
                        <i class="fas fa-file-lines"></i>
                        {{ $t('Step.Review.Open-sheet.label') }}
                    </Button>
                    <Button @click="onClickPrint" :disabled="!adventurer.path">
                        <i class="fas fa-print"></i>
                        {{ $t('Step.Review.Print.label') }}
                    </Button>
                    <Button @click="onClickCopyURI" :disabled="showCopyNotification">
                        <i
                            class="fas"
                            :class="{
                                'fa-check': showCopyNotification,
                                'fa-copy': !showCopyNotification
                            }"
                        ></i>
                        {{ $t(showCopyNotification ? 'Step.Review.copied' : 'Step.Review.Share.label') }}
                    </Button>
                    <!-- Shortened URL -->
                    <Button v-if="!shortURL" @click="onClickGenerateShortURL" :disabled="isShortening">
                        <i class="fas" :class="isShortening ? 'fa-spinner fa-spin' : 'fa-link'"></i>
                        {{ $t(isShortening ? 'Step.Review.Short-URL.loading' : 'Step.Review.Short-URL.label') }}
                    </Button>
                    <template v-else>
                        <input class="short-url" type="text" readonly :value="shortURL" @focus="selectInput" />
                        <Button @click="onClickCopyShortURL" :disabled="showShortCopyNotification">
                            <i class="fas" :class="showShortCopyNotification ? 'fa-check' : 'fa-copy'"></i>
                            {{ $t(showShortCopyNotification ? 'Step.Review.copied' : 'Step.Review.Short-URL.copy') }}
                        </Button>
                    </template>
                </div>

                <!-- Fonts -->
                <ButtonBar class="font-bar">
                    <Button
                        :disabled="!adventurer.path"
                        class="font-button"
                        v-for="font in fonts"
                        :key="font"
                        @click="onClickChangeFont(font.value)"
                        :pressed="props.adventurer.options.font === font.value"
                    >
                        <span :style="{ fontFamily: font.value }"> {{ font.name }}</span>
                    </Button>
                </ButtonBar>
            </div>

            <Card class="preview-card" v-if="adventurer.path">
                <div ref="previewFrame" class="preview" :style="{ height: previewHeight }">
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
import ModalController from '@/controllers/modal-controller';
import InfoModal from '@/components/modals/templates/InfoModal.vue';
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

const showCopyNotification = ref(false);
const isShortening = ref(false);
const shortURL = ref('');
const showShortCopyNotification = ref(false);
const previewFrame = ref<HTMLElement | null>(null);
const previewScale = ref(0.3);
const previewHeight = ref('auto');
// A sheet page is 11in wide and 8.5in tall at 96px/in
const SHEET_WIDTH = 11 * 96;
const SHEET_HEIGHT = 8.5 * 96;
let resizeObserver: ResizeObserver | undefined;

const fonts = [
    {
        name: 'Open Sans',
        value: 'Open Sans'
    },
    {
        name: 'Gummy',
        value: 'Sour Gummy'
    },
    {
        name: 'Fraunces',
        value: 'Fraunces'
    }
];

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

onBeforeUnmount(() => resizeObserver?.disconnect());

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

function onClickChangeFont(font: string) {
    props.adventurer.options.font = font;
}

function onClickOpenSheet() {
    router.push({ name: PageName.SHEET, params: { id: props.adventurer.id } });
}

// The sheet page opens the browser's print dialog once it has loaded
function onClickPrint() {
    router.push({ name: PageName.SHEET, params: { id: props.adventurer.id }, query: { print: '1' } });
}

function onClickCopyURI() {
    const encodedString = encodeURI(props.adventurer);
    const textArea = document.createElement('textarea');
    textArea.value = `${window.location.origin}${BASE_URL}i/${encodedString}`;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    showCopyNotification.value = true;
    setTimeout(() => {
        showCopyNotification.value = false;
    }, 2000);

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

async function onClickGenerateShortURL() {
    isShortening.value = true;
    try {
        const semanticId = await createEntry(encodeURI(props.adventurer));
        shortURL.value = `${window.location.origin}${BASE_URL}s/${semanticId}`;
    } catch (e) {
        console.error('Short link creation failed:', e);
        ModalController.open(InfoModal, {
            title: t('Step.Review.Short-URL.error-title'),
            message: t('Step.Review.Short-URL.error')
        });
    } finally {
        isShortening.value = false;
    }
}

function selectInput(event: FocusEvent) {
    (event.target as HTMLInputElement).select();
}

async function onClickCopyShortURL() {
    try {
        await navigator.clipboard.writeText(shortURL.value);
    } catch {
        const textArea = document.createElement('textarea');
        textArea.value = shortURL.value;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
    }
    showShortCopyNotification.value = true;
    setTimeout(() => {
        showShortCopyNotification.value = false;
    }, 2000);
}
</script>

<style scoped lang="scss">
.preview-card {
    display: flex;
    width: 100%;
    height: fit-content;
    flex-direction: column;
    align-items: center;
    padding: 0;
    overflow: hidden;
    box-shadow: var(--shadow-sm);
}

.preview {
    position: relative;
    width: 100%;
    overflow: hidden;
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

.share {
    display: flex;
    gap: 1rem;
}

.short-url {
    min-width: 0;
    padding: 0 0.8rem;
    border: 1px solid var(--surface-border);
    border-radius: 0.4rem;
    background: transparent;
    color: var(--text);
}

.color-box {
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 100%;
    border: 1px solid var(--surface-border);
}

@media (max-width: 768px) {
    .share {
        width: 100%;
        flex-direction: column;
        > * {
            width: 100%;
            :deep(.btn__content) {
                justify-content: center;
            }
        }
    }
}
</style>
