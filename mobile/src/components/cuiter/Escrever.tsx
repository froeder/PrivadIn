import React, { useState } from "react";
import { useTheme } from "../../hooks/useTheme";
import { CUITER_MAX_CHARS } from "../../services/cuiterService";
import { formatPoopcoins } from "../../services/poopcoinService";
import { mensagemDe } from "../../utils/erros";
import { Botao, Campo, MensagemErro, Texto } from "../ui";

interface EscreverProps {
  /** O que está sendo respondido. Sem ele, é um post novo. */
  trecho?: string;
  texto: string;
  onMudar: (texto: string) => void;
  custo: number;
  saldo: number;
  onEnviar: (texto: string) => Promise<void>;
  onOcupar: (ocupado: boolean) => void;
  onVerMoedas?: () => void;
}

/** Conteúdo do folheto de post e de resposta. */
export default function Escrever({
  trecho,
  texto,
  onMudar,
  custo,
  saldo,
  onEnviar,
  onOcupar,
  onVerMoedas,
}: EscreverProps) {
  const { colors } = useTheme();
  const [enviando, setEnviando] = useState(false);
  const [erroCampo, setErroCampo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const resposta = trecho !== undefined;
  const falta = custo - saldo;
  const preco = `${formatPoopcoins(custo)} PC`;

  const enviar = async () => {
    const limpo = texto.trim();
    if (!limpo) {
      setErroCampo("Escreva alguma coisa");
      return;
    }
    setErro(null);
    setEnviando(true);
    onOcupar(true);
    try {
      await onEnviar(limpo);
    } catch (err) {
      console.error("Erro ao publicar no Cuiter:", err);
      setErro(
        mensagemDe(
          err,
          `Nada foi ${resposta ? "enviado" : "publicado"} nem cobrado. Confira a conexão e tente de novo.`
        )
      );
      setEnviando(false);
    } finally {
      onOcupar(false);
    }
  };

  return (
    <>
      {resposta ? <Texto cor={colors.tinta2}>“{trecho}”</Texto> : null}
      <Campo
        rotulo={resposta ? "Sua resposta" : "O que você está pensando?"}
        value={texto}
        onChangeText={(novo) => {
          onMudar(novo);
          setErroCampo(null);
        }}
        maxLength={CUITER_MAX_CHARS}
        contador
        multiline
        autoFocus
        editable={!enviando}
        erro={erroCampo}
        ajuda={`Custa ${preco}. Você tem ${formatPoopcoins(saldo)}.`}
      />
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      {falta > 0 ? (
        <>
          <Botao desabilitado onPress={enviar}>
            {`${falta === 1 ? "Falta" : "Faltam"} ${formatPoopcoins(falta)} PC`}
          </Botao>
          <Texto cor={colors.tinta2}>Cada registro no trono rende poopcoins.</Texto>
          {onVerMoedas ? (
            <Botao tipo="contorno" onPress={onVerMoedas}>
              Ver Moedas
            </Botao>
          ) : null}
        </>
      ) : (
        <Botao ocupado={enviando} onPress={enviar}>
          {enviando
            ? resposta
              ? "Enviando"
              : "Publicando"
            : `${resposta ? "Responder" : "Publicar"} por ${preco}`}
        </Botao>
      )}
    </>
  );
}
