/**
 * Follows every finger, and the mouse, over the elements that `find` names, and
 * tells of each line they draw. One that starts on an element stays with it.
 */
export function followStrokes(on, find, tell, signal) {
    const last = new Map();
    const listen = (target, names, run) => names.forEach(name => target.addEventListener(name, run, { signal, passive: true, capture: true }));
    const move = (who, { clientX, clientY, target }, isHeld) => {
        const from = last.get(who);
        const el = target instanceof Element && target.isConnected ? find(target) : null;
        if (!el) {
            last.delete(who);
            return;
        }
        const box = el.getBoundingClientRect();
        const [x, y] = [clientX - box.left, clientY - box.top];
        last.set(who, { el, x, y });
        if (from?.el === el)
            tell({ el, x0: from.x, y0: from.y, x1: x, y1: y, isHeld });
    };
    // Touch events go on while a finger scrolls. Pointer events stop there.
    listen(on, ['touchstart', 'touchmove'], event => {
        for (const touch of event.changedTouches)
            move(touch.identifier, touch, true);
    });
    listen(window, ['touchend', 'touchcancel'], event => {
        for (const touch of event.changedTouches)
            last.delete(touch.identifier);
    });
    listen(on, ['pointermove'], event => {
        const { pointerType, buttons } = event;
        if (pointerType === 'mouse')
            move('mouse', event, buttons > 0);
    });
    listen(document.documentElement, ['pointerleave'], event => event.target === document.documentElement && last.delete('mouse'));
}
