<template>
    <button
        class="btn"
        :class="{
            'btn--icon': icon,
            'btn--disabled': disabled,
            disabled: disabled,
            'btn--primary': primary,
            'btn--danger': danger,
            'btn--square': square,
            pressed: pressed || disabled,
            'full-width': fullWidth,
            'full-width-mobile': fullWidthMobile
        }"
        :disabled="disabled"
    >
        <div class="btn__shadow absolute w-full h-full"></div>
        <div class="btn__content relative -top-1 flex items-center gap-4"><slot></slot></div>
    </button>
</template>

<script setup lang="ts">
// The only 3D element: a darker slab under the face; pressing drops the face onto it. A theme can flatten and recolor
// it with the `--button-*` tokens (variables.scss).
// Variants (design system): default, primary (one per view: the next step), danger (delete or discard),
// pressed, disabled (40%), icon-only.
defineProps({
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
    color: var(--text);
    cursor: pointer;
    transition: all 0.1s ease-in-out;
}

button.pressed > .btn__content,
button:not(:disabled):active > .btn__content {
    transition: unset;
    filter: brightness(var(--button-press-brightness));
    top: 0;
}

// Pressed look (never on a disabled button, which also carries the `pressed` class). The per-variant fill falls back
// to whatever fill the face has now.
button:not(:disabled).pressed > .btn__content,
button:not(:disabled):active > .btn__content {
    background-color: var(--button-fill-pressed, var(--button-fill));
    box-shadow: var(--button-press-ring);
}

.btn__shadow {
    display: var(--button-slab);
    border-radius: var(--button-radius);
    background-color: var(--surface-border);
}

// Hover swaps the tokens the face reads; `--text` colors whatever is on it (`.btn__content`)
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
    }
    .btn__shadow {
        background-color: var(--primary-dark);
    }
    &:not(:disabled):hover {
        --button-primary-fill: var(--button-primary-fill-hover);
        --button-primary-edge: var(--button-primary-edge-hover);
    }
    &:not(:disabled).pressed > .btn__content,
    &:not(:disabled):active > .btn__content {
        background-color: var(--button-primary-fill-pressed, var(--button-primary-fill));
    }
}

.btn--square {
    --button-padding: 0;
    width: 3.65rem; // Same as when just an icon is in it
    > .btn__content {
        justify-content: center;
    }
}

// Danger button
.btn--danger {
    .btn__content {
        background-color: var(--button-danger-fill);
        border: 1px solid var(--button-danger-edge);
        color: var(--button-danger-text);
    }
    .btn__shadow {
        background-color: var(--danger-dark);
    }
    &:not(:disabled):hover {
        --button-danger-fill: var(--button-danger-fill-hover);
        --button-danger-edge: var(--button-danger-edge-hover);
        --button-danger-text: var(--button-danger-text-hover);
    }
    &:not(:disabled).pressed > .btn__content,
    &:not(:disabled):active > .btn__content {
        background-color: var(--button-danger-fill-pressed, var(--button-danger-fill));
    }
}

// Icon-only button
.btn.btn--icon {
    .btn__content {
        width: 3.2rem;
        height: 3.2rem;
        --button-padding: 1.25rem; // Wider pill padding would stretch it
        background-color: transparent;
        border: none;
        top: 0;
        justify-content: center;
        align-items: center;
    }
    .btn__shadow {
        background-color: transparent;
    }
    &:not(:disabled):hover > .btn__content {
        background-color: var(--button-icon-fill-hover);
    }
    &:not(:disabled).pressed > .btn__content,
    &:not(:disabled):active > .btn__content {
        background-color: var(--button-icon-fill-pressed);
    }
}

// Disabled: the default cursor and no hover or press (#146). It still takes the pointer, so a tooltip can open.
.btn--disabled {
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
