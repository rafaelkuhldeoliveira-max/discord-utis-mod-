/* SPDX-License-Identifier: GPL-3.0-or-later */
import { getStore } from "@plugins/common";
import { openSafeLink } from "@lib/utils/externalLinks";
import { Stack, TableRow, TableRowGroup } from "@metro/common/components";
import { useEdgeInsets } from "@ui/insets";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";

type Quest = { id: string; name: string; detail: string; status: string };
type Snapshot = { quests: Quest[]; available: boolean };

function readQuests(): Snapshot {
    try {
        const store = getStore("QuestStore");
        // Read only from Discord's existing local state; never modify or submit progress.
        const raw = typeof store?.getQuests === "function" ? store.getQuests()
            : typeof store?.getAllQuests === "function" ? store.getAllQuests() : store?.quests;
        if (!raw || typeof raw !== "object") return { quests: [], available: false };
        const entries: unknown[] = Array.isArray(raw) ? raw : raw instanceof Map ? Array.from(raw.values()) : Object.values(raw);
        const quests: Quest[] = [];
        for (const item of entries) {
            if (!item || typeof item !== "object") continue;
            const q = item as any;
            const cfg = q.config;
            if (!cfg || typeof q.id !== "string") continue;
            const name = cfg.messages?.questName ?? cfg.messages?.quest_name ?? cfg.name;
            const status = q.userStatus ?? q.user_status ?? {};
            const reward = cfg.rewardsConfig?.rewards ?? cfg.rewards_config?.rewards;
            const orb = Array.isArray(reward) ? reward.find((x: any) => x?.type === 4) : undefined;
            const count = orb?.orbQuantity ?? orb?.orb_quantity;
            const tasks = cfg.taskConfigV2?.tasks ?? cfg.task_config_v2?.tasks ?? cfg.taskConfig?.tasks ?? cfg.task_config?.tasks ?? {};
            const progress = status.progress ?? {};
            const tracked = Object.entries(progress).flatMap(([key, value]: [string, any]) => {
                const target = tasks[key]?.target;
                const current = value?.value;
                return typeof current === "number" && Number.isFinite(current) && typeof target === "number" && Number.isFinite(target) && target > 0
                    ? [Math.floor(Math.max(0, Math.min(current, target))) + " / " + target + " s"] : [];
            });
            const detail = [typeof count === "number" && Number.isFinite(count) ? count + " Orbs" : "Recompensa no Discord", ...tracked].join(" • ");
            quests.push({ id: q.id, name: typeof name === "string" ? name : "Missão", detail,
                status: status.claimedAt || status.claimed_at ? "Recompensa coletada" : status.completedAt || status.completed_at ? "Concluída"
                    : status.enrolledAt || status.enrolled_at ? "Em andamento" : "Consultar disponibilidade" });
        }
        return { quests, available: true };
    } catch {
        return { quests: [], available: false };
    }
}

export default function Orbs() {
    const { bottom } = useEdgeInsets();
    const [snapshot, setSnapshot] = useState<Snapshot>(readQuests);
    useEffect(() => {
        const store = getStore("QuestStore");
        const refresh = () => setSnapshot(readQuests());
        if (typeof store?.addChangeListener !== "function" || typeof store?.removeChangeListener !== "function") return;
        store.addChangeListener(refresh);
        return () => { store.removeChangeListener(refresh); };
    }, []);
    return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 38 + bottom }}>
        <Stack style={{ paddingVertical: 24, paddingHorizontal: 12 }} spacing={24}>
            <TableRowGroup title="Oráculo X • Missões e Orbs">
                <TableRow label="Progresso real" subLabel="Somente leitura do estado das missões do Discord." />
                <TableRow label="Atualizar painel" subLabel="Consultar os dados disponíveis no aplicativo." arrow onPress={() => setSnapshot(readQuests())} />
                <TableRow label="Abrir missões oficiais" subLabel="Aceitar missões, concluir atividades e coletar recompensas." arrow onPress={() => void openSafeLink("https://discord.com/quests")} />
            </TableRowGroup>
            <TableRowGroup title="Missões">
                {!snapshot.available || !snapshot.quests.length
                    ? <TableRow label="Nenhuma missão visível" subLabel="Abra as missões oficiais. Verifique se Questify não está ocultando as missões." />
                    : snapshot.quests.map(q => <TableRow key={q.id} label={q.name} subLabel={q.status + " • " + q.detail} />)}
            </TableRowGroup>
            <TableRowGroup title="Recompensas">
                <TableRow label="Consultar saldo e resgatar Orbs" subLabel="Use o Discord para verificar seu saldo e resgatar recompensas." arrow onPress={() => void openSafeLink("https://discord.com/quests")} />
            </TableRowGroup>
        </Stack>
    </ScrollView>;
}
