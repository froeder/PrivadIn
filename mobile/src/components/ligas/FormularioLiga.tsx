import React, { useState } from "react";
import {
  GROUP_DESCRIPTION_MAX_LENGTH,
  GROUP_NAME_MAX_LENGTH,
  normalizeGroupName,
} from "../../services/groupService";
import { Botao, Campo, MensagemErro } from "../ui";

interface FormularioLigaProps {
  nomeInicial?: string;
  descricaoInicial?: string;
  ocupado: boolean;
  /** Falha devolvida ao enviar */
  erro: string | null;
  textoEnviar: string;
  textoEnviando: string;
  onEnviar: (nome: string, descricao: string) => void;
}

/** Nome e descrição, para criar e para editar. */
export default function FormularioLiga({
  nomeInicial = "",
  descricaoInicial = "",
  ocupado,
  erro,
  textoEnviar,
  textoEnviando,
  onEnviar,
}: FormularioLigaProps) {
  const [nome, setNome] = useState(nomeInicial);
  const [descricao, setDescricao] = useState(descricaoInicial);
  const [semNome, setSemNome] = useState(false);

  return (
    <>
      <Campo
        rotulo="Nome da liga"
        value={nome}
        onChangeText={(texto) => {
          setNome(texto);
          setSemNome(false);
        }}
        maxLength={GROUP_NAME_MAX_LENGTH}
        contador
        placeholder="Financeiro, 3º andar"
        erro={semNome ? "Dê um nome para a liga" : null}
      />
      <Campo
        rotulo="Descrição"
        ajuda="Opcional"
        value={descricao}
        onChangeText={setDescricao}
        maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
        contador
        multiline
        placeholder="Quem perder paga o café"
      />
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao
        ocupado={ocupado}
        onPress={() => {
          if (!normalizeGroupName(nome)) setSemNome(true);
          else onEnviar(nome, descricao);
        }}
      >
        {ocupado ? textoEnviando : textoEnviar}
      </Botao>
    </>
  );
}
