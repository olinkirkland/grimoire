# Ideas

- There are various instances of font-size being set in CSS inside vue components. I want to decrease the amount of styling being done in vue components. Determine if there need to be exceptions, and what they are, and how we can act on the design to minimize them.
    - font-size should ALWAYS be dictated ONLY in the global style sheet, and not for specific uses. Instead, use semantic elements like <small> or <h2>
    - Don't change the opacity with CSS; refer to utility classes defined in the global style sheet like `muted`.
    - Gaps, padding, margins, should almost always, with extremely few exceptions, be defined with tailwind utility classes like `gap-2` and `p-3`
    - Suggest other styling cleanup actions. I want to minimize the styling in components, with the only real styling defined in components being defined at an atomic level and all exceptions approved by me.