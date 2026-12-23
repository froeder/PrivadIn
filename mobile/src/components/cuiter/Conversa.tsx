import React, { useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, View, type FlatListInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO } from "../../theme";
import { subscribeCuiterComments } from "../../services/cuiterService";
import type { AppUser, CuiterComment, CuiterPost, CuiterReactionType } from "../../types";
import { nomeQuebravel } from "../../utils/placar";
import {
  ALTURA_CABECALHO,
  Botao,
  BotaoIcone,
  Carregando,
  Picote,
  Serrilha,
  Texto,
  Vazio,
} from "../ui";
import Autor from "./Autor";
import Post from "./Post";
import { MARGEM_PAPEL, useLarguraPapel } from "./papel";

interface RespostaProps {
  resposta: CuiterComment;
  podeApagar: boolean;
  onAutor: (uid: string) => void;
  onResponder: () => void;
  onApagar: () => void;
}

function Resposta({ resposta, podeApagar, onAutor, onResponder, onApagar }: RespostaProps) {
  const { colors } = useTheme();
  const { userName, message, replyToUserName } = resposta;
  return (
    <>
      <View style={estilos.resposta}>
        <Autor de={resposta} tamanho={32} onPress={() => onAutor(resposta.userId)} />
        <View style={estilos.recuo}>
          {replyToUserName ? (
            <Texto estilo="apoio" cor={colors.tinta2}>
              Respondendo a {nomeQuebravel(replyToUserName)}
            </Texto>
          ) : null}
          <Texto selectable>{message}</Texto>
          <View style={estilos.acoes}>
            <Botao tipo="texto" onPress={onResponder} rotulo={`Responder a ${userName}`}>
              Responder
            </Botao>
            {podeApagar ? (
              <Botao tipo="texto" onPress={onApagar} rotulo={`Apagar a resposta de ${userName}`}>
                Apagar
              </Botao>
            ) : null}
          </View>
        </View>
      </View>
      <Picote cor={colors.rosa} espessura={2.5} />
    </>
  );
}

interface ConversaProps {
  post: CuiterPost;
  user: AppUser;
  /** Resultado de uma ação feita aqui */
  aviso: React.ReactNode;
  onVoltar: () => void;
  onAutor: (uid: string) => void;
  onReagir: (postId: string, tipo: CuiterReactionType) => void;
  /** Nulo responde ao post */
  onResponder: (resposta: CuiterComment | null) => void;
  onApagar: (resposta: CuiterComment) => void;
}

/** Um post e suas respostas, numa folha destacada. O feed continua na mesma posição por baixo. */
export default function Conversa({
  post,
  user,
  aviso,
  onVoltar,
  onAutor,
  onReagir,
  onResponder,
  onApagar,
}: ConversaProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const largura = useLarguraPapel();
  const lista = useRef<FlatListInstance>(null);
  // Indefinido enquanto carrega; nulo quando falhou
  const [respostas, setRespostas] = useState<CuiterComment[] | null | undefined>(undefined);
  const [tentativa, setTentativa] = useState(0);
  const total = useRef<number | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setRespostas(undefined);
    total.current = null;
    return subscribeCuiterComments(post.id, setRespostas, () => setRespostas(null));
  }, [post.id, tentativa]);

  // Quem acabou de responder vê a própria resposta, que entra no fim
  useEffect(() => {
    if (!respostas) return;
    const antes = total.current;
    total.current = respostas.length;
    const ultima = respostas[respostas.length - 1];
    if (antes === null || respostas.length <= antes || ultima?.userId !== user.uid) return;
    // O Firestore pode avisar duas vezes da mesma resposta; a segunda não cancela a rolagem
    espera.current = setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 300);
  }, [respostas, user.uid]);

  useEffect(
    () => () => {
      if (espera.current) clearTimeout(espera.current);
    },
    []
  );

  const semRespostas = () => {
    if (respostas === undefined) return <Carregando linhas={3} />;
    if (respostas === null) {
      return (
        <Vazio titulo="As respostas não carregaram" texto="Confira a conexão e tente de novo.">
          <Botao tipo="contorno" onPress={() => setTentativa((n) => n + 1)}>
            Tentar de novo
          </Botao>
        </Vazio>
      );
    }
    return <Vazio titulo="Nenhuma resposta" texto="Quem responder primeiro aparece aqui." />;
  };

  return (
    <View style={[estilos.tela, { backgroundColor: colors.rosa }]}>
      <View style={[estilos.topo, { marginTop: insets.top }]}>
        <BotaoIcone rotulo="Voltar para o feed" onPress={onVoltar}>
          <ArrowLeft size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
        <Texto estilo="titulo" accessibilityRole="header">
          Conversa
        </Texto>
      </View>
      {aviso}
      <FlatList
        ref={lista}
        data={respostas ?? []}
        keyExtractor={(resposta) => resposta.id}
        contentContainerStyle={{
          width: largura,
          alignSelf: "center",
          backgroundColor: colors.louca,
        }}
        ListHeaderComponent={
          <>
            <View style={[estilos.comeco, { backgroundColor: colors.rosa }]}>
              <Serrilha largura={largura} comeco />
            </View>
            <Post post={post} uid={user.uid} onAutor={onAutor} onReagir={onReagir} />
          </>
        }
        ListEmptyComponent={semRespostas()}
        renderItem={({ item }) => (
          <Resposta
            resposta={item}
            podeApagar={item.userId === user.uid || user.role === "admin"}
            onAutor={onAutor}
            onResponder={() => onResponder(item)}
            onApagar={() => onApagar(item)}
          />
        )}
        ListFooterComponent={
          <View style={[estilos.fim, { backgroundColor: colors.rosa }]}>
            <Serrilha largura={largura} />
          </View>
        }
      />
      <View style={[estilos.rodape, { width: largura + ESPACO.p20 * 2 }]}>
        <Botao onPress={() => onResponder(null)} rotulo={`Responder a ${post.userName}`}>
          Responder
        </Botao>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p4,
    height: ALTURA_CABECALHO,
    paddingLeft: ESPACO.p8,
  },
  resposta: { paddingHorizontal: MARGEM_PAPEL, paddingTop: ESPACO.p12 },
  // Alinha com o nome, depois do avatar de 32
  recuo: { paddingLeft: 42 },
  acoes: { flexDirection: "row", gap: ESPACO.p20 },
  // Passa 1 ponto do papel, senão sobra um fio claro em volta da parede
  fim: {
    alignItems: "center",
    marginHorizontal: -1,
    marginBottom: -1,
    paddingBottom: ESPACO.p20,
  },
  comeco: { alignItems: "center", marginHorizontal: -1, marginTop: -1, paddingTop: 1 },
  rodape: { alignSelf: "center", paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p12 },
});
