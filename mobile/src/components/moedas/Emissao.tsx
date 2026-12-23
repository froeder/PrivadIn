import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, LINHA } from "../../theme";
import type { PoopcoinSupplySummary } from "../../types";
import { formatPoopcoins } from "../../services/poopcoinService";
import { Carregando, Linha, Secao, Texto } from "../ui";

interface EmissaoProps {
  oferta: PoopcoinSupplySummary | null;
  regras: { poopcoinsPerLog: number; cuiterPostCost: number } | null;
}

/** 0,04% no lugar de "0%", porque a emissão ainda é pequena perto do teto. */
function porcentagem(parte: number, total: number): string {
  const valor = (parte / (total || 1)) * 100;
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: valor < 1 ? 2 : 1 })}%`;
}

export default function Emissao({ oferta, regras }: EmissaoProps) {
  const { colors } = useTheme();
  if (!oferta) return <Carregando linhas={5} />;

  const { totalSupply, mintedSupply, burnedSupply, availableSupply } = oferta;
  const emitida = porcentagem(mintedSupply, totalSupply);
  const largura = Math.min(100, Math.max(1, (mintedSupply / (totalSupply || 1)) * 100));

  return (
    <View style={estilos.bloco}>
      <View
        accessible
        accessibilityLabel={`${emitida} do teto de ${formatPoopcoins(totalSupply)} poopcoins já saiu`}
        style={estilos.resumo}
      >
        <Texto estilo="numero" tabular>
          {emitida}
        </Texto>
        <Texto>do teto de {formatPoopcoins(totalSupply)} poopcoins já saiu</Texto>
        <View style={[estilos.barra, { borderColor: colors.tinta }]}>
          <View style={{ width: `${largura}%`, backgroundColor: colors.tinta }} />
        </View>
      </View>

      <Linha titulo="Emitidas" apoio="Desde o começo" valor={formatPoopcoins(mintedSupply)} />
      <Linha
        titulo="Queimadas"
        apoio="Gastas na Loja e no Cuiter"
        valor={formatPoopcoins(burnedSupply)}
      />
      <Linha titulo="Disponíveis" apoio="Ainda podem sair" valor={formatPoopcoins(availableSupply)} />

      {regras ? (
        <Secao titulo="Quanto entra e quanto sai">
          <Linha titulo="Registro no trono" valor={`+${formatPoopcoins(regras.poopcoinsPerLog)}`} />
          <Linha titulo="Post no Cuiter" valor={`−${formatPoopcoins(regras.cuiterPostCost)}`} />
        </Secao>
      ) : null}

      <Secao titulo="Como funciona">
        <View style={estilos.texto}>
          <Texto>
            Cada movimentação vira um bloco, ligado ao anterior por um hash SHA-256. O extrato da
            firma mostra os mais recentes.
          </Texto>
          <Texto>
            A oferta para em {formatPoopcoins(totalSupply)}. Quando acabar, acabou.
          </Texto>
          <Texto>
            O que você gasta na Loja e no Cuiter é queimado: sai de circulação e não volta.
          </Texto>
        </View>
      </Secao>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingBottom: ESPACO.p32 },
  resumo: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p12, paddingBottom: ESPACO.p20 },
  barra: { flexDirection: "row", height: 20, borderWidth: LINHA, marginTop: ESPACO.p12 },
  texto: { paddingHorizontal: ESPACO.p20, gap: ESPACO.p12 },
});
