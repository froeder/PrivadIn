import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import { Search, Share, X } from "lucide-react-native";
import type { AppSettings, AppUser } from "../types";
import { getLeaderboard } from "../services/poopService";
import { fetchAppSettings } from "../services/authService";
import { useShell } from "../contexts/ShellContext";
import { useTheme } from "../hooks/useTheme";
import { ESPACO } from "../theme";
import { montarPlacar, prazoDaRodada, type ModoRanking } from "../utils/placar";
import { compartilharRanking } from "../utils/compartilhar";
import { Classificacao, TopoRanking, resumoDaTurma } from "../components/ranking";
import { alturaDoRanking, ForaDaTela, ImagemRanking } from "../components/imagens";
import TransferPoopcoinsModal from "../components/TransferPoopcoinsModal";
import UserProfileModal from "../components/UserProfileModal";
import { Abas, Aviso, Botao, BotaoIcone, Campo, Texto, Vazio, type Opcao } from "../components/ui";

interface RankingScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
}

const SEMANA: Opcao<ModoRanking> = { valor: "weekly", nome: "Semana" };
const GERAL: Opcao<ModoRanking> = { valor: "overall", nome: "Geral" };

export default function RankingScreen({ user, onRefreshUser }: RankingScreenProps) {
  const { colors } = useTheme();
  const { edicao } = useShell();
  const [mode, setMode] = useState<ModoRanking>("weekly");
  const [leaders, setLeaders] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);

  // Nulo com a busca fechada
  const [busca, setBusca] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [tipRecipientUser, setTipRecipientUser] = useState<AppUser | null>(null);
  const [sharing, setSharing] = useState(false);
  const [falhaNoEnvio, setFalhaNoEnvio] = useState(false);
  const imagem = useRef<ViewInstance>(null);
  const { colocados } = montarPlacar(leaders, mode);

  const geralVisivel = appSettings?.overallRankingVisible !== false;

  useEffect(() => {
    fetchAppSettings()
      .then((settings) => {
        setAppSettings(settings);
        if (settings?.overallRankingVisible === false) setMode("weekly");
      })
      .catch(console.warn);
  }, []);

  const ultimoPedido = useRef(0);

  const fetchLeaders = useCallback(async () => {
    const pedido = ++ultimoPedido.current;
    const lista = await getLeaderboard(mode);
    // Trocar de período no meio da busca descarta a resposta antiga
    if (pedido !== ultimoPedido.current) return;
    // Quem está vendo a tela já conta como competidor: lista vazia é falha de rede
    setFalhou(lista.length === 0);
    if (lista.length > 0) setLeaders(lista);
    setLoading(false);
    setRefreshing(false);
  }, [mode]);

  useEffect(() => {
    setLoading(true);
    setLeaders([]);
    fetchLeaders();
  }, [fetchLeaders]);

  const handleShareRanking = async () => {
    if (sharing || leaders.length === 0) return;
    setSharing(true);
    setFalhaNoEnvio(false);
    try {
      await compartilharRanking(imagem, {
        colocados,
        modo: mode,
        edicao,
        uidAtual: user.uid,
        comunicado: appSettings?.competitionAnnouncement,
      });
    } catch (err) {
      console.error("Erro ao compartilhar ranking:", err);
      setFalhaNoEnvio(true);
    } finally {
      setSharing(false);
    }
  };

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <ForaDaTela ref={imagem} altura={alturaDoRanking(colocados.length)}>
        <ImagemRanking colocados={colocados} modo={mode} edicao={edicao} uidAtual={user.uid} />
      </ForaDaTela>
      <TopoRanking
        atual="ranking"
        aviso={
          falhou && leaders.length > 0 ? (
            <Aviso onAcao={fetchLeaders}>Não foi possível atualizar o ranking.</Aviso>
          ) : falhaNoEnvio ? (
            <Aviso onAcao={handleShareRanking}>Não foi possível abrir o compartilhamento.</Aviso>
          ) : null
        }
        acoes={
          <>
            <BotaoIcone
              rotulo={busca === null ? "Buscar colega" : "Fechar busca"}
              onPress={() => setBusca((antes) => (antes === null ? "" : null))}
            >
              {busca === null ? (
                <Search size={23} color={colors.tinta} strokeWidth={2.25} />
              ) : (
                <X size={24} color={colors.tinta} strokeWidth={2.25} />
              )}
            </BotaoIcone>
            <BotaoIcone
              rotulo="Compartilhar ranking"
              onPress={handleShareRanking}
              desabilitado={sharing || leaders.length === 0}
            >
              <Share size={22} color={colors.tinta} strokeWidth={2.25} />
            </BotaoIcone>
          </>
        }
      >
        {busca !== null ? (
          <Campo
            rotulo="Buscar colega"
            rotuloOculto
            value={busca}
            onChangeText={setBusca}
            placeholder="Nome ou apelido"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            returnKeyType="search"
          />
        ) : null}
      </TopoRanking>

      <Classificacao
        pessoas={leaders}
        modo={mode}
        uidAtual={user.uid}
        pontosPorRegistro={appSettings?.pointsPerLog ?? 2000}
        carregando={loading}
        atualizando={refreshing}
        onAtualizar={() => {
          setRefreshing(true);
          fetchLeaders();
        }}
        onAbrir={(pessoa) => setSelectedUserId(pessoa.uid)}
        busca={busca ?? ""}
        topo={
          <Abas
            opcoes={geralVisivel ? [SEMANA, GERAL] : [SEMANA]}
            atual={mode}
            onTrocar={setMode}
            fim={mode === "weekly" ? prazoDaRodada() : "Todas as edições"}
          />
        }
        vazio={
          <Vazio
            titulo="O ranking não carregou"
            texto="Confira a conexão e tente de novo."
          >
            <Botao
              onPress={() => {
                setLoading(true);
                fetchLeaders();
              }}
            >
              Tentar de novo
            </Botao>
          </Vazio>
        }
        rodape={
          leaders.length > 0 ? (
            <Texto cor={colors.tinta2} style={estilos.rodape}>
              {resumoDaTurma(leaders)}
            </Texto>
          ) : null
        }
      />

      <UserProfileModal
        visible={selectedUserId !== null}
        userId={selectedUserId}
        currentUserId={user.uid}
        onClose={() => setSelectedUserId(null)}
        onOpenTransfer={setTipRecipientUser}
      />

      <TransferPoopcoinsModal
        visible={tipRecipientUser !== null}
        currentUser={user}
        initialRecipientUser={tipRecipientUser}
        onClose={() => setTipRecipientUser(null)}
        onSuccess={() => {
          onRefreshUser();
          fetchLeaders();
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  rodape: { paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p20 },
});
