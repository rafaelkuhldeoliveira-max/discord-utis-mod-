/* SPDX-License-Identifier: GPL-3.0-or-later */
export type Mission = { id: string; name: string; reward: string; orbs: boolean; state: "available" | "active" | "completed" | "claimed" | "expired"; tasks: string[]; deadline: string };
const timed: Record<string,string> = { WATCH_VIDEO: "Assistir ao vídeo", WATCH_VIDEO_ON_MOBILE: "Assistir no celular", PLAY_ON_DESKTOP: "Jogar no computador", PLAY_ON_DESKTOP_V2: "Jogar no computador", STREAM_ON_DESKTOP: "Transmitir no computador", PLAY_ACTIVITY: "Participar de atividade", PLAY_ON_MOBILE: "Jogar no celular" };
export function duration(seconds: number): string {
    const n = Math.max(0, Math.ceil(seconds));
    const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60;
    return h ? h + "h " + m + "min" : m ? m + "min " + s + "s" : s + "s";
}
export function missionsFrom(raw: unknown, now = Date.now()): Mission[] {
    if (!raw || typeof raw !== "object") return [];
    const entries: unknown[] = Array.isArray(raw) ? raw : raw instanceof Map ? Array.from(raw.values()) : Object.values(raw);
    const result = new Map<string,Mission>();
    for (const item of entries) {
        if (!item || typeof item !== "object") continue;
        try {
        const q = item as any;
        if (typeof q.id !== "string" || !q.config) continue;
        const c = q.config, u = q.userStatus ?? q.user_status ?? {};
        const rewards = c.rewardsConfig?.rewards ?? c.rewards_config?.rewards;
        const orb = Array.isArray(rewards) ? rewards.find((x: any) => x?.type === 4) : undefined;
        const count = orb?.orbQuantity ?? orb?.orb_quantity;
        const expiry = c.expiresAt ?? c.expires_at;
        const deadline = typeof expiry === "string" ? Date.parse(expiry) : NaN;
        const state = u.claimedAt || u.claimed_at ? "claimed" : u.completedAt || u.completed_at ? "completed"
            : Number.isFinite(deadline) && deadline <= now ? "expired" : u.enrolledAt || u.enrolled_at ? "active" : "available";
        const tasks = c.taskConfigV2?.tasks ?? c.task_config_v2?.tasks ?? c.taskConfig?.tasks ?? c.task_config?.tasks ?? {};
        const progress = u.progress ?? {};
        const taskRows = Object.entries(tasks).map(([key, item]) => {
            const target = (item as any)?.target, observed = progress[key]?.value;
            const known = Object.prototype.hasOwnProperty.call(timed, key);
            const title = known ? timed[key] : "Atividade " + key;
            if (typeof target !== "number" || !Number.isFinite(target) || target <= 0 || typeof observed !== "number" || !Number.isFinite(observed)) return title + " • progresso não informado";
            const current = Math.max(0, Math.min(observed, target));
            if (!known) return title + " • " + Math.floor(current) + "/" + target + " unidades";
            return title + " • " + Math.floor(current / target * 100) + "% • faltam " + duration(target - current) + " de atividade registrada";
        });
        const name = c.messages?.questName ?? c.messages?.quest_name ?? c.name;
        result.set(q.id, { id: q.id, name: typeof name === "string" ? name : "Missão", reward: orb ? typeof count === "number" && Number.isFinite(count) && count >= 0 ? count + " Orbs" : "Orbs (quantidade indisponível)" : "Outra recompensa", orbs: !!orb, state, tasks: taskRows, deadline: Number.isFinite(deadline) ? deadline > now ? "Prazo restante: " + duration((deadline - now)/1000) : "Prazo encerrado" : "Prazo não informado" });
        } catch { /* A malformed quest must not discard the rest of the catalog. */ }
    }
    return Array.from(result.values());
}
