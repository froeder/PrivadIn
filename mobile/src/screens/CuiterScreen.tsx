import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type FlatListInstance,
} from "react-native";
import type { AppUser, CuiterComment, CuiterPost, CuiterReactionType } from "../types";
import {
  DEFAULT_CUITER_POST_COST,
  createCuiterComment,
  createCuiterPost,
  deleteCuiterComment,
  fetchCuiterPostCost,
  subscribeCuiterFeed,
  syncPostCommentsCount,
  togglePostReaction,
} from "../services/cuiterService";
import { formatPoopcoins } from "../services/poopcoinService";
import { useRecado } from "../hooks/useRecado";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, FONTE } from "../theme";
import { mensagemDe } from "../utils/erros";
import { nomeDe, nomeQuebravel } from "../utils/placar";
import {
  Conversa,
  EIXO_ROLO,
  Escrever,
  MARGEM_PAPEL,
  Post,
  Rolo,
  VISIVEL,
  useLarguraPapel,
  useRolo,
} from "../components/cuiter";
import TransferPoopcoinsModal from "../components/TransferPoopcoinsModal";
import UserAvatar from "../components/UserAvatar";
import UserProfileModal from "../components/UserProfileModal";
import {
  Aviso,
  Botao,
  Cabecalho,
  Carregando,
  Folheto,
  MensagemErro,
  Picote,
  Serrilha,
  Texto,
  Vazio,
} from "../components/ui";

interface CuiterScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
  onNavigateToPoopcoins?: () => void;
}

/** O feed traz no máximo isto */
const TAMANHO_FEED = 50;

type Painel =
  | { tipo: "post" }
  | { tipo: "resposta"; post: CuiterPost; a: CuiterComment | null }
  | { tipo: "apagar"; postId: string; resposta: CuiterComment };

/** Cada conversa guarda o próprio rascunho enquanto a tela está aberta. */
function chaveRascunho(painel: Painel | null): string {
  return painel?.tipo === "resposta" ? (painel.a?.id ?? painel.post.id) : "post";
}

function trocarReacao(post: CuiterPost, uid: string, tipo?: CuiterReactionType): CuiterPost {
  const reactions = { ...(post.reactions ?? {}) };
  if (tipo) reactions[uid] = tipo;
  else delete reactions[uid];
  return { ...post, reactions };
}

export default function CuiterScreen({
  user,
  onRefreshUser,
  onNavigateToPoopcoins,
}: CuiterScreenProps) {
  const { colors } = useTheme();
  const largura = useLarguraPapel();
  const lista = useRef<FlatListInstance>(null);

  // Indefinido enquanto carrega; nulo quando falhou
  const [posts, setPosts] = useState<CuiterPost[] | null | undefined>(undefined);
  const [tentativa, setTentativa] = useState(0);
  const { rolagem, gasto, acaba, aoVer, aoRolar } = useRolo(posts?.length ?? 0);
  const [atualizando, setAtualizando] = useState(false);
  const [custo, setCusto] = useState(DEFAULT_CUITER_POST_COST);

  const [conversa, setConversa] = useState<CuiterPost | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const [erroApagar, setErroApagar] = useState<string | null>(null);

  const [perfilDe, setPerfilDe] = useState<string | null>(null);
  const [gorjetaPara, setGorjetaPara] = useState<AppUser | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [recado, avisar] = useRecado();
  const reagindo = useRef<string | null>(null);

  const saldo = Number(user.poopcoinBalance ?? 0);
  // Se o post sair dos mais recentes com a conversa aberta, fica a última versão
  const aberta = conversa && (posts?.find((post) => post.id === conversa.id) ?? conversa);

  useEffect(() => {
    fetchCuiterPostCost().then(setCusto);
  }, []);

  useEffect(() => {
    setPosts(undefined);
    return subscribeCuiterFeed(setPosts, () => setPosts(null));
  }, [tentativa]);

  // Posts antigos não têm o total de respostas gravado
  const conferidos = useRef<Set<string>>(new Set());
  useEffect(() => {
    posts?.forEach((post) => {
      if (Number(post.commentsCount || 0) > 0 || conferidos.current.has(post.id)) return;
      conferidos.current.add(post.id);
      syncPostCommentsCount(post.id);
    });
  }, [posts]);

  // Dentro de uma conversa, o voltar do Android leva ao feed
  const conversaAberta = conversa !== null;
  useEffect(() => {
    if (!conversaAberta) return;
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      setConversa(null);
      return true;
    });
    return () => inscricao.remove();
  }, [conversaAberta]);

  const atualizar = async () => {
    setAtualizando(true);
    onRefreshUser();
    try {
      setCusto(await fetchCuiterPostCost());
    } finally {
      setAtualizando(false);
    }
  };

  const reagir = useCallback(
    async (postId: string, tipo: CuiterReactionType) => {
      if (reagindo.current) return;
      const antes = posts?.find((post) => post.id === postId)?.reactions?.[user.uid];
      const mostrar = (reacao?: CuiterReactionType) =>
        setPosts((atuais) =>
          atuais?.map((post) => (post.id === postId ? trocarReacao(post, user.uid, reacao) : post))
        );

      reagindo.current = postId;
      setFalha(null);
      mostrar(antes === tipo ? undefined : tipo);
      try {
        await togglePostReaction(postId, user.uid, tipo);
      } catch (err) {
        console.error("Erro ao reagir ao post:", err);
        mostrar(antes);
        setFalha("Sua reação não foi salva. Confira a conexão.");
      } finally {
        reagindo.current = null;
      }
    },
    [posts, user.uid]
  );

  const fecharPainel = () => {
    if (!ocupado) setPainel(null);
  };

  const enviar = async (texto: string) => {
    if (painel?.tipo === "resposta") {
      const { post, a } = painel;
      await createCuiterComment(
        post.id,
        user,
        texto,
        a ? { commentId: a.id, userName: a.userName } : null
      );
      avisar("Resposta enviada.");
    } else {
      await createCuiterPost(user, texto);
      avisar("Seu post está no ar.");
      lista.current?.scrollToOffset({ offset: 0, animated: true });
    }
    setRascunhos((antes) => ({ ...antes, [chaveRascunho(painel)]: "" }));
    setPainel(null);
    onRefreshUser();
  };

  const apagar = async () => {
    if (painel?.tipo !== "apagar") return;
    setErroApagar(null);
    setOcupado(true);
    try {
      await deleteCuiterComment(painel.postId, painel.resposta.id);
      setPainel(null);
      avisar("Resposta apagada.");
    } catch (err) {
      setErroApagar(mensagemDe(err, "A resposta continua lá. Confira a conexão e tente de novo."));
    } finally {
      setOcupado(false);
    }
  };

  const aviso = falha ? (
    <Aviso acao="Fechar" onAcao={() => setFalha(null)}>
      {falha}
    </Aviso>
  ) : recado ? (
    <Aviso tipo="feito">{recado}</Aviso>
  ) : null;

  const rascunho = rascunhos.post?.trim();
  const preco = `${formatPoopcoins(custo)} PC`;

  const convite = (
    <>
      <Pressable
        onPress={() => setPainel({ tipo: "post" })}
        accessibilityRole="button"
        accessibilityLabel={
          rascunho ? `Continuar o post: ${rascunho}` : `Escrever um post, custa ${preco}`
        }
        style={({ pressed }) => [
          estilos.convite,
          pressed && { backgroundColor: colors.bancada },
        ]}
      >
        <UserAvatar
          name={nomeDe(user)}
          avatar={user.avatar}
          badge={user.equippedBadge}
          size={40}
          borderWidth={0}
          backgroundColor={colors.bancada}
          textColor={colors.tinta}
          fontFamily={FONTE.gabarito800}
        />
        <Texto
          cor={rascunho ? colors.tinta : colors.tinta2}
          numberOfLines={2}
          style={estilos.pergunta}
        >
          {rascunho || "O que você está pensando no trono?"}
        </Texto>
        <Texto forte tabular>
          {preco}
        </Texto>
      </Pressable>
      <Picote cor={colors.rosa} espessura={2.5} />
    </>
  );

  const semPosts = () => {
    if (posts === undefined) return <Carregando linhas={5} />;
    if (posts === null) {
      return (
        <Vazio titulo="O Cuiter não carregou" texto="Confira a conexão e tente de novo.">
          <Botao onPress={() => setTentativa((n) => n + 1)}>Tentar de novo</Botao>
        </Vazio>
      );
    }
    return (
      <Vazio titulo="Silêncio no banheiro" texto="Ninguém postou ainda. O papel está em branco." />
    );
  };

  const conteudoPainel = () => {
    if (!painel) return null;
    if (painel.tipo === "apagar") {
      return (
        <>
          <Texto cor={colors.tinta2}>“{painel.resposta.message}”</Texto>
          <Texto>Ela sai da conversa para todo mundo, e o que custou não volta.</Texto>
          {erroApagar ? <MensagemErro>{erroApagar}</MensagemErro> : null}
          <Botao tipo="perigo" ocupado={ocupado} onPress={apagar}>
            {ocupado ? "Apagando" : "Apagar resposta"}
          </Botao>
          <Botao tipo="contorno" desabilitado={ocupado} onPress={fecharPainel}>
            Cancelar
          </Botao>
        </>
      );
    }
    const chave = chaveRascunho(painel);
    return (
      <Escrever
        key={chave}
        trecho={
          painel.tipo === "resposta" ? (painel.a?.message ?? painel.post.message) : undefined
        }
        texto={rascunhos[chave] ?? ""}
        onMudar={(texto) => setRascunhos((antes) => ({ ...antes, [chave]: texto }))}
        custo={custo}
        saldo={saldo}
        onEnviar={enviar}
        onOcupar={setOcupado}
        onVerMoedas={
          onNavigateToPoopcoins
            ? () => {
                setPainel(null);
                onNavigateToPoopcoins();
              }
            : undefined
        }
      />
    );
  };

  const tituloPainel =
    painel?.tipo === "resposta"
      ? `Responder a ${nomeQuebravel(painel.a?.userName ?? painel.post.userName)}`
      : painel?.tipo === "apagar"
        ? "Apagar esta resposta?"
        : "Novo post";

  return (
    <View style={[estilos.tela, { backgroundColor: colors.rosa }]}>
      <View
        style={estilos.feed}
        // A conversa cobre o feed: o leitor de tela só deve ver a conversa
        importantForAccessibility={aberta ? "no-hide-descendants" : "auto"}
        accessibilityElementsHidden={Boolean(aberta)}
        aria-hidden={Boolean(aberta)}
      >
        <Cabecalho titulo="Cuiter" />
        {aberta ? null : aviso}
        <Rolo rolagem={rolagem} gasto={gasto} />
        <Animated.FlatList
          ref={lista}
          data={posts ?? []}
          keyExtractor={(post: CuiterPost) => post.id}
          style={estilos.feed}
          contentContainerStyle={[
            estilos.papel,
            { width: largura, backgroundColor: colors.louca },
          ]}
          onScroll={aoRolar}
          scrollEventThrottle={16}
          onViewableItemsChanged={aoVer}
          viewabilityConfig={VISIVEL}
          renderItem={({ item }: { item: CuiterPost }) => (
            <Post
              post={item}
              uid={user.uid}
              onAutor={setPerfilDe}
              onReagir={reagir}
              onAbrir={setConversa}
            />
          )}
          ListHeaderComponent={convite}
          ListEmptyComponent={semPosts()}
          ListFooterComponent={
            <>
              {acaba && posts?.length ? (
                <Texto cor={colors.tinta2} style={estilos.limite}>
                  {posts.length >= TAMANHO_FEED
                    ? `Acabou o papel. Estes são os ${TAMANHO_FEED} posts mais recentes.`
                    : "Acabou o papel."}
                </Texto>
              ) : null}
              <View style={[estilos.fim, { backgroundColor: colors.rosa }]}>
                <Serrilha largura={largura} />
              </View>
            </>
          }
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={atualizar}
              progressViewOffset={EIXO_ROLO}
              tintColor={colors.tinta}
              colors={[colors.livre]}
            />
          }
        />
      </View>

      {aberta ? (
        <View style={StyleSheet.absoluteFill}>
          <Conversa
            post={aberta}
            user={user}
            aviso={aviso}
            onVoltar={() => setConversa(null)}
            onAutor={setPerfilDe}
            onReagir={reagir}
            onResponder={(a) => setPainel({ tipo: "resposta", post: aberta, a })}
            onApagar={(resposta) => {
              setErroApagar(null);
              setPainel({ tipo: "apagar", postId: aberta.id, resposta });
            }}
          />
        </View>
      ) : null}

      <Folheto aberto={painel !== null} titulo={tituloPainel} onFechar={fecharPainel}>
        {conteudoPainel()}
      </Folheto>

      <UserProfileModal
        visible={perfilDe !== null}
        userId={perfilDe}
        currentUserId={user.uid}
        onClose={() => setPerfilDe(null)}
        onOpenTransfer={setGorjetaPara}
      />

      <TransferPoopcoinsModal
        visible={gorjetaPara !== null}
        currentUser={user}
        initialRecipientUser={gorjetaPara}
        onClose={() => setGorjetaPara(null)}
        onSuccess={onRefreshUser}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  feed: { flex: 1 },
  convite: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 68,
    paddingHorizontal: MARGEM_PAPEL,
    paddingVertical: ESPACO.p12,
  },
  pergunta: { flex: 1 },
  limite: { padding: MARGEM_PAPEL },
  papel: { alignSelf: "center", paddingTop: EIXO_ROLO },
  // Passa 1 ponto do papel, senão sobra um fio claro em volta da parede
  fim: {
    alignItems: "center",
    marginHorizontal: -1,
    marginBottom: -1,
    paddingBottom: ESPACO.p20,
  },
});
