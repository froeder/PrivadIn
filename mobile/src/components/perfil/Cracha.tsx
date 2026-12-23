import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE, LARGURA_MAXIMA_FOLHA, RAIO, TOQUE_MINIMO, type Cores } from "../../theme";
import type { AppUser } from "../../types";
import { normalizeWonEditions } from "../../utils/editions";
import { formatNumber } from "../../utils/format";
import { nomeDe, nomeQuebravel } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import UserAvatar from "../UserAvatar";
import { Botao, Plaquinha, Texto } from "../ui";

const PLACAS_NO_CRACHA = 3;
const RETRATO = 84;

/** Crachá de louça pendurado na parede. */
function Pendurado({ parede, children }: { parede: keyof Cores; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={estilos.parede}>
      <View style={[estilos.cracha, { backgroundColor: colors.louca }]}>
        <View style={[estilos.furo, { backgroundColor: colors[parede] }]} />
        <View style={[estilos.fita, { backgroundColor: colors.tinta }]} />
        <View style={[estilos.gancho, { backgroundColor: colors.tinta }]} />
        {children}
      </View>
    </View>
  );
}

/** Enquanto o perfil carrega. */
export function CrachaVazio({ parede }: { parede: keyof Cores }) {
  const { colors } = useTheme();
  const cor = { backgroundColor: colors.bancada };
  return (
    <Pendurado parede={parede}>
      <View style={estilos.quem}>
        <View style={[estilos.retrato, cor]} />
        <View style={[estilos.nomes, estilos.barras]}>
          <View style={[estilos.barra, cor, { width: "80%" }]} />
          <View style={[estilos.barra, cor, { width: "50%" }]} />
        </View>
      </View>
      <View style={estilos.reserva} />
    </Pendurado>
  );
}

interface CrachaProps {
  user: AppUser;
  /** Visto por outra pessoa: mostra também o nome e se administra o app */
  colega?: boolean;
  parede: keyof Cores;
  chaveCopiada: boolean;
  onCopiarChave: () => void;
  /** Edição cuja disputa está sendo carregada */
  abrindo: number | null;
  onAbrirEdicao: (edicao: number) => void;
  onVerEdicoes: () => void;
}

/** Quem é a pessoa, com as edições vencidas em plaquinhas. */
export default function Cracha({
  user,
  colega,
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
  const nome = nomeDe(user);
  const detalhe = colega
    ? [user.name !== nome ? user.name : "", user.role === "admin" ? "Administra o app" : ""]
        .filter(Boolean)
        .join(". ")
    : "";
  const dias = user.currentDailyStreak ?? 0;

  return (
    <Pendurado parede={parede}>
      <View style={estilos.quem}>
        <UserAvatar
          avatar={user.avatar}
          badge={user.equippedBadge}
          name={nome}
          size={RETRATO}
          borderWidth={0}
          backgroundColor={colors[parede]}
          textColor={colors.tinta}
          fontFamily={FONTE.gabarito800}
        />
        <View style={estilos.nomes}>
          <Texto estilo="titulo" numberOfLines={3} style={estilos.nome}>
            {nomeQuebravel(nome)}
          </Texto>
          {detalhe ? (
            <Texto estilo="apoio" cor={colors.tinta2}>
              {detalhe}
            </Texto>
          ) : null}
          {user.equippedTitle ? <Texto>{user.equippedTitle}</Texto> : null}
          <Botao
            tipo="texto"
            onPress={onCopiarChave}
            rotulo={
              colega
                ? `Copiar a chave de ${nome} para enviar poopcoins`
                : "Copiar sua chave para receber poopcoins"
            }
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
            {colega
              ? "Ainda não venceu uma edição."
              : "Quem fecha a rodada na frente ganha uma plaquinha aqui."}
          </Texto>
        </View>
      )}
    </Pendurado>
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
  retrato: { width: RETRATO, height: RETRATO, borderRadius: RETRATO / 2 },
  barras: { gap: ESPACO.p12 },
  barra: { height: 16 },
  // Os números e as plaquinhas de um perfil comum
  reserva: { height: 132 },
  numeros: { flexDirection: "row", gap: ESPACO.p12 },
  numero: { flex: 1 },
  placas: { flexDirection: "row", flexWrap: "wrap", columnGap: ESPACO.p8 },
  placa: { minHeight: TOQUE_MINIMO, justifyContent: "center" },
  outras: { alignSelf: "flex-start" },
  semPlaca: { flexDirection: "row", alignItems: "center", gap: ESPACO.p12 },
  semPlacaTexto: { flex: 1 },
});
