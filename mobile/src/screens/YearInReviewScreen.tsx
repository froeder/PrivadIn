import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ArrowRight, X } from "lucide-react-native";
import ErrorBoundary from "../components/ErrorBoundary";
import {
  ALTURA_HOLERITE,
  ForaDaTela,
  Holerite,
  LARGURA_IMAGEM,
  linhasDoHolerite,
} from "../components/imagens";
import {
  PaginaDoAno,
  paginasDoAno,
  type ConteudoDaPagina,
  type Medidas,
} from "../components/retrospectiva";
import { ALTURA_CABECALHO, Aviso, Botao, BotaoIcone, Texto, Trinco } from "../components/ui";
import { ComLuzAcesa } from "../contexts/ThemeContext";
import { useReduzirMovimento } from "../hooks/useReduzirMovimento";
import { useTheme } from "../hooks/useTheme";
import { fetchYearInReview, type YearInReviewStats } from "../services/yearInReviewService";
import { ESPACO, LARGURA_MAXIMA_FOLHA, TOQUE_MINIMO } from "../theme";
import type { AppUser } from "../types";
import { compartilharAno } from "../utils/compartilhar";
import { formatCurrency } from "../utils/currency";
import { loucaDe } from "../utils/loucas";

const RODAPE = 56;
/** O que os textos de uma página ocupam, para o objeto dela caber na primeira dobra */
const ALTURA_DO_TEXTO = 250;
const ALTURA_BOTAO = 54;
const ALTURA_AVISO = 96;

interface YearInReviewScreenProps {
  visible: boolean;
  user: AppUser;
  onClose: () => void;
  year?: number;
}

/** O ano da pessoa em uma volta pelo corredor: uma cabine por assunto. */
export default function YearInReviewScreen({
  visible,
  user,
  onClose,
  year = new Date().getFullYear(),
}: YearInReviewScreenProps) {
  const reduzir = useReduzirMovimento();
  return (
    <Modal
      visible={visible}
      animationType={reduzir ? "none" : "slide"}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <ErrorBoundary onFechar={onClose}>
        <Retrospectiva key={`${user.uid}-${year}`} user={user} ano={year} onFechar={onClose} />
      </ErrorBoundary>
    </Modal>
  );
}

interface RetrospectivaProps {
  user: AppUser;
  ano: number;
  onFechar: () => void;
}

function Retrospectiva({ user, ano, onFechar }: RetrospectivaProps) {
  const { colors, resolvedTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const janela = useWindowDimensions();
  const reduzir = useReduzirMovimento();

  const [dados, setDados] = useState<YearInReviewStats | null>(null);
  const [falhou, setFalhou] = useState(false);
  /** A altura do Modal, que no Android nem sempre é a da janela */
  const [altura, setAltura] = useState(janela.height);
  const [mes, setMes] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [falhaNoEnvio, setFalhaNoEnvio] = useState(false);
  const imagem = useRef<ViewInstance>(null);

  // A conta usa o perfil de quando a tela abriu, e não refaz a cada mudança nele
  const pessoa = useRef(user);
  const montada = useRef(true);
  const carregar = useCallback(async () => {
    setFalhou(false);
    try {
      const resultado = await fetchYearInReview(pessoa.current, ano);
      if (montada.current) setDados(resultado);
    } catch (err) {
      console.error("Erro ao carregar retrospectiva:", err);
      if (montada.current) setFalhou(true);
    }
  }, [ano]);

  useEffect(() => {
    montada.current = true;
    carregar();
    return () => {
      montada.current = false;
    };
  }, [carregar]);

  const topo = insets.top + ALTURA_CABECALHO;
  const rodape = Math.max(insets.bottom, ESPACO.p8) + RODAPE;
  const alturaUtil = altura - topo - rodape;
  const medidas: Medidas = {
    pagina: janela.width,
    altura,
    util: Math.min(janela.width, LARGURA_MAXIMA_FOLHA) - ESPACO.p20 * 2,
    objeto: Math.max(120, alturaUtil - ALTURA_DO_TEXTO),
  };

  const pager = useRef<ScrollViewInstance>(null);
  const [indice, setIndice] = useState(0);
  /** Para onde a rolagem automática está indo: um segundo toque conta a partir daqui */
  const destino = useRef<number | null>(null);

  const compartilhar = async () => {
    if (!dados || enviando) return;
    setEnviando(true);
    setFalhaNoEnvio(false);
    try {
      await compartilharAno(imagem, dados);
    } catch (err) {
      console.error("Erro ao compartilhar retrospectiva:", err);
      setFalhaNoEnvio(true);
    } finally {
      setEnviando(false);
    }
  };

  const louca = loucaDe(user.themeColor).cor;

  const abertura: ConteudoDaPagina = {
    chave: "abertura",
    parede: "verdeAgua",
    objeto: (
      <View style={estilos.trinco}>
        <Trinco
          estado={dados || falhou ? "livre" : "ocupado"}
          palavra={dados ? String(ano) : undefined}
          tamanho={Math.min(medidas.util, medidas.objeto, 320)}
          rotulo={dados ? `Retrospectiva ${ano}` : undefined}
        />
      </View>
    ),
    corpo: falhou ? (
      <>
        <Texto estilo="titulo" accessibilityRole="header">
          As contas não fecharam
        </Texto>
        <Texto>Não foi possível carregar sua retrospectiva. Confira a conexão e tente de novo.</Texto>
        <Botao onPress={carregar} style={estilos.acao}>
          Tentar de novo
        </Botao>
      </>
    ) : dados ? (
      <>
        <Texto estilo="titulo" accessibilityRole="header">
          {`Seu ano no trono, ${dados.userName}`}
        </Texto>
        <Texto>
          {dados.hasEnoughData
            ? "Quantas foram, quanto a firma pagou e onde você chegou no ranking."
            : "Foi um ano discreto, mas as contas foram feitas mesmo assim."}
        </Texto>
        <Botao onPress={() => andar(1)} style={estilos.acao}>
          Começar
        </Botao>
      </>
    ) : (
      <Texto estilo="titulo" accessibilityLiveRegion="polite">
        Fazendo as contas do seu ano no trono
      </Texto>
    ),
  };

  const avisos = (falhaNoEnvio ? 1 : 0) + (dados?.faltou.length ? 1 : 0);
  const sobra = alturaUtil - ALTURA_BOTAO - ESPACO.p16 * 3 - avisos * ALTURA_AVISO;
  const escalaDoHolerite = Math.min(
    medidas.util / LARGURA_IMAGEM,
    Math.max(220, sobra) / ALTURA_HOLERITE,
    1
  );

  const final = (dados: YearInReviewStats): ConteudoDaPagina => ({
    chave: "holerite",
    parede: louca,
    objeto: (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={[
          `Holerite do trono de ${dados.userName}, ${dados.year}`,
          `Pago pela firma, na teoria: ${formatCurrency(dados.totalEarned)}`,
          ...linhasDoHolerite(dados).map(([nome, dado]) => `${nome}: ${dado}`),
        ].join(". ")}
        style={[
          estilos.amostra,
          {
            width: LARGURA_IMAGEM * escalaDoHolerite,
            height: ALTURA_HOLERITE * escalaDoHolerite,
            borderColor: colors.tinta,
          },
        ]}
      >
        <View style={[estilos.reduzida, { transform: [{ scale: escalaDoHolerite }] }]}>
          <ComLuzAcesa>
            <Holerite ano={dados} parede={louca} />
          </ComLuzAcesa>
        </View>
      </View>
    ),
    corpo: (
      <>
        {avisos > 0 ? (
          <View style={estilos.avisos}>
            {dados.faltou.length > 0 ? (
              <Aviso onAcao={carregar}>{`Não carregou: ${dados.faltou.join(", ")}.`}</Aviso>
            ) : null}
            {falhaNoEnvio ? <Aviso>Não foi possível abrir o compartilhamento.</Aviso> : null}
          </View>
        ) : null}
        <Botao onPress={compartilhar} ocupado={enviando}>
          {enviando ? "Preparando" : "Compartilhar holerite"}
        </Botao>
      </>
    ),
  });

  const paginas = dados
    ? [abertura, ...paginasDoAno(dados, medidas, { mes, escolher: setMes }), final(dados)]
    : [abertura];
  const ultima = paginas.length - 1;

  function andar(passo: -1 | 1) {
    const proxima = (destino.current ?? indice) + passo;
    if (proxima < 0 || proxima > ultima) return;
    destino.current = proxima;
    pager.current?.scrollTo({ x: proxima * medidas.pagina, animated: !reduzir });
  }

  const aoRolar = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const posicao = nativeEvent.contentOffset.x / medidas.pagina;
    if (destino.current !== null && Math.abs(posicao - destino.current) < 0.02) {
      destino.current = null;
    }
    const nova = Math.min(ultima, Math.max(0, Math.round(posicao)));
    if (nova !== indice) setIndice(nova);
  };

  // Girar ou redimensionar muda a largura da página: a rolagem acompanha
  const indiceAtual = useRef(indice);
  indiceAtual.current = indice;
  useEffect(() => {
    destino.current = null;
    pager.current?.scrollTo({ x: indiceAtual.current * medidas.pagina, animated: false });
  }, [medidas.pagina]);

  return (
    <View
      style={[estilos.tela, { backgroundColor: colors[paginas[indice]?.parede ?? "verdeAgua"] }]}
      onLayout={(e) => setAltura(e.nativeEvent.layout.height)}
    >
      <StatusBar style={resolvedTheme === "light" ? "dark" : "light"} />
      {dados ? (
        <ForaDaTela ref={imagem} altura={ALTURA_HOLERITE}>
          <Holerite ano={dados} parede={louca} />
        </ForaDaTela>
      ) : null}

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={aoRolar}
        onScrollBeginDrag={() => {
          destino.current = null;
        }}
      >
        {paginas.map(({ chave, parede, objeto, corpo }, i) => (
          <PaginaDoAno
            key={chave}
            parede={parede}
            medidas={medidas}
            aVista={i === indice}
            topo={topo}
            rodape={rodape}
            objeto={objeto}
            onTocar={andar}
          >
            {corpo}
          </PaginaDoAno>
        ))}
      </ScrollView>

      <View style={[estilos.cabecalho, { top: insets.top }]}>
        <Texto estilo="secao" style={estilos.titulo} numberOfLines={1}>
          {`Retrospectiva ${ano}`}
        </Texto>
        <BotaoIcone rotulo="Fechar retrospectiva" onPress={onFechar}>
          <X size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
      </View>

      {dados ? (
        <View style={[estilos.rodape, { height: rodape }]}>
          <BotaoIcone
            rotulo="Página anterior"
            onPress={() => andar(-1)}
            desabilitado={indice === 0}
          >
            <ArrowLeft size={24} color={colors.tinta} strokeWidth={2.25} />
          </BotaoIcone>
          <Texto tabular accessibilityLiveRegion="polite">
            {`${indice + 1} de ${paginas.length}`}
          </Texto>
          <BotaoIcone
            rotulo="Próxima página"
            onPress={() => andar(1)}
            desabilitado={indice === ultima}
          >
            <ArrowRight size={24} color={colors.tinta} strokeWidth={2.25} />
          </BotaoIcone>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  cabecalho: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    height: ALTURA_CABECALHO,
    paddingLeft: ESPACO.p20,
    paddingRight: ESPACO.p8,
  },
  titulo: { flex: 1 },
  rodape: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: ESPACO.p8,
    minHeight: TOQUE_MINIMO,
  },
  trinco: { alignItems: "center" },
  acao: { marginTop: ESPACO.p8 },
  // O Aviso já traz a margem da folha
  avisos: { marginHorizontal: -ESPACO.p20 },
  amostra: { alignSelf: "center", overflow: "hidden", borderWidth: 1.5 },
  reduzida: { width: LARGURA_IMAGEM, height: ALTURA_HOLERITE, transformOrigin: "top left" },
});
