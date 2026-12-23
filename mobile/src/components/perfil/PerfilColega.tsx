import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useDisputa } from "../../hooks/useDisputa";
import { useTheme } from "../../hooks/useTheme";
import { fetchUserCuiterPosts, fetchUserProfile, formatTimeAgo } from "../../services/cuiterService";
import { formatPoopcoins, listenShopItems, SHOP_CATALOG } from "../../services/poopcoinService";
import { getUserLogs } from "../../services/poopService";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../../theme";
import type { AppUser, CuiterPost, PoopLog, ShopItem, ShopItemCategory } from "../../types";
import { conquistasPublicas } from "../../utils/conquistasPublicas";
import { normalizeWonEditions } from "../../utils/editions";
import { formatNumber, formatarDias, formatarDuracao } from "../../utils/format";
import { foraDoLeitor } from "../../utils/leitor";
import { estaEmUso, itensDaPessoa } from "../../utils/loja";
import { loucaDe } from "../../utils/loucas";
import { duracaoDe, pontosDe, poopcoinsDe, quandoFoi } from "../../utils/sessoes";
import {
  Aviso,
  Botao,
  Cabecalho,
  Carregando,
  Conquista,
  Linha,
  Numero,
  Pagina,
  Picote,
  Secao,
  Seletor,
  Texto,
  Vazio,
  type Opcao,
} from "../ui";
import Cracha, { CrachaVazio } from "./Cracha";
import Disputa from "./Disputa";
import Edicoes from "./Edicoes";

/** Sessões e posts que a tela busca */
const RECENTES = 10;

const TIPO_DE_ITEM: Record<ShopItemCategory, string> = {
  title: "Título",
  badge: "Emblema",
  perk: "Privilégio",
};

type Vista = "conquistas" | "sessoes" | "cuiter";

const VISTAS: Array<Opcao<Vista>> = [
  { valor: "conquistas", nome: "Conquistas" },
  { valor: "sessoes", nome: "Sessões" },
  { valor: "cuiter", nome: "Cuiter" },
];

interface Dados {
  pessoa: AppUser | null;
  perfilFalhou: boolean;
  /** Nulo quando a busca falhou */
  logs: PoopLog[] | null;
  posts: CuiterPost[] | null;
}

async function buscar(uid: string): Promise<Dados> {
  const falhou = { perfil: false, logs: false, posts: false };
  const [pessoa, logs, posts] = await Promise.all([
    fetchUserProfile(uid, () => (falhou.perfil = true)),
    getUserLogs(uid, RECENTES, () => (falhou.logs = true)),
    fetchUserCuiterPosts(uid, RECENTES, () => (falhou.posts = true)),
  ]);
  return {
    pessoa,
    perfilFalhou: falhou.perfil,
    logs: falhou.logs ? null : logs,
    posts: falhou.posts ? null : posts,
  };
}

function NaoCarregou({ titulo, onTentar }: { titulo: string; onTentar: () => void }) {
  return (
    <Vazio titulo={titulo} texto="Confira a conexão e tente de novo.">
      <Botao tipo="contorno" onPress={onTentar}>
        Tentar de novo
      </Botao>
    </Vazio>
  );
}

interface ConquistasProps {
  pessoa: AppUser;
  logs: PoopLog[] | null;
  posts: CuiterPost[] | null;
  itens: ShopItem[];
}

function Conquistas({ pessoa, logs, posts, itens }: ConquistasProps) {
  const { colors } = useTheme();
  const conquistas = conquistasPublicas(pessoa, {
    temSessao: Boolean(logs?.length),
    temPost: Boolean(posts?.length),
  });
  const feitas = conquistas.filter(({ feita }) => feita);
  const sequencia = pessoa.bestStreak || pessoa.currentDailyStreak || 0;
  const vitorias = normalizeWonEditions(pessoa.wonEditions).length;

  return (
    <>
      <View style={estilos.numeros}>
        <View style={estilos.dupla}>
          <Numero valor={formatNumber(pessoa.weeklyPoints ?? 0)} texto="pontos nesta semana" />
          <Numero valor={formatarDias(sequencia)} texto="melhor sequência" />
        </View>
        <View style={estilos.dupla}>
          <Numero valor={formatPoopcoins(pessoa.poopcoinBalance ?? 0)} texto="poopcoins" />
          <Numero
            valor={formatNumber(vitorias)}
            texto={vitorias === 1 ? "edição vencida" : "edições vencidas"}
          />
        </View>
      </View>

      <Secao
        titulo="Conquistas"
        acao={
          <Texto tabular>
            {feitas.length} de {conquistas.length}
          </Texto>
        }
      >
        {[...feitas, ...conquistas.filter(({ feita }) => !feita)].map(
          ({ id, titulo, texto, feita }) => (
            <Conquista key={id} titulo={titulo} texto={texto} feita={feita} />
          )
        )}
      </Secao>

      <Secao
        titulo="Itens da Loja"
        acao={itens.length > 0 ? <Texto tabular>{itens.length}</Texto> : null}
      >
        {itens.length === 0 ? (
          <Texto cor={colors.tinta2} style={estilos.nota}>
            Nenhum item comprado ainda.
          </Texto>
        ) : null}
        {itens.map((item) => (
          <Linha
            key={item.id}
            inicio={
              <View style={[estilos.vitrine, { backgroundColor: colors.caramelo }]}>
                <Texto style={estilos.icone} maxFontSizeMultiplier={1} accessible={false}>
                  {item.icon}
                </Texto>
              </View>
            }
            titulo={item.name}
            apoio={`${TIPO_DE_ITEM[item.category] ?? "Item"}. ${item.perkEffect || item.description}`}
            fim={estaEmUso(pessoa, item) ? <Texto forte>Em uso</Texto> : null}
          />
        ))}
      </Secao>
    </>
  );
}

function Sessoes({ logs }: { logs: PoopLog[] }) {
  const { colors } = useTheme();
  if (logs.length === 0) {
    return <Vazio titulo="Nenhuma sessão" texto="Os registros no trono aparecem aqui." />;
  }
  return (
    <>
      <Texto cor={colors.tinta2} style={estilos.nota}>
        {logs.length === RECENTES ? `As ${RECENTES} mais recentes. ` : ""}
        Observações e valores em reais não aparecem aqui.
      </Texto>
      {logs.map((log, i) => {
        const poopcoins = poopcoinsDe(log);
        return (
          <Linha
            key={log.id ?? String(i)}
            titulo={quandoFoi(log)}
            apoio={`${formatarDuracao(duracaoDe(log), true)} no trono`}
            valor={`+${formatNumber(pontosDe(log))} pts`}
            apoioValor={poopcoins > 0 ? `+${poopcoins} PC` : undefined}
          />
        );
      })}
    </>
  );
}

function Posts({ posts }: { posts: CuiterPost[] }) {
  const { colors } = useTheme();
  if (posts.length === 0) {
    return <Vazio titulo="Nenhum post" texto="O que for publicado no Cuiter aparece aqui." />;
  }
  return (
    <>
      {posts.length === RECENTES ? (
        <Texto cor={colors.tinta2} style={estilos.nota}>
          Os {RECENTES} mais recentes.
        </Texto>
      ) : null}
      {posts.map((post) => {
        const respostas = Number(post.commentsCount || 0);
        return (
          <React.Fragment key={post.id}>
            <View style={estilos.post}>
              <Texto estilo="fala" selectable>
                {post.message}
              </Texto>
              <Texto estilo="apoio" cor={colors.tinta2}>
                {formatTimeAgo(post.createdAt)}
                {respostas > 0 ? `, ${respostas} ${respostas === 1 ? "resposta" : "respostas"}` : ""}
              </Texto>
            </View>
            <Picote cor={colors.rosa} espessura={2.5} />
          </React.Fragment>
        );
      })}
    </>
  );
}

interface PerfilColegaProps {
  uid: string;
  uidAtual: string;
  /** Recebe o que o voltar do Android faz agora: só o Modal escuta esse botão */
  voltar: React.RefObject<() => void>;
  onFechar: () => void;
  onGorjeta?: (pessoa: AppUser) => void;
}

/** O crachá de outra pessoa, na louça dela, e o que ela conquistou, registrou e publicou. */
export default function PerfilColega({
  uid,
  uidAtual,
  voltar,
  onFechar,
  onGorjeta,
}: PerfilColegaProps) {
  const { colors } = useTheme();
  const [dados, setDados] = useState<Dados | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [catalogo, setCatalogo] = useState<ShopItem[]>(SHOP_CATALOG);
  const [vista, setVista] = useState<Vista>("conquistas");
  const [verEdicoes, setVerEdicoes] = useState(false);
  const [chaveCopiada, setChaveCopiada] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const { abrindo, disputa, abrirDisputa, fecharDisputa } = useDisputa(setFalha);

  useEffect(() => listenShopItems(setCatalogo), []);

  useEffect(() => {
    let vale = true;
    setDados(null);
    buscar(uid).then((resposta) => {
      if (vale) setDados(resposta);
    });
    return () => {
      vale = false;
    };
  }, [uid, tentativa]);

  const pessoa = dados?.pessoa;
  const itens = useMemo(() => (pessoa ? itensDaPessoa(pessoa, catalogo) : []), [pessoa, catalogo]);
  const souEu = uid === uidAtual;
  const parede = pessoa ? loucaDe(pessoa.themeColor).cor : "bancada";
  const coberto = verEdicoes || disputa !== null;

  const sairDasEdicoes = () => {
    setFalha(null);
    setVerEdicoes(false);
  };

  useEffect(() => {
    voltar.current = disputa ? fecharDisputa : verEdicoes ? sairDasEdicoes : onFechar;
  });

  const tentarDeNovo = () => setTentativa((n) => n + 1);

  const copiarChave = async () => {
    setFalha(null);
    try {
      await Clipboard.setStringAsync(uid);
      setChaveCopiada(true);
      setTimeout(() => setChaveCopiada(false), 2500);
    } catch {
      setFalha(`Não deu para copiar. A chave é ${uid}`);
    }
  };

  const faixa = falha ? (
    <Aviso acao="Fechar" onAcao={() => setFalha(null)}>
      {falha}
    </Aviso>
  ) : null;

  const conteudo = () => {
    if (!dados) return <Carregando linhas={5} />;
    if (!pessoa) {
      return dados.perfilFalhou ? (
        <NaoCarregou titulo="O perfil não carregou" onTentar={tentarDeNovo} />
      ) : (
        <Vazio titulo="Este perfil não existe mais" texto="A conta pode ter sido excluída.">
          <Botao onPress={onFechar}>Voltar</Botao>
        </Vazio>
      );
    }
    const { logs, posts } = dados;
    return (
      <>
        <View style={estilos.controles}>
          {!souEu && onGorjeta ? (
            <Botao onPress={() => onGorjeta(pessoa)}>Enviar gorjeta em poopcoins</Botao>
          ) : null}
          <Seletor opcoes={VISTAS} atual={vista} onTrocar={setVista} />
        </View>
        {vista === "conquistas" ? (
          <Conquistas pessoa={pessoa} logs={logs} posts={posts} itens={itens} />
        ) : null}
        {vista === "sessoes" ? (
          logs ? (
            <Sessoes logs={logs} />
          ) : (
            <NaoCarregou titulo="As sessões não carregaram" onTentar={tentarDeNovo} />
          )
        ) : null}
        {vista === "cuiter" ? (
          posts ? (
            <Posts posts={posts} />
          ) : (
            <NaoCarregou titulo="Os posts não carregaram" onTentar={tentarDeNovo} />
          )
        ) : null}
      </>
    );
  };

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <View style={estilos.tela} {...foraDoLeitor(coberto)}>
        <View style={{ backgroundColor: colors[parede] }}>
          <Cabecalho
            titulo={souEu ? "Seu perfil público" : "Perfil de colega"}
            onVoltar={onFechar}
          />
          {verEdicoes ? null : faixa}
        </View>
        <ScrollView
          // Ao puxar, aparece a parede e não um vão branco
          style={{ backgroundColor: colors[parede] }}
          contentContainerStyle={estilos.conteudo}
        >
          {pessoa ? (
            <Cracha
              colega
              user={pessoa}
              parede={parede}
              chaveCopiada={chaveCopiada}
              onCopiarChave={copiarChave}
              abrindo={abrindo}
              onAbrirEdicao={abrirDisputa}
              onVerEdicoes={() => {
                setFalha(null);
                setVerEdicoes(true);
              }}
            />
          ) : dados ? null : (
            <CrachaVazio parede={parede} />
          )}
          <View style={[estilos.chao, { backgroundColor: colors.louca }]}>
            <View style={estilos.folha}>{conteudo()}</View>
          </View>
        </ScrollView>
      </View>

      {verEdicoes && pessoa ? (
        <View style={StyleSheet.absoluteFill} {...foraDoLeitor(disputa !== null)}>
          <Pagina
            titulo="Edições vencidas"
            parede={parede}
            onVoltar={sairDasEdicoes}
            rotuloVoltar="Voltar para o perfil"
          >
            {faixa}
            <Edicoes
              edicoes={normalizeWonEditions(pessoa.wonEditions).reverse()}
              abrindo={abrindo}
              onAbrir={abrirDisputa}
            />
          </Pagina>
        </View>
      ) : null}

      {disputa ? (
        <Disputa registro={disputa} uidAtual={uidAtual} onVoltar={fecharDisputa} />
      ) : null}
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
  controles: { gap: ESPACO.p16, paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p16 },
  numeros: { gap: ESPACO.p16, paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p20 },
  dupla: { flexDirection: "row", gap: ESPACO.p16 },
  nota: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p16, paddingBottom: ESPACO.p8 },
  vitrine: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  icone: { fontSize: 22, lineHeight: 30 },
  post: { gap: ESPACO.p4, paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p16 },
});
