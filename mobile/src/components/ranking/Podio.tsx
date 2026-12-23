import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE } from "../../theme";
import {
  nomeDe,
  nomeQuebravel,
  pontosDe,
  resumoSequencia,
  type Colocado,
  type ModoRanking,
} from "../../utils/placar";
import UserAvatar from "../UserAvatar";
import { Texto } from "../ui";

/** Altura mínima da porta do 3º lugar e o degrau até a seguinte */
const ALTURA_MINIMA = 128;
const DEGRAU = 24;
const LARGURA_MAXIMA = 400;

interface PortaProps {
  /** Repete quando há empate em uma edição encerrada */
  posicao: number;
  colocado?: Colocado;
  modo: ModoRanking;
  souEu: boolean;
  altura: number;
  semDados?: boolean;
  onMedir: (altura: number) => void;
  onPress?: () => void;
}

/** Porta de cabine. Ocupada é de louça; vaga é só o contorno. */
function Porta({
  posicao,
  colocado,
  modo,
  souEu,
  altura,
  semDados,
  onMedir,
  onPress,
}: PortaProps) {
  const { colors } = useTheme();
  const primeira = posicao === 1;
  const pessoa = colocado?.pessoa;
  const nome = pessoa ? nomeDe(pessoa) : "";
  const pontos = pessoa ? pontosDe(pessoa, modo).toLocaleString("pt-BR") : "";
  const sequencia = pessoa ? resumoSequencia(pessoa) : "";

  return (
    <View style={[estilos.vao, { flex: primeira ? 1.12 : 1 }]}>
      <Pressable
        onPress={onPress}
        disabled={!pessoa}
        accessible
        accessibilityRole={pessoa ? "button" : undefined}
        accessibilityLabel={
          pessoa
            ? [`${posicao}º lugar`, nome, souEu ? "você" : "", pessoa.equippedTitle, `${pontos} pontos`, sequencia]
                .filter(Boolean)
                .join(", ")
            : semDados
              ? `${posicao}º lugar`
              : `${posicao}º lugar vago`
        }
        style={({ pressed }) => [
          estilos.porta,
          { minHeight: altura },
          pessoa
            ? { backgroundColor: pressed ? colors.bancada : colors.louca }
            : [estilos.vaga, { borderColor: colors.tinta }],
        ]}
      >
        <View style={estilos.conteudo} onLayout={(e) => onMedir(e.nativeEvent.layout.height)}>
          <Texto estilo="titulo" style={primeira && estilos.numeroPrimeiro}>
            {posicao}
          </Texto>
          {pessoa ? (
            <>
              <UserAvatar
                name={nome}
                avatar={pessoa.avatar}
                badge={pessoa.equippedBadge}
                size={primeira ? 56 : 46}
                borderWidth={0}
                backgroundColor={colors.azulPiscina}
                textColor={colors.tinta}
                fontFamily={FONTE.gabarito800}
              />
              <Texto
                estilo="nome"
                numberOfLines={2}
                maxFontSizeMultiplier={1.15}
                style={estilos.nome}
              >
                {nomeQuebravel(souEu ? `${nome} (você)` : nome)}
              </Texto>
              {pessoa.equippedTitle ? (
                <Texto
                  estilo="apoio"
                  cor={colors.tinta2}
                  numberOfLines={2}
                  maxFontSizeMultiplier={1.15}
                  style={estilos.centro}
                >
                  {pessoa.equippedTitle}
                </Texto>
              ) : null}
              <Texto forte tabular style={estilos.pontos}>
                {pontos}
              </Texto>
              {sequencia ? (
                <Texto
                  estilo="apoio"
                  cor={colors.tinta2}
                  maxFontSizeMultiplier={1.15}
                  style={estilos.centro}
                >
                  {sequencia}
                </Texto>
              ) : null}
            </>
          ) : semDados ? null : (
            <Texto forte style={estilos.vago}>
              Vago
            </Texto>
          )}
        </View>
      </Pressable>
      <View style={estilos.pes}>
        <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
        <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
      </View>
    </View>
  );
}

interface PodioProps {
  colocados: Colocado[];
  modo: ModoRanking;
  uidAtual?: string;
  /** Carregando ou com falha: ainda não dá para dizer que a porta está vaga */
  semDados?: boolean;
  onAbrir?: (colocado: Colocado) => void;
}

/** Três portas de cabine. O degrau vale mesmo quando um apelido ocupa duas linhas. */
export default function Podio({ colocados, modo, uidAtual, semDados, onAbrir }: PodioProps) {
  const [medidas, setMedidas] = useState<Record<number, number>>({});
  const terceira = Math.max(ALTURA_MINIMA, medidas[3] ?? 0);
  const segunda = Math.max(terceira + DEGRAU, medidas[2] ?? 0);
  const primeira = Math.max(segunda + DEGRAU, medidas[1] ?? 0);
  const alturas: Record<number, number> = { 1: primeira, 2: segunda, 3: terceira };

  return (
    <View style={estilos.fileira}>
      {[2, 1, 3].map((posicao) => {
        const colocado = colocados[posicao - 1];
        const lugar = colocado?.posicao ?? posicao;
        return (
          <Porta
            key={posicao}
            posicao={lugar}
            colocado={colocado}
            modo={modo}
            souEu={Boolean(uidAtual) && colocado?.pessoa.uid === uidAtual}
            altura={alturas[lugar]}
            semDados={semDados}
            onMedir={(altura) =>
              setMedidas((antes) =>
                antes[posicao] === altura ? antes : { ...antes, [posicao]: altura }
              )
            }
            onPress={colocado && onAbrir ? () => onAbrir(colocado) : undefined}
          />
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fileira: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: ESPACO.p8,
    width: "100%",
    maxWidth: LARGURA_MAXIMA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p12,
    paddingTop: ESPACO.p12,
  },
  vao: { minWidth: 0 },
  porta: { width: "100%" },
  vaga: { borderWidth: 2 },
  conteudo: { alignItems: "center", paddingHorizontal: 6, paddingTop: ESPACO.p8, paddingBottom: 10 },
  numeroPrimeiro: { fontSize: 34, lineHeight: 38 },
  nome: { fontSize: 16, lineHeight: 19, marginTop: 6, textAlign: "center" },
  centro: { textAlign: "center", lineHeight: 17, marginTop: 2 },
  pontos: { marginTop: 2 },
  vago: { marginTop: ESPACO.p12 },
  pes: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 10 },
  pe: { width: 7, height: 20 },
});
