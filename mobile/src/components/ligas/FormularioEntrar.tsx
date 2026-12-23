import React, { useState } from "react";
import * as Clipboard from "expo-clipboard";
import { Botao, Campo, Texto } from "../ui";

interface FormularioEntrarProps {
  ocupado: boolean;
  erro: string | null;
  onEnviar: (codigo: string) => void;
}

export default function FormularioEntrar({ ocupado, erro, onEnviar }: FormularioEntrarProps) {
  const [codigo, setCodigo] = useState("");
  const [vazio, setVazio] = useState(false);
  // O erro do envio vale para o código que foi enviado, não para o que está sendo corrigido
  const [mexeu, setMexeu] = useState(false);

  const trocar = (texto: string) => {
    setCodigo(texto.toUpperCase());
    setVazio(false);
    setMexeu(true);
  };

  const colar = async () => {
    try {
      const texto = await Clipboard.getStringAsync();
      if (texto) trocar(texto.trim());
    } catch {
      // Sem acesso à área de transferência: a pessoa digita
    }
  };

  return (
    <>
      <Texto>Peça o código a quem criou a liga. São 8 letras e números.</Texto>
      <Campo
        rotulo="Código da liga"
        value={codigo}
        onChangeText={trocar}
        maxLength={32}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="ABCD2345"
        erro={vazio ? "Digite ou cole o código" : mexeu ? null : erro}
        fim={
          <Botao tipo="texto" onPress={colar} rotulo="Colar código">
            Colar
          </Botao>
        }
      />
      <Botao
        ocupado={ocupado}
        onPress={() => {
          if (!codigo.trim()) {
            setVazio(true);
            return;
          }
          setMexeu(false);
          onEnviar(codigo);
        }}
      >
        {ocupado ? "Entrando" : "Entrar na liga"}
      </Botao>
    </>
  );
}
