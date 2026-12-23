import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Bell } from "lucide-react-native";
import { useShell } from "../../contexts/ShellContext";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE, TINTA_FIXA } from "../../theme";
import UserAvatar from "../UserAvatar";
import BotaoIcone from "./BotaoIcone";
import Texto from "./Texto";

export const ALTURA_CABECALHO = 56;

interface CabecalhoProps {
  titulo: string;
  apoio?: string;
  /** Ações da tela, antes do sino */
  acoes?: React.ReactNode;
  /** Página dentro de um ambiente: a seta entra no lugar do sino e do avatar */
  onVoltar?: () => void;
  rotuloVoltar?: string;
  /** No Perfil o avatar já está no crachá */
  semAvatar?: boolean;
  /** Sobre fundo de tinta, o texto e a seta ficam claros. Só com `onVoltar`. */
  naTinta?: boolean;
}

/** Título do ambiente, sino e avatar. Fica direto sobre a parede. */
export default function Cabecalho({
  titulo,
  apoio,
  acoes,
  onVoltar,
  rotuloVoltar = "Voltar",
  semAvatar,
  naTinta,
}: CabecalhoProps) {
  const { colors } = useTheme();
  const cor = naTinta ? TINTA_FIXA.texto : colors.tinta;
  const insets = useSafeAreaInsets();
  const { usuario, naoLidas, abrirNotificacoes, irPara } = useShell();

  return (
    <View style={[estilos.linha, onVoltar && estilos.comVoltar, { marginTop: insets.top }]}>
      {onVoltar ? (
        <BotaoIcone rotulo={rotuloVoltar} onPress={onVoltar}>
          <ArrowLeft size={24} color={cor} strokeWidth={2.25} />
        </BotaoIcone>
      ) : null}
      <View style={estilos.titulos}>
        <Texto
          estilo="titulo"
          cor={cor}
          accessibilityRole="header"
          numberOfLines={1}
          style={estilos.titulo}
        >
          {titulo}
        </Texto>
        {apoio ? (
          <Texto cor={cor} numberOfLines={1} style={estilos.apoio}>
            {apoio}
          </Texto>
        ) : null}
      </View>
      {acoes}
      {onVoltar ? null : (
        <BotaoIcone
          rotulo={
            naoLidas > 0
              ? `Notificações, ${naoLidas} ${naoLidas === 1 ? "nova" : "novas"}`
              : "Notificações"
          }
          onPress={abrirNotificacoes}
          marcado={naoLidas > 0}
        >
          <Bell size={24} color={colors.tinta} strokeWidth={2.25} />
        </BotaoIcone>
      )}
      {usuario && !onVoltar && !semAvatar ? (
        <Pressable
          onPress={() => irPara("profile")}
          accessibilityRole="button"
          accessibilityLabel="Seu perfil"
          style={({ pressed }) => [estilos.avatar, pressed && { opacity: 0.7 }]}
        >
          <UserAvatar
            avatar={usuario.avatar}
            badge={usuario.equippedBadge}
            name={usuario.name}
            size={36}
            borderWidth={0}
            backgroundColor={colors.louca}
            textColor={colors.tinta}
            fontFamily={FONTE.gabarito800}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    alignItems: "center",
    height: ALTURA_CABECALHO,
    paddingLeft: ESPACO.p20,
    paddingRight: ESPACO.p8,
  },
  comVoltar: { gap: ESPACO.p4, paddingLeft: ESPACO.p8 },
  titulos: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: 10 },
  titulo: { flexShrink: 0 },
  apoio: { flexShrink: 1 },
  avatar: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
