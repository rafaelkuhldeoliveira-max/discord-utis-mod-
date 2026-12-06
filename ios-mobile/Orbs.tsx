/* SPDX-License-Identifier: GPL-3.0-or-later */
import { getStore } from "@plugins/common";
import { openSafeLink } from "@lib/utils/externalLinks";
import { settings } from "@lib/api/settings";
import { isSafeMode } from "@core/debug/safeMode";
import ErrorBoundary from "@lib/ui/components/ErrorBoundary";
import { showToast } from "@lib/ui/toasts";
import { Stack, TableRow, TableRowGroup } from "@metro/common/components";
import { useEdgeInsets } from "@ui/insets";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { missionsFrom, type Mission } from "./missionModel";
import { watchQuests } from "./questWatcher";
type Snapshot = { quests: Mission[]; available: boolean };
type Filter = "all" | "orbs" | "active" | "completed";
const labels = { available: "Disponível", active: "Em andamento", completed: "Concluída", claimed: "Recompensa coletada", expired: "Prazo encerrado" };
const openQuests = () => { void openSafeLink("https://discord.com/quests").catch(() => {
    try { showToast("Não foi possível abrir as missões oficiais."); } catch {}
}); };
function readQuests(): Snapshot {
    try {
        const store = getStore("QuestStore");
        const raw = typeof store?.getQuests === "function" ? store.getQuests() : typeof store?.getAllQuests === "function" ? store.getAllQuests() : store?.quests;
        return { quests: missionsFrom(raw), available: !!raw && typeof raw === "object" };
    } catch { return { quests: [], available: false }; }
}
export default function Orbs() { return <ErrorBoundary><OrbsPage /></ErrorBoundary>; }
function OrbsPage() {
    const { bottom } = useEdgeInsets();
    const safe = isSafeMode();
    const [installed, setInstalled] = useState(() => { try { return settings.oraculoOrbsInstalled === true; } catch { return false; } });
    const [filter, setFilter] = useState<Filter>("all");
    const [snapshot, setSnapshot] = useState<Snapshot>({ quests: [], available: false });
    useEffect(() => {
        if (!installed || safe) return;
        return watchQuests(() => getStore("QuestStore"), () => setSnapshot(readQuests()));
    }, [installed, safe]);
    const activate = (value: boolean) => {
        if (safe) return;
        try { settings.oraculoOrbsInstalled = value; setInstalled(value); }
        catch { try { showToast("Não foi possível salvar a configuração do módulo."); } catch {} return; }
        if (!value) setSnapshot({quests: [], available: false});
    };
    const visible = snapshot.quests.filter(q => filter === "all" || filter === "orbs" && q.orbs || filter === "active" && q.state === "active" || filter === "completed" && (q.state === "completed" || q.state === "claimed"));
    if (safe) return <ScrollView contentContainerStyle={{ padding: 16 }}><TableRowGroup title="Modo seguro"><TableRow label="Painel de Orbs pausado" subLabel="Saia do modo seguro nas configurações gerais para reativar." /></TableRowGroup></ScrollView>;
    return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 38 + bottom }}>
        <Stack style={{ paddingVertical: 24, paddingHorizontal: 12 }} spacing={24}>
            <TableRowGroup title="Oráculo X • Instalação de Orbs">
                <TableRow label="Etapa 1 — Endcord Mod" subLabel="Base mobile instalada." />
                <TableRow label="Etapa 2 — Painel de Missões e Orbs" subLabel={installed ? "Módulo local ativado" : "Módulo incluído no pacote assinado; ativação separada."} />
                <TableRow arrow label={installed ? "Desativar módulo de Orbs" : "Instalar / ativar painel de Orbs"} onPress={() => activate(!installed)} />
            </TableRowGroup>
            {installed && <>
                <TableRowGroup title="Missões e Orbs">
                    <TableRow label="Progresso real" subLabel="Leitura do estado das missões. O tempo de atividade só muda conforme os dados do Discord." />
                    <TableRow arrow label="Atualizar painel" onPress={() => setSnapshot(readQuests())} />
                    <TableRow arrow label="Abrir missões oficiais" subLabel="Aceitar, realizar atividades e coletar recompensas." onPress={openQuests} />
                </TableRowGroup>
                <TableRowGroup title="Filtros">
                    {([["all","Todas"],["orbs","Recompensas em Orbs"],["active","Em andamento"],["completed","Concluídas"]] as [Filter,string][]).map(([key,label]) =>
                        <TableRow key={key} label={label} subLabel={filter === key ? "Selecionado" : undefined} onPress={() => setFilter(key)} />)}
                </TableRowGroup>
                <TableRowGroup title={"Missões (" + visible.length + ")"}>
                    {!visible.length && <TableRow label={snapshot.available ? "Nenhuma missão neste filtro" : "Missões indisponíveis"} subLabel="Abra as missões oficiais e verifique se Questify não está ocultando o catálogo." />}
                    {visible.map(q => <TableRow key={q.id} label={q.name} subLabel={[labels[q.state],q.reward,q.deadline,...q.tasks].join("\n")} arrow onPress={openQuests} />)}
                </TableRowGroup>
                <TableRowGroup title="Recompensas">
                    <TableRow arrow label="Consultar saldo e resgatar Orbs" onPress={openQuests} />
                </TableRowGroup>
            </>}
        </Stack>
    </ScrollView>;
}
