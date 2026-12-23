import React from "react";
import { ChevronRight } from "lucide-react-native";
import { useTheme } from "../../hooks/useTheme";
import { toRoman } from "../../utils/roman";
import { Linha, Plaquinha } from "../ui";

interface EdicoesProps {
  /** Da mais recente para a mais antiga */
  edicoes: number[];
  abrindo: number | null;
  onAbrir: (edicao: number) => void;
}

export default function Edicoes({ edicoes, abrindo, onAbrir }: EdicoesProps) {
  const { colors } = useTheme();
  return (
    <>
      {edicoes.map((edicao) => (
        <Linha
          key={edicao}
          inicio={<Plaquinha />}
          titulo={`Edição ${toRoman(edicao)}`}
          apoio={abrindo === edicao ? "Abrindo a disputa" : "Ver a disputa"}
          onPress={() => onAbrir(edicao)}
          fim={<ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />}
        />
      ))}
    </>
  );
}
