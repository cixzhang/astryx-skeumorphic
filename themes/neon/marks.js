// Written by scripts/build-icons.mjs. Do not edit by hand.
const mask = image => ({backgroundColor: 'currentColor', maskImage: image, maskSize: '100% 100%', maskRepeat: 'no-repeat', boxShadow: 'none', borderRadius: '0'});

/**
 * Astryx draws these itself, and not from its icons. The shape is laid over
 * its drawing as a mask, and the rest of the drawing takes the same colour.
 */
export const marks = {
  'checkbox-indicator-check': {base: mask("url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill-rule='evenodd' d='m5.13 11.47l4.39 4.38l10.32-11.91l2.42 2.1l-12.58 14.51l-7.94-7.95l2.26-2.26l1.13 1.13z'/%3E%3C/svg%3E\")")},
};
/** For the base of step-indicator. */
export const steps = {
  ':is(:has(circle[r="8"] + path))': {'--color-background-surface': 'currentColor', ...mask("url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='1.6 1.6 20.8 20.8'%3E%3Cpath fill-rule='evenodd' d='m1.7 7.73l0 8.54l6.03 6.03l8.54 0l6.03-6.03l0-8.54l-6.03-6.03l-8.54 0l-6.03 6.03zm2.6 7.46m4.22-3.71l2.12 2.12l5.64-6.43l1.95 1.71l-7.47 8.52l-5-5l1.84-1.84l.92 .92z'/%3E%3C/svg%3E\")")},
  ':is(:has(circle[r="7"] + circle))': mask("url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='1.6 1.6 20.8 20.8'%3E%3Cpath fill-rule='evenodd' d='m1.6 16.31l0-8.62l6.09-6.09l8.62 0l6.09 6.09l0 8.62l-6.09 6.09l-8.62 0l-6.09-6.09zm2.8-7.46l0 6.3l4.45 4.45l6.3 0l4.45-4.45l0-6.3l-4.45-4.45l-6.3 0l-4.45 4.45zm7.6-1.05l1.6 .3l1.37 .93l.93 1.37l.3 1.6l-.3 1.6l-.93 1.37l-1.37 .93l-1.6 .3l-1.6-.3l-1.37-.93l-.93-1.37l-.3-1.6l.3-1.6l.93-1.37l1.37-.93z'/%3E%3C/svg%3E\")"),
};
