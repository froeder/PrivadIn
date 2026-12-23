import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { ChevronRight } from "lucide-react-native";
import type { AppUser, EditionRecord, ShopItem } from "../types";
import { signOutUser } from "../services/authService";
import { getEditionDetails } from "../services/editionService";
import { equipUserItem, listenShopItems, SHOP_CATALOG } from "../services/poopcoinService";
import {
  getScoreNotificationsEnabled,
  setScoreNotificationsEnabled,
} from "../services/pushService";
import { getCurrentAppVersion } from "../services/updateService";
import { useEnvio } from "../hooks/useEnvio";
import { useRecado } from "../hooks/useRecado";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../theme";
import { formatCurrency } from "../utils/currency";
import { normalizeWonEditions } from "../utils/editions";
import { mensagemDe } from "../utils/erros";
import { horariosDe } from "../utils/jornada";
import { estaEmUso, itensDaPessoa } from "../utils/loja";
import { loucaDe } from "../utils/loucas";
import { EditionDetailsModal } from "../components/EditionDetailsModal";
import UserProfileModal from "../components/UserProfileModal";
import {
  Convidar,
  Cracha,
  Edicoes,
  Identidade,
  Jornada,
  LUZES,
  MeusItens,
  Pagina,
  Preferencias,
  Salario,
  Seguranca,
  Sobre,
} from "../components/perfil";
import {
  Aviso,
  Botao,
  Cabecalho,
  Ferrolho,
  Folheto,
  Linha,
  MensagemErro,
  Secao,
  Texto,
} from "../components/ui";

interface ProfileScreenProps {
  user: AppUser;
  onRefreshUser: () => void | Promise<void>;
  onNavigateToPoopcoins?: () => void;
  onNavigateToAnalytics?: () => void;
  onNavigateToAdmin?: () => void;
  onOpenYearInReview?: () => void;
}

const AREAS = {
  identidade: "Identidade",
  jornada: "Jornada",
  salario: "Salário",
  itens: "Meus itens",
  convidar: "Convidar colegas",
  preferencias: "Som, luz e idioma",
  seguranca: "Segurança e dados",
  sobre: "Sobre o app",
  edicoes: "Edições vencidas",
};

type Area = keyof typeof AREAS;

export default function ProfileScreen({
  user,
  onRefreshUser,
  onNavigateToPoopcoins,
  onNavigateToAnalytics,
  onNavigateToAdmin,
  onOpenYearInReview,
}: ProfileScreenProps) {
  const { colors, theme } = useTheme();
  const loucaSalva = loucaDe(user.themeColor).valor;

  const [area, setArea] = useState<Area | null>(null);
  const [louca, setLouca] = useState(loucaSalva);
  const [folheto, setFolheto] = useState<"sair" | "descartar" | null>(null);
  const semSalvar = useRef(false);

  const [catalogo, setCatalogo] = useState<ShopItem[]>(SHOP_CATALOG);
  const [trocandoId, setTrocandoId] = useState<string | null>(null);
  // Nulo enquanto a preferência não chega
  const [avisos, setAvisos] = useState<boolean | null>(null);
  const [salvandoAvisos, setSalvandoAvisos] = useState(false);

  const [abrindo, setAbrindo] = useState<number | null>(null);
  const [disputa, setDisputa] = useState<EditionRecord | null>(null);
  const [previa, setPrevia] = useState(false);

  const [atualizando, setAtualizando] = useState(false);
  const [chaveCopiada, setChaveCopiada] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [recado, avisar] = useRecado();
  const saida = useEnvio();

  const parede = loucaDe(area === "identidade" ? louca : loucaSalva).cor;
  const meusItens = useMemo(() => itensDaPessoa(user, catalogo), [user, catalogo]);
  const jornada = horariosDe(user.workSchedule);

  useEffect(() => listenShopItems(setCatalogo), []);

  useEffect(() => {
    let vale = true;
    setAvisos(null);
    getScoreNotificationsEnabled(user.uid)
      .catch((err) => {
        console.warn("Preferência de avisos:", err);
        return true;
      })
      .then((ligado) => {
        if (vale) setAvisos(ligado);
      });
    return () => {
      vale = false;
    };
  }, [user.uid]);

  const abrir = (qual: Area) => {
    semSalvar.current = false;
    setLouca(loucaSalva);
    setFalha(null);
    // O recado da página anterior não vale para esta
    avisar("");
    setArea(qual);
  };

  const sairDaArea = useCallback(() => {
    semSalvar.current = false;
    setFolheto(null);
    setFalha(null);
    setArea(null);
  }, []);

  const voltar = useCallback(() => {
    if (semSalvar.current) setFolheto("descartar");
    else sairDaArea();
  }, [sairDaArea]);

  // Dentro de uma área, o voltar do Android leva ao índice
  const naArea = area !== null;
  useEffect(() => {
    if (!naArea) return;
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      voltar();
      return true;
    });
    return () => inscricao.remove();
  }, [naArea, voltar]);

  const marcarMudanca = useCallback((mudou: boolean) => {
    semSalvar.current = mudou;
  }, []);

  const aoSalvar = (texto: string) => {
    sairDaArea();
    avisar(texto);
    onRefreshUser();
  };

  const atualizar = async () => {
    setAtualizando(true);
    try {
      await onRefreshUser();
    } finally {
      setAtualizando(false);
    }
  };

  const copiarChave = async () => {
    setFalha(null);
    try {
      await Clipboard.setStringAsync(user.uid);
      setChaveCopiada(true);
      setTimeout(() => setChaveCopiada(false), 2500);
    } catch {
      setFalha(`Não deu para copiar. Sua chave é ${user.uid}`);
    }
  };

  const abrirEdicao = async (edicao: number) => {
    setFalha(null);
    setAbrindo(edicao);
    try {
      setDisputa(await getEditionDetails(edicao));
    } catch (err) {
      setFalha(mensagemDe(err, "A disputa não abriu. Confira a conexão e tente de novo."));
    } finally {
      setAbrindo(null);
    }
  };

  const trocarAvisos = async (ligado: boolean) => {
    if (salvandoAvisos) return;
    setFalha(null);
    setAvisos(ligado);
    setSalvandoAvisos(true);
    try {
      await setScoreNotificationsEnabled(user.uid, ligado);
    } catch (err) {
      console.warn("Preferência de avisos:", err);
      setAvisos(!ligado);
      setFalha("A preferência de avisos não mudou. Confira a conexão e tente de novo.");
    } finally {
      setSalvandoAvisos(false);
    }
  };

  const trocarUso = async (item: ShopItem) => {
    const emUso = estaEmUso(user, item);
    setFalha(null);
    setTrocandoId(item.id);
    try {
      await equipUserItem(user.uid, item, !emUso);
      await onRefreshUser();
      avisar(emUso ? `“${item.name}” saiu do perfil.` : `“${item.name}” está no perfil.`);
    } catch (err) {
      setFalha(mensagemDe(err, "Seu perfil não mudou. Confira a conexão e tente de novo."));
    } finally {
      setTrocandoId(null);
    }
  };

  const fecharFolheto = () => {
    if (!saida.ocupado) setFolheto(null);
  };

  const faixa = falha ? (
    <Aviso acao="Fechar" onAcao={() => setFalha(null)}>
      {falha}
    </Aviso>
  ) : recado ? (
    <Aviso tipo="feito">{recado}</Aviso>
  ) : null;

  const conteudoArea = () => {
    const formulario = { user, onMudou: marcarMudanca, onSalvo: aoSalvar };
    switch (area) {
      case "identidade":
        return (
          <Identidade {...formulario} louca={louca} onLouca={setLouca} onFoto={onRefreshUser} />
        );
      case "jornada":
        return <Jornada {...formulario} />;
      case "salario":
        return <Salario {...formulario} />;
      case "itens":
        return (
          <MeusItens
            user={user}
            itens={meusItens}
            trocandoId={trocandoId}
            onTrocar={trocarUso}
            onVerLoja={onNavigateToPoopcoins}
          />
        );
      case "convidar":
        return <Convidar onRecado={avisar} />;
      case "preferencias":
        return <Preferencias />;
      case "seguranca":
        return (
          <Seguranca user={user} onVerHistorico={onNavigateToAnalytics} onRecado={avisar} />
        );
      case "sobre":
        return <Sobre />;
      case "edicoes":
        return (
          <Edicoes
            edicoes={normalizeWonEditions(user.wonEditions).reverse()}
            abrindo={abrindo}
            onAbrir={abrirEdicao}
          />
        );
      default:
        return null;
    }
  };

  const seta = <ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />;
  const entrada = (qual: Area, apoio: string) => (
    <Linha titulo={AREAS[qual]} apoio={apoio} onPress={() => abrir(qual)} fim={seta} />
  );

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <View
        style={estilos.tela}
        // A área cobre o índice: o leitor de tela só deve ver a área
        importantForAccessibility={naArea ? "no-hide-descendants" : "auto"}
        accessibilityElementsHidden={naArea}
        aria-hidden={naArea}
      >
        <View style={{ backgroundColor: colors[parede] }}>
          <Cabecalho titulo="Perfil" semAvatar />
          {naArea ? null : faixa}
        </View>
        <ScrollView
          // Ao puxar, aparece a parede e não um vão branco
          style={{ backgroundColor: colors[parede] }}
          contentContainerStyle={estilos.conteudo}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={atualizar}
              tintColor={colors.tinta}
              colors={[colors.livre]}
            />
          }
        >
          <Cracha
            user={user}
            parede={parede}
            chaveCopiada={chaveCopiada}
            onCopiarChave={copiarChave}
            abrindo={abrindo}
            onAbrirEdicao={abrirEdicao}
            onVerEdicoes={() => abrir("edicoes")}
          />
          <View style={[estilos.chao, { backgroundColor: colors.louca }]}>
            <View style={estilos.folha}>
              {user.role === "admin" && onNavigateToAdmin ? (
                <Linha
                  titulo="Administração"
                  apoio="Rodadas, pessoas e regras"
                  onPress={onNavigateToAdmin}
                  fim={seta}
                />
              ) : null}
              <Linha
                titulo="Ver como os colegas me veem"
                onPress={() => setPrevia(true)}
                fim={seta}
              />
              {entrada("identidade", "Foto, apelido, frase e louça")}
              {entrada(
                "jornada",
                `${jornada.horarioInicioExpediente} às ${jornada.horarioFimExpediente}`
              )}
              {entrada(
                "salario",
                user.hourlyRate ? `${formatCurrency(user.hourlyRate)} por hora` : "Falta preencher"
              )}
              {entrada(
                "itens",
                meusItens.length === 0
                  ? "Nenhum ainda"
                  : `${meusItens.length} ${meusItens.length === 1 ? "item" : "itens"} da Loja`
              )}
              {onOpenYearInReview ? (
                <Linha
                  titulo={`Retrospectiva ${new Date().getFullYear()}`}
                  apoio="Seu ano no trono"
                  onPress={onOpenYearInReview}
                  fim={seta}
                />
              ) : null}
              {entrada("convidar", "Poopcoins para os dois")}

              <Secao titulo="App e conta">
                <Ferrolho
                  titulo="Avisos de pontos"
                  apoio={
                    avisos === null
                      ? "Carregando"
                      : avisos
                        ? "Os colegas sabem quando você pontua, e você sabe quando eles pontuam."
                        : "Ninguém é avisado quando você pontua, e você também não recebe avisos."
                  }
                  ligado={avisos ?? false}
                  desabilitado={avisos === null || salvandoAvisos}
                  onTrocar={trocarAvisos}
                />
                {entrada(
                  "preferencias",
                  `Luz: ${LUZES.find(({ valor }) => valor === theme)?.nome.toLowerCase()}`
                )}
                {entrada("seguranca", "Senha, seus dados e exclusão da conta")}
                {entrada("sobre", `Versão ${getCurrentAppVersion()}`)}
                <Linha
                  titulo="Sair da conta"
                  onPress={() => {
                    saida.setErro(null);
                    setFolheto("sair");
                  }}
                />
              </Secao>
            </View>
          </View>
        </ScrollView>
      </View>

      {area ? (
        <Pagina titulo={AREAS[area]} parede={parede} onVoltar={voltar}>
          {faixa}
          {conteudoArea()}
        </Pagina>
      ) : null}

      <Folheto
        aberto={folheto !== null}
        titulo={folheto === "sair" ? "Sair da conta?" : "Voltar sem salvar?"}
        onFechar={fecharFolheto}
      >
        {folheto === "sair" ? (
          <>
            <Texto>Seus pontos e poopcoins continuam guardados. Para voltar, entre com {user.email}.</Texto>
            {saida.erro ? <MensagemErro>{saida.erro}</MensagemErro> : null}
            <Botao
              ocupado={saida.ocupado}
              onPress={() =>
                saida.enviar(signOutUser, "Não deu para sair. Confira a conexão e tente de novo.")
              }
            >
              {saida.ocupado ? "Saindo" : "Sair da conta"}
            </Botao>
            <Botao tipo="contorno" desabilitado={saida.ocupado} onPress={fecharFolheto}>
              Cancelar
            </Botao>
          </>
        ) : null}
        {folheto === "descartar" ? (
          <>
            <Texto>O que você mudou nesta página ainda não foi salvo.</Texto>
            <Botao onPress={fecharFolheto}>Continuar editando</Botao>
            <Botao tipo="perigo" onPress={sairDaArea}>
              Descartar mudanças
            </Botao>
          </>
        ) : null}
      </Folheto>

      <UserProfileModal
        visible={previa}
        userId={user.uid}
        currentUserId={user.uid}
        onClose={() => setPrevia(false)}
      />
      <EditionDetailsModal
        visible={disputa !== null}
        editionRecord={disputa}
        currentUserUid={user.uid}
        onClose={() => setDisputa(null)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  conteudo: { flexGrow: 1 },
  chao: { flexGrow: 1 },
  folha: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingBottom: ESPACO.p32,
  },
});
