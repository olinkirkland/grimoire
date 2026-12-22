<template>
    <button
        class="btn"
        :class="{
            'btn--icon': icon,
            'btn--disabled': disabled,
            'btn--primary': primary,
            'btn--danger': danger,
            'btn--square': square,
            'btn--xl': xl,
            pressed: pressed || disabled,
            'full-width': fullWidth,
            'full-width-mobile': fullWidthMobile
        }"
        :disabled="disabled"
    >
        <div class="btn__shadow absolute w-full h-full"></div>
        <div class="btn__content relative -top-1 flex items-center px-5 gap-4"><slot></slot></div>
    </button>
</template>

<script setup lang="ts">
// The only 3D element: a darker slab under the face; pressing drops the face onto it. A theme can flatten and recolor
// it with the `--button-*` tokens (variables.scss).
// Variants (design system): default, primary (one per view: the next step), danger (delete or discard),
// pressed, disabled (40%), icon-only, xl (the home call to action).
defineProps({
    xl: Boolean,
    icon: Boolean,
    primary: Boolean,
    danger: Boolean,
    disabled: Boolean,
    fullWidth: Boolean,
    fullWidthMobile: Boolean,
    pressed: Boolean,
    square: Boolean
});
</script>

<style lang="scss" scoped>
button {
    position: relative;
    background-color: transparent;
    flex-shrink: 0;
    border-radius: var(--button-radius);

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.2rem;
    }
}

.full-width > .btn__content {
    justify-content: center;
}

.btn__content {
    top: var(--button-lift);
    height: 3.2rem;
    padding: 0 var(--button-padding);
    border-radius: var(--button-radius);
    background-color: var(--button-fill);
    border: 1px solid var(--button-edge);
    cursor: pointer;
    transition: all 0.1s ease-in-out;
}

button.pressed > .btn__content,
button:not(:disabled):active > .btn__content {
    transition: unset;
    filter: brightness(0.95);
    top: 0;
}

button:not(:disabled):active > .btn__content {
    scale: var(--button-press-scale);
}

.btn__shadow {
    display: var(--button-slab);
    border-radius: var(--button-radius);
    background-color: var(--surface-border);
}

// Hover swaps the tokens the face reads; `--text` colors whatever is on it (the universal rule in styles.scss)
.btn:not(:disabled):hover {
    --button-fill: var(--button-fill-hover);
    --button-edge: var(--button-edge-hover);
    --text: var(--button-text-hover);
}

// Primary button
.btn--primary {
    .btn__content {
        background-color: var(--button-primary-fill);
        border: 1px solid var(--button-primary-edge);
        color: var(--button-primary-text);
        :deep(*) {
            color: inherit;
        }
    }
    .btn__shadow {
        background-color: var(--primary-dark);
    }
    &:not(:disabled):hover {
        --button-primary-fill: var(--button-primary-fill-hover);
        --button-primary-edge: var(--button-primary-edge-hover);
    }
}

.btn--square {
    width: 3.65rem; // Same as when just an icon is in it
    > .btn__content {
        padding: 0;
        justify-content: center;
    }
}

// Danger button
.btn--danger {
    .btn__content {
        background-color: var(--button-danger-fill);
        border: 1px solid var(--button-danger-edge);
        color: var(--button-danger-text);
        :deep(*) {
            color: inherit;
        }
    }
    .btn__shadow {
        background-color: var(--danger-dark);
    }
    &:not(:disabled):hover {
        --button-danger-fill: var(--button-danger-fill-hover);
        --button-danger-edge: var(--button-danger-edge-hover);
        --button-danger-text: var(--button-danger-text-hover);
    }
}

// Icon-only button
.btn.btn--icon {
    .btn__content {
        width: 3.2rem;
        height: 3.2rem;
        padding: 0 1.25rem; // Wider pill padding would stretch it
        background-color: transparent;
        border: none;
        top: 0;
        justify-content: center;
        align-items: center;
    }
    .btn__shadow {
        background-color: transparent;
    }
}

// XL: the home page's call to action
.btn.btn--xl > .btn__content {
    height: 7.2rem;
    padding: 0 6.4rem;
    font-size: 3.2rem;

    :deep(*) {
        font-size: inherit;
    }
}

// Disabled: the default cursor and no hover or press (#146). It still takes the pointer, so a tooltip can open.
.btn--disabled {
    opacity: 0.4;

    .btn__content {
        cursor: default;
    }

    .btn__shadow {
        background-color: transparent;
    }
}

@media (max-width: 768px) {
    .full-width-mobile {
        width: 100%;
        .btn__content {
            justify-content: center;
        }
    }
}
</style>
