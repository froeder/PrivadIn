import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import type {
  AppUser,
  PoopcoinSupplySummary,
  PoopcoinTransaction,
  ShopItem,
} from "../types";
import {
  buyShopItem,
  equipUserItem,
  fetchPoopcoinSettings,
  fetchPoopcoinSupplySummary,
  formatPoopcoins,
  getActiveUsers,
  listenPoopcoinChainHead,
  listenPoopcoinTransactions,
  listenShopItems,
  listenUserPoopcoinTransactions,
} from "../services/poopcoinService";
import { useRecado } from "../hooks/useRecado";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../theme";
import { mensagemDe } from "../utils/erros";
import { estaEmUso, estoqueDe, jaTem } from "../utils/loja";
import { Emissao, Extrato, Loja, Saldo, TAMANHO_EXTRATO } from "../components/moedas";
import TransferPoopcoinsModal from "../components/TransferPoopcoinsModal";
import {
  Aviso,
  Botao,
  Cabecalho,
  Folheto,
  Linha,
  MensagemErro,
  Seletor,
  Texto,
  type Opcao,
} from "../components/ui";

interface PoopcoinsScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
}

type Secao = "extrato" | "loja" | "emissao";

const SECOES: Array<Opcao<Secao>> = [
  { valor: "extrato", nome: "Extrato" },
  { valor: "loja", nome: "Loja" },
  { valor: "emissao", nome: "Emissão" },
];

export default function PoopcoinsScreen({ user, onRefreshUser }: PoopcoinsScreenProps) {
  const { colors } = useTheme();
  const [secao, setSecao] = useState<Secao>("extrato");
  const rolagem = useRef<ScrollViewInstance>(null);
  const posicao = useRef(0);
  const alturaSaldo = useRef(0);

  const [oferta, setOferta] = useState<PoopcoinSupplySummary | null>(null);
  const [regras, setRegras] = useState<{ poopcoinsPerLog: number; cuiterPostCost: number } | null>(
    null
  );
  const [colegas, setColegas] = useState<Map<string, AppUser>>(new Map());
  // Indefinido enquanto não chega; nulo quando falhou
  const [minhas, setMinhas] = useState<PoopcoinTransaction[] | null | undefined>(undefined);
  const [todas, setTodas] = useState<PoopcoinTransaction[] | null | undefined>(undefined);
  const [tentativa, setTentativa] = useState(0);
  const [itens, setItens] = useState<ShopItem[] | null>(null);

  const [comprandoId, setComprandoId] = useState<string | null>(null);
  const [compradosAgora, setCompradosAgora] = useState<Set<string>>(new Set());
  const [comprando, setComprando] = useState(false);
  const [erroCompra, setErroCompra] = useState<string | null>(null);
  const [trocandoId, setTrocandoId] = useState<string | null>(null);

  const [enviarAberto, setEnviarAberto] = useState(false);
  const [atualizando, setAtualizando] = useState(false);
  const [idCopiado, setIdCopiado] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [recado, avisar] = useRecado();

  const saldo = Number(user.poopcoinBalance ?? 0);
  const temItem = (item: ShopItem) => jaTem(user, item, compradosAgora, minhas ?? []);

  // Sai da lista viva: se o preço mudar com o folheto aberto, a tela acompanha
  const escolhido = useMemo(
    () => itens?.find((item) => item.id === comprandoId) ?? null,
    [itens, comprandoId]
  );

  const carregarColegas = async () => {
    const lista = await getActiveUsers();
    setColegas(new Map(lista.map((pessoa) => [pessoa.uid, pessoa])));
  };

  const carregarOferta = async () => {
    const [novasRegras, novaOferta] = await Promise.all([
      fetchPoopcoinSettings(),
      fetchPoopcoinSupplySummary(),
    ]);
    setRegras(novasRegras);
    setOferta(novaOferta);
  };

  useEffect(() => {
    carregarColegas();
    carregarOferta();
    const cancelar = [listenPoopcoinChainHead(setOferta), listenShopItems(setItens)];
    return () => cancelar.forEach((parar) => parar());
  }, []);

  useEffect(() => {
    setMinhas(undefined);
    setTodas(undefined);
    const cancelar = [
      listenPoopcoinTransactions(setTodas, TAMANHO_EXTRATO, () => setTodas(null)),
      listenUserPoopcoinTransactions(user.uid, setMinhas, TAMANHO_EXTRATO, () => setMinhas(null)),
    ];
    return () => cancelar.forEach((parar) => parar());
  }, [user.uid, tentativa]);

  const atualizar = async () => {
    setAtualizando(true);
    try {
      await Promise.all([carregarColegas(), carregarOferta(), onRefreshUser()]);
    } finally {
      setAtualizando(false);
    }
  };

  /** Com o seletor preso no topo, a seção nova começa do começo, não do meio. */
  const trocarSecao = (proxima: Secao) => {
    setSecao(proxima);
    if (posicao.current > alturaSaldo.current) {
      rolagem.current?.scrollTo({ y: alturaSaldo.current, animated: false });
    }
  };

  const copiarId = async () => {
    setFalha(null);
    try {
      await Clipboard.setStringAsync(user.uid);
      setIdCopiado(true);
      setTimeout(() => setIdCopiado(false), 2500);
    } catch {
      setFalha(`Não deu para copiar. Seu ID é ${user.uid}`);
    }
  };

  const abrirCompra = useCallback((item: ShopItem) => {
    setErroCompra(null);
    setComprandoId(item.id);
  }, []);

  const fecharCompra = () => {
    if (!comprando) setComprandoId(null);
  };

  const comprar = async () => {
    if (!escolhido || comprando || temItem(escolhido)) return;
    setErroCompra(null);
    setComprando(true);
    try {
      const { pricePaid } = await buyShopItem(user, escolhido);
      setCompradosAgora((antes) => new Set(antes).add(escolhido.id));
      setComprandoId(null);
      avisar(`“${escolhido.name}” é seu, por ${formatPoopcoins(pricePaid)} PC.`);
      await Promise.all([onRefreshUser(), carregarOferta()]);
    } catch (err) {
      setErroCompra(mensagemDe(err, "A compra não foi feita. Confira a conexão e tente de novo."));
    } finally {
      setComprando(false);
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

  const conteudo = () => {
    if (secao === "loja") {
      return (
        <Loja
          user={user}
          saldo={saldo}
          itens={itens}
          temItem={temItem}
          trocandoId={trocandoId}
          onComprar={abrirCompra}
          onTrocar={trocarUso}
        />
      );
    }
    if (secao === "emissao") return <Emissao oferta={oferta} regras={regras} />;
    return (
      <Extrato
        uid={user.uid}
        minhas={minhas}
        todas={todas}
        colegas={colegas}
        onTentarDeNovo={() => setTentativa((n) => n + 1)}
      />
    );
  };

  const falta = escolhido ? escolhido.price - saldo : 0;
  const motivoBloqueio = !escolhido
    ? null
    : temItem(escolhido)
      ? "Já é seu"
      : estoqueDe(escolhido) === 0
        ? "Esgotado"
        : falta > 0
          ? `${falta === 1 ? "Falta" : "Faltam"} ${formatPoopcoins(falta)} PC`
          : null;

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <View style={{ backgroundColor: colors.caramelo }}>
        <Cabecalho titulo="Moedas" />
        {recado ? <Aviso tipo="feito">{recado}</Aviso> : null}
        {falha ? (
          <Aviso acao="Fechar" onAcao={() => setFalha(null)}>
            {falha}
          </Aviso>
        ) : null}
      </View>

      <ScrollView
        ref={rolagem}
        onScroll={(e) => {
          posicao.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        // Ao puxar, aparece a parede e não um vão branco
        style={{ backgroundColor: colors.caramelo }}
        contentContainerStyle={[estilos.conteudo, { backgroundColor: colors.louca }]}
        stickyHeaderIndices={[1]}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={colors.tinta}
            colors={[colors.livre]}
          />
        }
      >
        <View
          onLayout={(e) => {
            alturaSaldo.current = e.nativeEvent.layout.height;
          }}
        >
          <Saldo
            saldo={saldo}
            soParaGastar={Number(user.poopcoinLockedBalance ?? 0)}
            copiado={idCopiado}
            onEnviar={() => setEnviarAberto(true)}
            onCopiarId={copiarId}
          />
        </View>
        <View style={{ backgroundColor: colors.louca }}>
          <View style={estilos.seletor}>
            <Seletor opcoes={SECOES} atual={secao} onTrocar={trocarSecao} />
          </View>
        </View>
        <View style={estilos.folha}>{conteudo()}</View>
      </ScrollView>

      <TransferPoopcoinsModal
        visible={enviarAberto}
        currentUser={user}
        onClose={() => setEnviarAberto(false)}
        onSuccess={() => {
          onRefreshUser();
          carregarOferta();
        }}
      />

      <Folheto
        aberto={escolhido !== null}
        titulo={escolhido ? `Comprar ${escolhido.name}?` : ""}
        onFechar={fecharCompra}
      >
        {escolhido ? (
          <>
            <Texto>
              {escolhido.icon} {escolhido.description}
            </Texto>
            <View style={estilos.sangria}>
              <Linha titulo="Preço agora" valor={`${formatPoopcoins(escolhido.price)} PC`} />
              <Linha titulo="Seu saldo" valor={`${formatPoopcoins(saldo)} PC`} />
              {falta <= 0 ? (
                <Linha
                  titulo="Depois da compra"
                  valor={`${formatPoopcoins(saldo - escolhido.price)} PC`}
                />
              ) : null}
            </View>
            <Texto cor={colors.tinta2}>
              A Loja vende um de cada por pessoa.
              {(escolhido.priceMultiplier ?? 1) > 1 ? " O preço sobe conforme o estoque acaba." : ""}
            </Texto>
            {erroCompra ? <MensagemErro>{erroCompra}</MensagemErro> : null}
            <Botao ocupado={comprando} desabilitado={motivoBloqueio !== null && !comprando} onPress={comprar}>
              {comprando
                ? "Comprando"
                : (motivoBloqueio ?? `Comprar por ${formatPoopcoins(escolhido.price)} PC`)}
            </Botao>
            <Botao tipo="contorno" desabilitado={comprando} onPress={fecharCompra}>
              Cancelar
            </Botao>
          </>
        ) : null}
      </Folheto>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  conteudo: { flexGrow: 1 },
  seletor: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p16,
    paddingTop: ESPACO.p12,
    paddingBottom: ESPACO.p4,
  },
  folha: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  sangria: { marginHorizontal: -ESPACO.p20 },
});
