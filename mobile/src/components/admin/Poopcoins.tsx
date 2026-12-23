import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { LIMITE } from "../../hooks/useAdministracao";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import {
  MAX_REASON_LENGTH,
  migratePoopcoinsForLogs,
  recalculatePoopcoinSupply,
  reversePoopcoinTransaction,
} from "../../services/poopcoinService";
import { ESPACO } from "../../theme";
import type { PoopcoinTransaction } from "../../types";
import { formatarQuando } from "../../utils/date";
import { formatNumber, formatPoopcoins } from "../../utils/format";
import { descreverMovimentacao, hashCurto } from "../../utils/movimentacao";
import { Botao, Campo, Folheto, Linha, MensagemErro, Secao, Texto, Vazio } from "../ui";
import { Fim } from "./Busca";
import Carregado from "./Carregado";
import Confirmacao from "./Confirmacao";
import type { AreaProps } from "./tipos";

/** Quantos registros o serviço paga por vez */
const POR_VEZ = 25;

type Painel =
  | { tipo: "recalcular" }
  /** Sem a movimentação, a pessoa cola o hash */
  | { tipo: "estornar"; tx?: PoopcoinTransaction }
  | null;

const contar = (total: number) =>
  `${total} ${total === 1 ? "registro" : "registros"}`;

export default function Poopcoins({ admin, carga, onTentar, avisar, nome }: AreaProps) {
  const { colors } = useTheme();
  const [painel, setPainel] = useState<Painel>(null);
  const [hash, setHash] = useState("");
  const [motivo, setMotivo] = useState("");
  const [copia, setCopia] = useState<"feita" | "falhou" | null>(null);
  const envio = useEnvio();
  const pagamento = useEnvio();

  const abrir = (qual: Painel) => {
    envio.setErro(null);
    setHash(qual?.tipo === "estornar" ? (qual.tx?.hash ?? "") : "");
    setMotivo("");
    setCopia(null);
    setPainel(qual);
  };

  const fechar = () => {
    if (!envio.ocupado) setPainel(null);
  };

  const recalcular = async () => {
    const deu = await envio.enviar(
      () => recalculatePoopcoinSupply(admin),
      "A emissão não foi recalculada. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setPainel(null);
    avisar("Emissão recalculada.");
  };

  const estornar = async () => {
    const deu = await envio.enviar(
      () => reversePoopcoinTransaction(admin, hash, motivo),
      "Nada foi estornado. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setPainel(null);
    avisar("Movimentação estornada.");
  };

  // Sem a conta de quem registrou não há a quem pagar: o serviço pula, e a tela não promete
  const contas = carga.pessoas && new Set(carga.pessoas.map(({ uid }) => uid));
  const semPoopcoins =
    contas &&
    carga.registros?.filter(
      ({ poopcoinTransactionHash, poopcoinsEarned, userId }) =>
        !poopcoinTransactionHash && poopcoinsEarned == null && contas.has(userId)
    );
  const vez = Math.min(POR_VEZ, semPoopcoins?.length ?? 0);

  const pagar = () =>
    pagamento.enviar(async () => {
      const pagos = await migratePoopcoinsForLogs(admin, semPoopcoins ?? []);
      avisar(
        pagos > 0 ? `${contar(pagos)} em dia com as poopcoins.` : "Nenhum registro faltava receber."
      );
    }, "Nem todos os registros receberam. Confira a conexão e tente de novo.");

  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(hash);
      setCopia("feita");
    } catch {
      setCopia("falhou");
    }
  };

  const descrever = (tx: PoopcoinTransaction) =>
    descreverMovimentacao(tx, "", (uid) => nome(uid), true);

  const estorno = (tx?: PoopcoinTransaction) => {
    const jaFoi = tx?.status === "reversed" || Boolean(tx?.reversedByTransactionHash);
    const ehEstorno = tx?.type === "reversal";
    const { titulo, apoio, recado, valor } = tx
      ? descrever(tx)
      : { titulo: "", apoio: "", recado: "", valor: "" };
    const resumo = tx ? (
      <>
        <View style={estilos.sangria}>
          <Linha
            titulo={titulo}
            apoio={[apoio, recado ? `“${recado}”` : "", formatarQuando(tx.createdAt)]
              .filter(Boolean)
              .join("\n")}
            valor={valor}
          />
          <Linha
            titulo="Hash"
            apoio={copia === "falhou" ? tx.hash : hashCurto(tx.hash)}
            valor={copia === "feita" ? "Copiado" : copia === "falhou" ? undefined : "Copiar"}
            rotulo={copia === "feita" ? "Hash copiado" : "Copiar hash"}
            onPress={copiar}
          />
        </View>
        {copia === "falhou" ? (
          <MensagemErro>Não deu para copiar. O hash inteiro está logo acima.</MensagemErro>
        ) : null}
      </>
    ) : null;

    if (jaFoi || ehEstorno) {
      return (
        <>
          {resumo}
          <Texto>
            {jaFoi
              ? "Esta movimentação já foi estornada."
              : "Um estorno não pode ser estornado. Para compensar, ajuste as poopcoins da pessoa em Usuários."}
          </Texto>
          <Botao tipo="contorno" onPress={fechar}>
            Fechar
          </Botao>
        </>
      );
    }

    return (
      <Confirmacao
        acao="Estornar"
        fazendo="Estornando"
        perigo
        falta={!hash.trim() ? "Falta o hash" : !motivo.trim() ? "Falta o motivo" : null}
        envio={envio}
        onConfirmar={estornar}
        onCancelar={fechar}
      >
        {resumo}
        {tx ? null : (
          <Campo
            rotulo="Hash da movimentação"
            ajuda="Toque em uma linha do extrato para copiar."
            value={hash}
            onChangeText={setHash}
            autoCapitalize="none"
            autoCorrect={false}
          />
        )}
        <Campo
          rotulo="Motivo do estorno"
          ajuda="Aparece no extrato da firma."
          value={motivo}
          onChangeText={setMotivo}
          placeholder="Enviada para a pessoa errada"
          maxLength={MAX_REASON_LENGTH}
          contador
          multiline
        />
        <Texto cor={colors.tinta2}>
          As poopcoins voltam para onde estavam. O estorno entra no extrato e não pode ser desfeito.
        </Texto>
      </Confirmacao>
    );
  };

  return (
    <>
      <Secao titulo="Emissão">
        <Carregado dados={carga.emissao} falha="A emissão não carregou" onTentar={onTentar}>
          {({ totalSupply, mintedSupply, burnedSupply, circulatingSupply, availableSupply }) => (
            <>
              <Linha
                titulo="Emitidas"
                apoio={`De um teto de ${formatPoopcoins(totalSupply)}`}
                valor={formatPoopcoins(mintedSupply)}
              />
              <Linha
                titulo="Queimadas"
                apoio="Gastas na Loja e no Cuiter"
                valor={formatPoopcoins(burnedSupply)}
              />
              <Linha
                titulo="Em circulação"
                apoio="No saldo das pessoas"
                valor={formatPoopcoins(circulatingSupply)}
              />
              <Linha
                titulo="Disponíveis"
                apoio="Ainda podem sair"
                valor={formatPoopcoins(availableSupply)}
              />
              <View style={estilos.bloco}>
                <Botao tipo="contorno" onPress={() => abrir({ tipo: "recalcular" })}>
                  Recalcular a emissão
                </Botao>
              </View>
            </>
          )}
        </Carregado>
      </Secao>

      <Secao titulo="Registros sem poopcoins">
        <Carregado
          dados={carga.registros === null ? null : semPoopcoins}
          falha="Os registros não carregaram"
          onTentar={onTentar}
        >
          {(pendentes) => (
            <View style={[estilos.bloco, estilos.semTopo]}>
              <Texto>
                {pendentes.length === 0
                  ? `Nenhum a pagar entre os ${LIMITE.registros} registros mais recentes.`
                  : `${contar(pendentes.length)} dos ${LIMITE.registros} mais recentes ${
                      pendentes.length === 1 ? "é" : "são"
                    } de antes das poopcoins e não ${pendentes.length === 1 ? "rendeu" : "renderam"} nada.`}
              </Texto>
              {pagamento.erro ? <MensagemErro>{pagamento.erro}</MensagemErro> : null}
              {vez > 0 || pagamento.ocupado ? (
                <Botao tipo="contorno" ocupado={pagamento.ocupado} onPress={pagar}>
                  {pagamento.ocupado ? "Pagando" : `Pagar ${contar(vez)}`}
                </Botao>
              ) : null}
            </View>
          )}
        </Carregado>
      </Secao>

      <Secao
        titulo="Extrato da firma"
        acao={
          <Botao tipo="texto" onPress={() => abrir({ tipo: "estornar" })}>
            Estornar pelo hash
          </Botao>
        }
      >
        <Carregado
          dados={carga.movimentacoes}
          falha="O extrato não carregou"
          onTentar={onTentar}
        >
          {(movimentacoes) =>
            movimentacoes.length === 0 ? (
              <Vazio
                titulo="Nenhuma movimentação"
                texto="Ganhos, gastos e envios da firma aparecem aqui."
              />
            ) : (
              <>
                {movimentacoes.map((tx) => {
                  const { titulo, apoio, recado, valor } = descrever(tx);
                  return (
                    <Linha
                      key={tx.id || tx.hash}
                      titulo={titulo}
                      apoio={[
                        apoio,
                        recado ? `“${recado}”` : "",
                        `${formatarQuando(tx.createdAt)}, bloco ${formatNumber(tx.sequence ?? 0)}${
                          tx.status === "reversed" ? ", estornada" : ""
                        }`,
                      ]
                        .filter(Boolean)
                        .join("\n")}
                      valor={valor}
                      onPress={() => abrir({ tipo: "estornar", tx })}
                    />
                  );
                })}
                {movimentacoes.length >= LIMITE.movimentacoes ? (
                  <Fim>{`As ${LIMITE.movimentacoes} movimentações mais recentes.`}</Fim>
                ) : null}
              </>
            )
          }
        </Carregado>
      </Secao>

      <Folheto
        aberto={painel !== null}
        titulo={
          painel?.tipo === "recalcular"
            ? "Recalcular a emissão?"
            : painel?.tx
              ? "Movimentação"
              : "Estornar pelo hash"
        }
        onFechar={fechar}
      >
        {painel?.tipo === "recalcular" ? (
          <Confirmacao
            acao="Recalcular"
            fazendo="Recalculando"
            perigo
            envio={envio}
            onConfirmar={recalcular}
            onCancelar={fechar}
          >
            <Texto>
              O total emitido passa a ser a soma do saldo de todo mundo hoje, e as queimadas voltam
              a zero. O saldo das pessoas não muda.
            </Texto>
            <Texto cor={colors.tinta2}>
              Use quando os números acima não baterem com os saldos. Não dá para desfazer.
            </Texto>
          </Confirmacao>
        ) : null}
        {painel?.tipo === "estornar" ? estorno(painel.tx) : null}
      </Folheto>
    </>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: ESPACO.p20, paddingTop: ESPACO.p12, gap: ESPACO.p12 },
  semTopo: { paddingTop: 0 },
  sangria: { marginHorizontal: -ESPACO.p20 },
});
