import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { LIMITE } from "../../hooks/useAdministracao";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { removePoopLogAsAdmin } from "../../services/adminService";
import { ESPACO } from "../../theme";
import type { PoopLog } from "../../types";
import { contem } from "../../utils/busca";
import { formatCurrency } from "../../utils/currency";
import { formatNumber, formatarDuracao } from "../../utils/format";
import { duracaoDe, ganhoDe, pontosDe, poopcoinsDe, quandoFoi } from "../../utils/sessoes";
import { notaDe } from "../historico";
import { Folheto, Linha, Texto, Vazio } from "../ui";
import Busca, { Fim, Nada } from "./Busca";
import Carregado from "./Carregado";
import Confirmacao from "./Confirmacao";
import type { AreaProps } from "./tipos";

/** Para registro antigo sem valor, de quem nunca preencheu o salário */
const HORA_PADRAO = 17.05;

export default function Registros({ admin, carga, onTentar, avisar, nome }: AreaProps) {
  const { colors } = useTheme();
  const [termo, setTermo] = useState("");
  const [aberto, setAberto] = useState<PoopLog | null>(null);
  const envio = useEnvio();

  const autor = (log: PoopLog) => nome(log.userId, log.userName);
  const ganho = (log: PoopLog) =>
    formatCurrency(
      ganhoDe(
        log,
        carga.pessoas?.find(({ uid }) => uid === log.userId)?.hourlyRate || HORA_PADRAO
      )
    );

  const excluir = async (log: PoopLog) => {
    const deu = await envio.enviar(
      () => removePoopLogAsAdmin(admin, log),
      "O registro não foi excluído. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setAberto(null);
    avisar(`Registro de ${autor(log)} excluído.`);
  };

  const lista = (logs: PoopLog[]) => {
    if (logs.length === 0) {
      return (
        <Vazio titulo="Nenhum registro ainda" texto="Quando alguém registrar no Trono, aparece aqui." />
      );
    }
    const achados = logs.filter((log) => contem(termo, [autor(log), log.userName, notaDe(log)]));
    return (
      <>
        <Busca
          rotulo="Buscar registro"
          dica="Quem registrou ou observação"
          termo={termo}
          onTermo={setTermo}
        />
        {achados.length === 0 ? <Nada termo={termo}>Nenhum registro.</Nada> : null}
        {achados.map((log) => {
          const nota = notaDe(log);
          const poopcoins = poopcoinsDe(log);
          return (
            <Linha
              key={log.id}
              titulo={autor(log)}
              apoio={[
                `${quandoFoi(log)}, ${formatarDuracao(duracaoDe(log), true)}`,
                nota ? `“${nota}”` : "",
              ]
                .filter(Boolean)
                .join("\n")}
              valor={`+${formatNumber(pontosDe(log))}`}
              apoioValor={poopcoins > 0 ? `+${poopcoins} PC` : undefined}
              onPress={() => {
                envio.setErro(null);
                setAberto(log);
              }}
            />
          );
        })}
        {logs.length >= LIMITE.registros ? (
          <Fim>{`Os ${LIMITE.registros} registros mais recentes.`}</Fim>
        ) : null}
      </>
    );
  };

  const detalhes = (log: PoopLog) => {
    const poopcoins = poopcoinsDe(log);
    const nota = notaDe(log);
    const saiu = carga.pessoas && !carga.pessoas.some(({ uid }) => uid === log.userId);
    return (
      <Confirmacao
        acao="Excluir registro"
        fazendo="Excluindo"
        perigo
        envio={envio}
        onConfirmar={() => excluir(log)}
        onCancelar={() => setAberto(null)}
      >
        <Texto>
          {quandoFoi(log)}, {formatarDuracao(duracaoDe(log), true)}, {ganho(log)} na teoria
        </Texto>
        {nota ? <Texto>“{nota}”</Texto> : null}
        {saiu ? (
          <Texto>A conta de quem registrou não existe mais. Só o registro sai.</Texto>
        ) : (
          <>
            <Texto forte style={estilos.perde}>
              Se excluir, {autor(log)} perde
            </Texto>
            <View style={estilos.sangria}>
              <Linha
                titulo="Pontos"
                apoio={log.isWeeklyActive ? "Dos totais e da semana" : "Só dos totais"}
                valor={`−${formatNumber(pontosDe(log))}`}
              />
              {poopcoins > 0 ? <Linha titulo="Poopcoins" valor={`−${poopcoins}`} /> : null}
            </View>
          </>
        )}
        <Texto cor={colors.tinta2}>Não dá para desfazer.</Texto>
      </Confirmacao>
    );
  };

  return (
    <>
      <Carregado dados={carga.registros} falha="Os registros não carregaram" onTentar={onTentar}>
        {lista}
      </Carregado>
      <Folheto
        aberto={aberto !== null}
        titulo={aberto ? `Registro de ${autor(aberto)}` : ""}
        onFechar={() => {
          if (!envio.ocupado) setAberto(null);
        }}
      >
        {aberto ? detalhes(aberto) : null}
      </Folheto>
    </>
  );
}

const estilos = StyleSheet.create({
  perde: { marginTop: ESPACO.p8 },
  sangria: { marginHorizontal: -ESPACO.p20 },
});
