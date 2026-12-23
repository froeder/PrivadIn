import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE, LARGURA_MAXIMA_FOLHA, RAIO, TOQUE_MINIMO, type Cores } from "../../theme";
import type { AppUser } from "../../types";
import { normalizeWonEditions } from "../../utils/editions";
import { formatNumber } from "../../utils/format";
import { toRoman } from "../../utils/roman";
import UserAvatar from "../UserAvatar";
import { Botao, Plaquinha, Texto } from "../ui";

const PLACAS_NO_CRACHA = 3;

interface CrachaProps {
  user: AppUser;
  parede: keyof Cores;
  chaveCopiada: boolean;
  onCopiarChave: () => void;
  /** Edição cuja disputa está sendo carregada */
  abrindo: number | null;
  onAbrirEdicao: (edicao: number) => void;
  onVerEdicoes: () => void;
}

/** Crachá de louça pendurado na parede, com as edições vencidas em plaquinhas. */
export default function Cracha({
  user,
  parede,
  chaveCopiada,
  onCopiarChave,
  abrindo,
  onAbrirEdicao,
  onVerEdicoes,
}: CrachaProps) {
  const { colors } = useTheme();
  const edicoes = normalizeWonEditions(user.wonEditions).reverse();
  const recentes = edicoes.slice(0, PLACAS_NO_CRACHA);
  const outras = edicoes.length - recentes.length;
  const nome = user.nickname || user.name || "Sem apelido";
  const dias = user.currentDailyStreak ?? 0;

  return (
    <View style={estilos.parede}>
      <View style={[estilos.cracha, { backgroundColor: colors.louca }]}>
        <View style={[estilos.furo, { backgroundColor: colors[parede] }]} />
        <View style={[estilos.fita, { backgroundColor: colors.tinta }]} />
        <View style={[estilos.gancho, { backgroundColor: colors.tinta }]} />

        <View style={estilos.quem}>
          <UserAvatar
            avatar={user.avatar}
            badge={user.equippedBadge}
            name={nome}
            size={84}
            borderWidth={0}
            backgroundColor={colors[parede]}
            textColor={colors.tinta}
            fontFamily={FONTE.gabarito800}
          />
          <View style={estilos.nomes}>
            <Texto estilo="titulo" numberOfLines={3} style={estilos.nome}>
              {nome}
            </Texto>
            {user.equippedTitle ? <Texto>{user.equippedTitle}</Texto> : null}
            <Botao
              tipo="texto"
              onPress={onCopiarChave}
              rotulo="Copiar sua chave para receber poopcoins"
              style={estilos.chave}
            >
              {chaveCopiada ? "Chave copiada" : "Copiar chave"}
            </Botao>
          </View>
        </View>

        {user.bio?.trim() ? <Texto>“{user.bio.trim()}”</Texto> : null}

        <View style={estilos.numeros}>
          <View accessible style={estilos.numero}>
            <Texto estilo="titulo" tabular>
              {formatNumber(user.totalPoints ?? 0)}
            </Texto>
            <Texto estilo="apoio" cor={colors.tinta2}>
              {user.totalPoints === 1 ? "ponto no total" : "pontos no total"}
            </Texto>
          </View>
          <View accessible style={estilos.numero}>
            <Texto estilo="titulo" tabular>
              {formatNumber(dias)}
            </Texto>
            <Texto estilo="apoio" cor={colors.tinta2}>
              {dias === 1 ? "dia seguido" : "dias seguidos"}
            </Texto>
          </View>
        </View>

        {recentes.length > 0 ? (
          <View>
            <View style={estilos.placas}>
              {recentes.map((edicao) => (
                <Pressable
                  key={edicao}
                  onPress={() => onAbrirEdicao(edicao)}
                  disabled={abrindo !== null}
                  accessibilityRole="button"
                  accessibilityLabel={`Edição ${toRoman(edicao)}, vencida. Ver a disputa`}
                  accessibilityState={{ busy: abrindo === edicao }}
                  style={({ pressed }) => [
                    estilos.placa,
                    (pressed || abrindo === edicao) && { opacity: 0.6 },
                  ]}
                >
                  <Plaquinha texto={toRoman(edicao)} />
                </Pressable>
              ))}
            </View>
            {outras > 0 ? (
              <Botao tipo="texto" onPress={onVerEdicoes} style={estilos.outras}>
                {`e mais ${outras} ${outras === 1 ? "edição vencida" : "edições vencidas"}`}
              </Botao>
            ) : (
              <Texto estilo="apoio" cor={colors.tinta2}>
                {edicoes.length === 1 ? "edição vencida" : "edições vencidas"}
              </Texto>
            )}
          </View>
        ) : (
          <View style={estilos.semPlaca}>
            <Plaquinha vazia />
            <Texto estilo="apoio" cor={colors.tinta2} style={estilos.semPlacaTexto}>
              Quem fecha a rodada na frente ganha uma plaquinha aqui.
            </Texto>
          </View>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  parede: {
    width: "100%",
    maxWidth: LARGURA_MAXIMA_FOLHA,
    alignSelf: "center",
    paddingHorizontal: ESPACO.p20,
    paddingTop: 34,
    paddingBottom: ESPACO.p24,
  },
  cracha: {
    gap: ESPACO.p16,
    paddingTop: ESPACO.p32,
    paddingHorizontal: ESPACO.p20,
    paddingBottom: ESPACO.p16,
    borderRadius: RAIO.cracha,
  },
  furo: {
    position: "absolute",
    top: 10,
    alignSelf: "center",
    width: 52,
    height: 9,
    borderRadius: 5,
  },
  // Desce do gancho na parede e some dentro do furo
  gancho: {
    position: "absolute",
    top: -30,
    alignSelf: "center",
    width: 44,
    height: 9,
    borderRadius: 4.5,
  },
  fita: { position: "absolute", top: -26, alignSelf: "center", width: 22, height: 41 },
  quem: { flexDirection: "row", alignItems: "center", gap: ESPACO.p16 },
  nomes: { flex: 1, alignItems: "flex-start" },
  nome: { fontSize: 25, lineHeight: 29 },
  chave: { marginBottom: -ESPACO.p8 },
  numeros: { flexDirection: "row", gap: ESPACO.p12 },
  numero: { flex: 1 },
  placas: { flexDirection: "row", flexWrap: "wrap", columnGap: ESPACO.p8 },
  placa: { minHeight: TOQUE_MINIMO, justifyContent: "center" },
  outras: { alignSelf: "flex-start" },
  semPlaca: { flexDirection: "row", alignItems: "center", gap: ESPACO.p12 },
  semPlacaTexto: { flex: 1 },
});
