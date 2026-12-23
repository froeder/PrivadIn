import React from "react";
import { Botao, Carregando, Vazio } from "../ui";

interface CarregadoProps<T> {
  /** Indefinido enquanto não chega; nulo quando falhou */
  dados: T | null | undefined;
  /** "Os usuários não carregaram" */
  falha: string;
  onTentar: () => void;
  children: (dados: T) => React.ReactNode;
}

export default function Carregado<T>({ dados, falha, onTentar, children }: CarregadoProps<T>) {
  if (dados === undefined) return <Carregando linhas={6} />;
  if (dados === null) {
    return (
      <Vazio titulo={falha} texto="Confira a conexão e tente de novo.">
        <Botao onPress={onTentar}>Tentar de novo</Botao>
      </Vazio>
    );
  }
  return <>{children(dados)}</>;
}
