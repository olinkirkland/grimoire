<template>
    <footer class="w-full p-4">
        <div class="footer__content glass max-w-384 mx-auto p-5 grid grid-cols-3 gap-8 max-md:grid-cols-1">
            <div class="logo-and-olin flex-col gap-1.5">
                <h1 class="logo">
                    {{ t('Brand.name') }}
                    <span class="version">v{{ version }}</span>
                </h1>
                <p v-html="t('Home.Attribution.code-and-design')"></p>
                <p v-html="t('Home.Attribution.changelog')"></p>
                <!-- <p v-html="t('Home.Attribution.localization')"></p> -->
                <div class="flex">
                    <a href="https://opensource.org/licenses/MIT" target="_blank">{{
                        t('Home.Attribution.license')
                    }}</a>
                    •
                    <a href="https://github.com/olinkirkland/grimoire" target="_blank"> Github </a>
                </div>
            </div>
            <div class="flex-col gap-1.5">
                <p v-html="t('Home.Attribution.license-grimwild')"></p>
            </div>
            <div class="flex-col gap-1.5">
                <div class="crafted-for grid grid-cols-2 gap-4 w-full">
                    <li>
                        <!-- Grimwild license -->
                        <img
                            src="@/assets/images/licensing/crafted-for-grimwild.png"
                            alt="Crafted for Grimwild"
                            class="crafted-for-grimwild w-full h-full"
                        />
                    </li>
                    <li>
                        <!-- Moxie license -->
                        <img
                            src="@/assets/images/licensing/made-with-moxie.png"
                            alt="Moxie"
                            class="crafted-for-grimwild w-full h-full"
                        />
                    </li>
                </div>
                <p v-html="t('Home.Attribution.license-icons')"></p>
            </div>
        </div>
    </footer>
</template>

<script setup lang="ts">
// Get the version from the package.json file
import { version } from '@/../package.json';
import { t } from '@/i18n/locale';

function onClickChangelog() {
    // TODO: Open changelog modal
    // ModalController.open();
}
</script>

<style scoped lang="scss">
.footer__content {
    border-radius: 5px;
    box-shadow: var(--shadow-sm);

    p,
    a {
        font-size: 1.4rem;
        line-height: 1.4;
    }

    > div {
        display: flex;
    }
}

.logo-and-olin {
    h1 {
        font-size: 2.4rem;
    }

    h2 {
        font-size: 2.4rem;
        opacity: 0.4;
        text-transform: uppercase;
    }
}

.crafted-for img {
    object-fit: contain;
}

@media (max-width: 768px) {
    .footer__content {
        // Put a divider between the columns
        > div:not(:last-child)::after {
            content: '';
            border-bottom: 1px solid var(--surface-alt);
            opacity: 0.4;
            width: 100%;
            margin-top: 1.6rem;
        }

        p,
        a {
            font-size: 1.6rem;
            line-height: 1.4;
        }
    }
}
</style>
