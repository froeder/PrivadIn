import React, { useState } from "react";
import { LIMITE } from "../../hooks/useAdministracao";
import type { RegistrationAttempt, RegistrationAttemptStatus } from "../../types";
import { formatarQuando } from "../../utils/date";
import { Abas, Linha, Vazio } from "../ui";
import { Fim, Nada } from "./Busca";
import Carregado from "./Carregado";
import type { AreaProps } from "./tipos";

type Filtro = "todos" | RegistrationAttemptStatus;

const SITUACOES: Record<RegistrationAttemptStatus, { nome: string; frase: string }> = {
  account_created: { nome: "Criadas", frase: "Conta criada" },
  failed: { nome: "Falhas", frase: "Não criou a conta" },
  code_requested: { nome: "Código pedido", frase: "Pediu o código" },
  invalid_code: { nome: "Código errado", frase: "Código errado" },
};

export default function Cadastros({ carga, onTentar }: AreaProps) {
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const lista = (tentativas: RegistrationAttempt[]) => {
    if (tentativas.length === 0) {
      return (
        <Vazio
          titulo="Nenhum cadastro ainda"
          texto="Cada tentativa de criar conta aparece aqui, com o que deu certo ou errado."
        />
      );
    }
    // Só as situações que existem na lista: o app de hoje grava duas das quatro
    const filtros = [
      { valor: "todos" as Filtro, nome: "Todos" },
      ...(Object.keys(SITUACOES) as RegistrationAttemptStatus[])
        .filter((valor) => valor === filtro || tentativas.some(({ status }) => status === valor))
        .map((valor) => ({ valor: valor as Filtro, nome: SITUACOES[valor].nome })),
    ];
    const visiveis = tentativas.filter(({ status }) => filtro === "todos" || status === filtro);
    return (
      <>
        <Abas opcoes={filtros} atual={filtro} onTrocar={setFiltro} />
        {visiveis.length === 0 ? <Nada termo="">Nenhuma tentativa assim.</Nada> : null}
        {visiveis.map(({ id, email, status, createdAt, message, ...resto }) => {
          const codigo = resto.groupCodeProvided || resto.approvalCodeProvided;
          const frase = SITUACOES[status]?.frase ?? "Situação desconhecida";
          return (
            <Linha
              key={id}
              titulo={email || "Sem e-mail"}
              apoio={[
                [
                  frase,
                  codigo ? `código ${codigo}` : "",
                  formatarQuando(createdAt).toLowerCase(),
                ]
                  .filter(Boolean)
                  .join(", "),
                // "Conta criada com aceite dos termos." só repete a situação
                message?.startsWith(frase) ? "" : message,
              ]
                .filter(Boolean)
                .join("\n")}
            />
          );
        })}
        {tentativas.length >= LIMITE.cadastros ? (
          <Fim>{`As ${LIMITE.cadastros} tentativas mais recentes.`}</Fim>
        ) : null}
      </>
    );
  };

  return (
    <Carregado dados={carga.cadastros} falha="Os cadastros não carregaram" onTentar={onTentar}>
      {lista}
    </Carregado>
  );
}
