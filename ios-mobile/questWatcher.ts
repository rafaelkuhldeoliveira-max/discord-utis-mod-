/* SPDX-License-Identifier: GPL-3.0-or-later */
// A failed/late QuestStore must not break the settings screen.
// Timers are scoped to the mounted panel and never write quest state.
export function watchQuests(getStore: () => any, refresh: () => void, interval = 15000): () => void {
    let active = true;
    let attached: any;
    const update = () => { if (active) { try { refresh(); } catch {} } };
    const detach = () => {
        const previous = attached;
        attached = undefined;
        try { previous?.removeChangeListener?.(update); } catch {}
    };
    const tick = () => {
        if (!active) return;
        try {
            const store = getStore();
            if (store !== attached) {
                detach();
                if (typeof store?.addChangeListener === "function" && typeof store?.removeChangeListener === "function") {
                    try { store.addChangeListener(update); attached = store; }
                    catch { try { store.removeChangeListener(update); } catch {} }
                }
            }
        } catch { detach(); }
        update();
    };
    tick();
    const timer = setInterval(tick, interval);
    return () => { if (!active) return; active = false; clearInterval(timer); detach(); };
}
