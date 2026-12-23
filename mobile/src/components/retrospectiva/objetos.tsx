import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA, RAIO } from "../../theme";
import { formatarDuracao } from "../../utils/format";
import { Picote, Pictograma, Plaquinha, Serrilha, Texto } from "../ui";

/** Placa de banheiro com o pictograma do trono. */
export function PlacaDoTrono({ lado }: { lado: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        estilos.placa,
        { width: lado, height: lado, backgroundColor: colors.tinta, borderRadius: RAIO.placa },
      ]}
    >
      <Pictograma nome="trono" cor={colors.louca} tamanho={lado * 0.68} />
    </View>
  );
}

interface PortaProps {
  altura: number;
  /** Sem posição, a cabine está vaga: só o contorno */
  posicao?: number;
  /** Em algarismos romanos. A vencida ganha plaquinha, como no crachá. */
  edicao?: string;
}

export function Porta({ altura, posicao, edicao }: PortaProps) {
  const { colors } = useTheme();
  return (
    <View style={{ width: altura * 0.72 }}>
      <View
        style={[
          estilos.porta,
          { height: altura },
          posicao
            ? { backgroundColor: colors.louca }
            : { borderWidth: 2, borderColor: colors.tinta },
        ]}
      >
        <Texto
          estilo="placar"
          maxFontSizeMultiplier={1}
          style={posicao ? { fontSize: altura * 0.4, lineHeight: altura * 0.44 } : undefined}
        >
          {posicao ? `${posicao}º` : "Vago"}
        </Texto>
        {edicao && posicao === 1 ? (
          <Plaquinha texto={edicao} />
        ) : edicao ? (
          <Texto cor={colors.tinta2} maxFontSizeMultiplier={1.15}>
            {`Edição ${edicao}`}
          </Texto>
        ) : null}
      </View>
      <View style={estilos.pes}>
        <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
        <View style={[estilos.pe, { backgroundColor: colors.tinta }]} />
      </View>
    </View>
  );
}

const HORAS_DO_EXPEDIENTE = 8;
/** Acima disso os quadros ficam pequenos demais para contar */
const MAXIMO_DE_QUADROS = 50;

export const expedientesDe = (minutos: number) => minutos / 60 / HORAS_DO_EXPEDIENTE;

/** Um quadro por expediente de 8 horas, cheio até onde o ano chegou. */
export function Expedientes({ minutos, largura }: { minutos: number; largura: number }) {
  const { colors } = useTheme();
  const total = expedientesDe(minutos);
  const quadros = Math.min(MAXIMO_DE_QUADROS, Math.max(1, Math.ceil(total)));
  const colunas = quadros <= 3 ? 3 : quadros <= 10 ? 5 : 10;
  const vao = colunas === 10 ? ESPACO.p4 : ESPACO.p8;
  const lado = Math.floor((Math.min(largura, 400) - vao * (colunas - 1)) / colunas);

  return (
    <View
      style={[estilos.quadros, { gap: vao, width: lado * colunas + vao * (colunas - 1) }]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: quadros }, (_, i) => (
        <View
          key={i}
          style={[
            estilos.quadro,
            { width: lado, height: lado * 1.2, borderColor: colors.tinta },
          ]}
        >
          <View
            style={{
              height: `${Math.min(1, Math.max(0, total - i)) * 100}%`,
              backgroundColor: colors.tinta,
            }}
          />
        </View>
      ))}
    </View>
  );
}

/** A sessão mais longa contra a média, na mesma régua. */
export function Comparacao({ maior, media }: { maior: number; media: number }) {
  const { colors } = useTheme();
  const barra = (nome: string, minutos: number, cheia: boolean) => (
    <View accessible style={estilos.medida}>
      <View style={estilos.legenda}>
        <Texto estilo="nome">{nome}</Texto>
        <Texto estilo="nome" tabular>
          {formatarDuracao(minutos * 60)}
        </Texto>
      </View>
      <View
        style={[
          estilos.barra,
          {
            width: `${Math.max(2, (minutos / Math.max(maior, 0.1)) * 100)}%`,
            backgroundColor: cheia ? colors.tinta : colors.louca,
            borderColor: colors.tinta,
          },
        ]}
      />
    </View>
  );
  return (
    <View style={estilos.comparacao}>
      {barra("A mais longa", maior, true)}
      {barra("Sua média", media, false)}
    </View>
  );
}

interface PapelProps {
  largura: number;
  titulo: string;
  fala: string;
  apoio: string;
}

/** Pedaço destacado do rolo do Cuiter. */
export function Papel({ largura, titulo, fala, apoio }: PapelProps) {
  const { colors } = useTheme();
  return (
    <View accessible style={{ width: largura }}>
      <View style={[estilos.papel, { backgroundColor: colors.louca }]}>
        <Texto cor={colors.tinta2}>{titulo}</Texto>
        <Picote />
        <Texto estilo="fala" numberOfLines={5}>
          {`“${fala}”`}
        </Texto>
        <Texto cor={colors.tinta2}>{apoio}</Texto>
      </View>
      <Serrilha largura={largura} />
    </View>
  );
}

const estilos = StyleSheet.create({
  placa: { alignItems: "center", justifyContent: "center" },
  porta: { alignItems: "center", justifyContent: "center" },
  pes: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14 },
  pe: { width: 9, height: 26 },
  quadros: { flexDirection: "row", flexWrap: "wrap" },
  quadro: { borderWidth: LINHA, borderRadius: RAIO.papel, justifyContent: "flex-end" },
  comparacao: { gap: ESPACO.p24 },
  medida: { gap: ESPACO.p8 },
  legenda: { flexDirection: "row", justifyContent: "space-between", gap: ESPACO.p12 },
  barra: { height: 36, borderWidth: LINHA, borderRadius: RAIO.papel },
  papel: { padding: ESPACO.p20, gap: ESPACO.p12 },
});
