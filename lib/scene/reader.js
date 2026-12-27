import { parseColor } from './tracker.js';
/** Reads what a theme says about the place an element is in: its mode and colours. */
export function createReader() {
    const isDarkOutside = matchMedia('(prefers-color-scheme: dark)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let tokens = new Map();
    return {
        read(el) {
            // A custom property comes back as written, `light-dark()` and all, so a
            // colour has to pass through a real one to be resolved.
            const token = (name) => {
                let color = tokens.get(name);
                if (!color) {
                    const before = el.style.columnRuleColor;
                    el.style.columnRuleColor = `var(${name})`;
                    color = parseColor(getComputedStyle(el).columnRuleColor);
                    el.style.columnRuleColor = before;
                    tokens.set(name, color);
                }
                return color;
            };
            const { colorScheme } = getComputedStyle(el);
            return {
                isDark: colorScheme.includes('dark') && !(colorScheme.includes('light') && !isDarkOutside.matches),
                reducesMotion: motion.matches,
                ground: token('--color-background-body'),
                token,
            };
        },
        /** For a change of theme or mode. */
        forget() {
            tokens = new Map();
        },
    };
}
