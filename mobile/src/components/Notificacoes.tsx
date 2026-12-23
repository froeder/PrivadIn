import React from "react";
import { StyleSheet, View } from "react-native";
import type { PoopNotification } from "../hooks/usePoopNotifications";
import { useTheme } from "../hooks/useTheme";
import { formatTimeAgo } from "../services/cuiterService";
import { ESPACO } from "../theme";
import Moeda from "./moedas/Moeda";
import { Botao, Folheto, Linha, Pictograma, Secao, Texto, Vazio } from "./ui";

interface NotificacoesProps {
  aberto: boolean;
  avisos: PoopNotification[];
  permissao: string;
  onFechar: () => void;
  onLimpar: () => void;
  onPedirPermissao: () => void;
  onEscolher: (aviso: PoopNotification) => void;
}

/** O que chegou enquanto o app estava aberto. Vira lido quando o painel fecha. */
export default function Notificacoes({
  aberto,
  avisos,
  permissao,
  onFechar,
  onLimpar,
  onPedirPermissao,
  onEscolher,
}: NotificacoesProps) {
  const { colors } = useTheme();
  const novos = avisos.filter((aviso) => !aviso.read);
  const vistos = avisos.filter((aviso) => aviso.read);

  const linha = (aviso: PoopNotification) => {
    const quando = formatTimeAgo(aviso.timestamp);
    const valor = aviso.points
      ? `+${aviso.points.toLocaleString("pt-BR")} pts`
      : aviso.amount
        ? `+${aviso.amount.toLocaleString("pt-BR")} PC`
        : undefined;
    return (
      <Linha
        key={aviso.id}
        destaque={!aviso.read}
        inicio={
          <View style={estilos.sinal}>
            {aviso.type === "poopcoin" ? (
              <Moeda tamanho={24} />
            ) : (
              <Pictograma nome="trono" cor={colors.tinta} tamanho={24} />
            )}
          </View>
        }
        titulo={aviso.title}
        apoio={[aviso.message, quando].filter(Boolean).join(", ")}
        valor={valor}
        onPress={() => onEscolher(aviso)}
        rotulo={[aviso.title, valor, aviso.message, quando].filter(Boolean).join(", ")}
      />
    );
  };

  return (
    <Folheto aberto={aberto} titulo="Notificações" onFechar={onFechar}>
      {permissao === "default" ? (
        <View style={estilos.permissao}>
          <Texto>O navegador pode avisar quando um colega pontuar.</Texto>
          <Botao tipo="contorno" onPress={onPedirPermissao}>
            Ativar avisos no navegador
          </Botao>
        </View>
      ) : null}

      {avisos.length > 0 ? (
        <>
          <View style={estilos.topo}>
            <Texto estilo="apoio" cor={colors.tinta2} style={estilos.explicacao}>
              As 30 últimas, só neste aparelho.
            </Texto>
            <Botao tipo="texto" rotulo="Limpar notificações" onPress={onLimpar}>
              Limpar
            </Botao>
          </View>
          <View style={estilos.lista}>
            {novos.length > 0 ? (
              <>
                <Secao titulo={novos.length === 1 ? "1 nova" : `${novos.length} novas`}>
                  {novos.map(linha)}
                </Secao>
                {vistos.length > 0 ? <Secao titulo="Já vistas">{vistos.map(linha)}</Secao> : null}
              </>
            ) : (
              <View style={[estilos.semSecao, { borderTopColor: colors.rejunte }]}>
                {vistos.map(linha)}
              </View>
            )}
          </View>
        </>
      ) : (
        <View style={estilos.lista}>
          <Vazio
            titulo="Nada por enquanto"
            texto="Com o app aberto, os pontos dos colegas e as poopcoins que você recebe aparecem aqui."
          />
        </View>
      )}

      <Botao tipo="contorno" onPress={onFechar}>
        Fechar
      </Botao>
    </Folheto>
  );
}

const estilos = StyleSheet.create({
  permissao: { gap: ESPACO.p12, marginBottom: ESPACO.p8 },
  topo: { flexDirection: "row", alignItems: "center", gap: ESPACO.p20 },
  explicacao: { flex: 1 },
  // As linhas vão de ponta a ponta do painel
  lista: { marginHorizontal: -ESPACO.p20, marginTop: -ESPACO.p12, marginBottom: ESPACO.p8 },
  semSecao: { marginTop: ESPACO.p12, borderTopWidth: 1.5 },
  sinal: { width: 28, alignItems: "center" },
});
