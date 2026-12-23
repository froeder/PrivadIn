import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, RAIO, TOQUE_MINIMO } from "../../theme";
import type { CuiterPost, CuiterReactionType } from "../../types";
import { Picote, Pictograma, Texto } from "../ui";
import Autor from "./Autor";
import { MARGEM_PAPEL } from "./papel";

interface AcaoProps {
  rotulo: string;
  total: number;
  /** Texto no lugar do número quando ainda não há nenhum */
  vazio?: string;
  marcada?: boolean;
  desenho: (cor: string) => React.ReactNode;
  onPress: () => void;
}

function Acao({ rotulo, total, vazio, marcada, desenho, onPress }: AcaoProps) {
  const { colors } = useTheme();
  const cor = marcada ? colors.tinta : colors.tinta2;
  const texto = total > 0 ? total.toLocaleString("pt-BR") : vazio;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={total > 0 ? `${rotulo}, ${total}` : rotulo}
      accessibilityState={{ selected: marcada }}
      style={({ pressed }) => [estilos.toque, pressed && { opacity: 0.6 }]}
    >
      <View style={[estilos.acao, marcada && { backgroundColor: colors.rosa }]}>
        {desenho(cor)}
        {texto ? (
          <Texto cor={cor} forte={marcada} tabular>
            {texto}
          </Texto>
        ) : null}
      </View>
    </Pressable>
  );
}

const REACOES: Array<{
  tipo: CuiterReactionType;
  rotulo: string;
  desenho: (cor: string) => React.ReactNode;
}> = [
  {
    tipo: "like",
    rotulo: "Curtir",
    desenho: (cor) => <Pictograma nome="coracao" cor={cor} tamanho={21} />,
  },
  {
    tipo: "poop",
    rotulo: "Cocô",
    desenho: (cor) => <Pictograma nome="coco" cor={cor} tamanho={21} />,
  },
  {
    tipo: "laugh",
    rotulo: "Risada",
    desenho: (cor) => (
      <Texto estilo="nome" cor={cor}>
        kkk
      </Texto>
    ),
  },
];

interface PostProps {
  post: CuiterPost;
  uid: string;
  onAutor: (uid: string) => void;
  onReagir: (postId: string, tipo: CuiterReactionType) => void;
  /** Sem ele, o post já está aberto na conversa */
  onAbrir?: (post: CuiterPost) => void;
}

export default function Post({ post, uid, onAutor, onReagir, onAbrir }: PostProps) {
  const { colors } = useTheme();
  const reacoes = post.reactions ?? {};
  const todas = Object.values(reacoes);
  const respostas = Number(post.commentsCount || 0);

  return (
    <>
      <View style={estilos.post}>
        <Autor de={post} onPress={() => onAutor(post.userId)} />
        <Texto estilo="fala" selectable style={estilos.mensagem}>
          {post.message}
        </Texto>
        <View style={estilos.acoes}>
          {REACOES.map(({ tipo, rotulo, desenho }) => (
            <Acao
              key={tipo}
              rotulo={rotulo}
              total={todas.filter((reacao) => reacao === tipo).length}
              marcada={reacoes[uid] === tipo}
              desenho={desenho}
              onPress={() => onReagir(post.id, tipo)}
            />
          ))}
          {onAbrir ? (
            <Acao
              rotulo={respostas > 0 ? "Respostas" : "Responder"}
              total={respostas}
              vazio="Responder"
              desenho={(cor) => <Pictograma nome="resposta" cor={cor} tamanho={21} />}
              onPress={() => onAbrir(post)}
            />
          ) : null}
        </View>
      </View>
      <Picote cor={colors.rosa} espessura={2.5} />
    </>
  );
}

const estilos = StyleSheet.create({
  post: { paddingHorizontal: MARGEM_PAPEL, paddingTop: ESPACO.p16, paddingBottom: ESPACO.p8 },
  mensagem: { marginTop: ESPACO.p8, marginBottom: ESPACO.p4 },
  // Alinha o primeiro ícone, e não a área de toque, com o texto
  acoes: { flexDirection: "row", flexWrap: "wrap", gap: 2, marginLeft: -7 },
  // A marca é mais baixa que a área de toque, para não encostar na mensagem
  toque: { minWidth: TOQUE_MINIMO, minHeight: TOQUE_MINIMO, justifyContent: "center" },
  acao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 7,
    borderRadius: RAIO.placa,
  },
});
