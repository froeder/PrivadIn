import React, { useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import type { AppUser, PoopLog } from "../types";
import { deleteUserPoopLog, editUserPoopLog, getUserAllLogs } from "../services/poopService";
import { useShell } from "../contexts/ShellContext";
import { useRecado } from "../hooks/useRecado";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../theme";
import { getUserHourlyRate } from "../utils/analytics";
import { formatCurrency } from "../utils/currency";
import { mensagemDe } from "../utils/erros";
import { formatarDuracao } from "../utils/format";
import {
  Conquistas,
  Corrigir,
  Detalhes,
  Excluir,
  Horas,
  Numeros,
  Sessoes,
} from "../components/historico";
import { Aviso, Botao, Cabecalho, Carregando, Folheto, Seletor, Vazio } from "../components/ui";

interface AnalyticsScreenProps {
  user: AppUser;
  onRefreshUser?: () => void;
  initialMode?: Modo;
}

type Modo = "metrics" | "history";

interface Painel {
  etapa: "detalhes" | "corrigir" | "excluir";
  log: PoopLog;
  numero: number;
}

export default function AnalyticsScreen({
  user,
  onRefreshUser,
  initialMode = "metrics",
}: AnalyticsScreenProps) {
  const { colors } = useTheme();
  const { irPara } = useShell();
  const [modo, setModo] = useState<Modo>(initialMode);
  // Indefinido enquanto não chega; nulo quando falhou
  const [logs, setLogs] = useState<PoopLog[] | null | undefined>(undefined);
  const [atualizando, setAtualizando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [recado, avisar] = useRecado();

  const [painel, setPainel] = useState<Painel | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const valorPorHora = useMemo(() => getUserHourlyRate(user), [user]);

  useEffect(() => setModo(initialMode), [initialMode]);

  const carregar = async () => {
    let falhou = false;
    const lista = await getUserAllLogs(user.uid, () => {
      falhou = true;
    });
    if (!falhou) {
      setLogs(lista);
      setFalha(null);
      return;
    }
    // O que já estava na tela continua valendo
    setLogs((antes) => antes ?? null);
    setFalha("O histórico não atualizou. Confira a conexão.");
  };

  useEffect(() => {
    setLogs(undefined);
    carregar();
  }, [user.uid]);

  const atualizar = async () => {
    setAtualizando(true);
    try {
      await Promise.all([carregar(), onRefreshUser?.()]);
    } finally {
      setAtualizando(false);
    }
  };

  const tentarDeNovo = () => {
    setFalha(null);
    if (!logs) setLogs(undefined);
    carregar();
  };

  const irParaEtapa = (etapa: Painel["etapa"]) => {
    setErro(null);
    setPainel((atual) => (atual ? { ...atual, etapa } : null));
  };

  const fecharPainel = () => {
    if (!ocupado) setPainel(null);
  };

  const corrigir = async (correcao: { durationSeconds: number; note: string }) => {
    if (!painel || ocupado) return;
    setErro(null);
    setOcupado(true);
    try {
      const { updatedLog } = await editUserPoopLog(user, painel.log, correcao);
      setLogs((antes) => antes?.map((log) => (log.id === updatedLog.id ? updatedLog : log)));
      setPainel(null);
      avisar(
        `Sessão ${painel.numero} corrigida: ${formatarDuracao(updatedLog.durationSeconds, true)}, ${formatCurrency(updatedLog.earnedAmount ?? 0)}.`
      );
      onRefreshUser?.();
    } catch (err) {
      setErro(mensagemDe(err, "A correção não foi salva. Confira a conexão e tente de novo."));
    } finally {
      setOcupado(false);
    }
  };

  const excluir = async () => {
    if (!painel || ocupado) return;
    setErro(null);
    setOcupado(true);
    try {
      await deleteUserPoopLog(user, painel.log);
      setLogs((antes) => antes?.filter((log) => log.id !== painel.log.id));
      setPainel(null);
      avisar(`Sessão ${painel.numero} excluída.`);
      onRefreshUser?.();
    } catch (err) {
      setErro(mensagemDe(err, "A sessão continua no histórico. Confira a conexão e tente de novo."));
    } finally {
      setOcupado(false);
    }
  };

  const conteudo = () => {
    if (logs === undefined) return <Carregando linhas={5} />;
    if (logs === null) {
      return (
        <Vazio titulo="O histórico não carregou" texto="Confira a conexão e tente de novo.">
          <Botao onPress={tentarDeNovo}>Tentar de novo</Botao>
        </Vazio>
      );
    }
    if (modo === "history") {
      return (
        <Sessoes
          logs={logs}
          valorPorHora={valorPorHora}
          onAbrir={(log, numero) => {
            setErro(null);
            setPainel({ etapa: "detalhes", log, numero });
          }}
          onRegistrar={() => irPara("timer")}
        />
      );
    }
    return (
      <>
        <Numeros user={user} logs={logs} valorPorHora={valorPorHora} />
        <Conquistas user={user} logs={logs} />
      </>
    );
  };

  const conteudoPainel = () => {
    if (!painel) return null;
    const { etapa, log } = painel;
    if (etapa === "corrigir") {
      return (
        <Corrigir
          user={user}
          log={log}
          valorPorHora={valorPorHora}
          ocupado={ocupado}
          erro={erro}
          onSalvar={corrigir}
          onCancelar={() => irParaEtapa("detalhes")}
        />
      );
    }
    if (etapa === "excluir") {
      return (
        <Excluir
          user={user}
          log={log}
          valorPorHora={valorPorHora}
          ocupado={ocupado}
          erro={erro}
          onExcluir={excluir}
          onCancelar={() => irParaEtapa("detalhes")}
        />
      );
    }
    return (
      <Detalhes
        log={log}
        valorPorHora={valorPorHora}
        onCorrigir={() => irParaEtapa("corrigir")}
        onExcluir={() => irParaEtapa("excluir")}
      />
    );
  };

  const tituloPainel = !painel
    ? ""
    : painel.etapa === "corrigir"
      ? `Corrigir a sessão ${painel.numero}`
      : painel.etapa === "excluir"
        ? `Excluir a sessão ${painel.numero}?`
        : `Sessão ${painel.numero}`;

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <View style={{ backgroundColor: colors.lilas }}>
        <Cabecalho titulo="Histórico" />
        {recado ? <Aviso tipo="feito">{recado}</Aviso> : null}
        {falha && logs ? <Aviso onAcao={tentarDeNovo}>{falha}</Aviso> : null}
        <View style={estilos.seletor}>
          <Seletor
            naParede
            opcoes={[
              { valor: "metrics", nome: "Números" },
              { valor: "history", nome: logs?.length ? `Sessões (${logs.length})` : "Sessões" },
            ]}
            atual={modo}
            onTrocar={setModo}
          />
        </View>
      </View>

      <ScrollView
        // Cada lado começa do começo
        key={modo}
        // Ao puxar, aparece a parede e não um vão branco
        style={{ backgroundColor: colors.lilas }}
        contentContainerStyle={[estilos.conteudo, { backgroundColor: colors.louca }]}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={colors.tinta}
            colors={[colors.livre]}
          />
        }
      >
        {logs && modo === "metrics" ? (
          <Horas logs={logs} onRegistrar={() => irPara("timer")} />
        ) : null}
        <View style={estilos.folha}>{conteudo()}</View>
      </ScrollView>

      <Folheto aberto={painel !== null} titulo={tituloPainel} onFechar={fecharPainel}>
        {conteudoPainel()}
      </Folheto>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  seletor: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p16,
    paddingTop: ESPACO.p4,
    paddingBottom: ESPACO.p12,
  },
  conteudo: { flexGrow: 1 },
  folha: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingBottom: ESPACO.p20,
  },
});
