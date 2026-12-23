import React from "react";
import Svg, { Path } from "react-native-svg";

const DESENHOS = {
  trono: "M4 2h5.5v9H21a8 8 0 0 1-5 7.2V22H8v-4.2A8 8 0 0 1 4 11z",
  ranking: "M2.5 12H8v10H2.5zM9.25 5h5.5v17h-5.5zM16 15h5.5v7H16z",
  cuiter:
    "M10 2h11v19.5l-2.2-1.6-2.2 1.6-2.2-1.6-2.2 1.6V15.7A7 7 0 1 1 10 2zm0 4.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z",
  moedas:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.8 6.8h4a3.7 3.7 0 0 1 0 7.4h-1.4v3H8.8zm2.6 2.4v2.6h1.2a1.3 1.3 0 0 0 0-2.6z",
  historico:
    "M3 3h2.8v18H3zM8 3h2.8v18H8zM13 3h2.8v18H13zM18 3h2.8v18H18zM.6 15.6 22.4 6l1.1 2.5L1.7 18.1z",
  coracao:
    "M12 21C5 15.5 2 12.3 2 8.3A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 10 2.3c0 4-3 7.2-10 12.7z",
  coco: "M12.8 2c.6 1.7 3.7 2.3 3.7 5 0 .7-.2 1.3-.5 1.8 1.7.3 2.9 1.5 2.9 3.2 0 .8-.3 1.5-.7 2 2 .4 3.3 1.7 3.3 3.6 0 2.4-2 3.9-4.8 3.9H7.3C4.5 21.5 2.5 20 2.5 17.6c0-1.9 1.3-3.2 3.3-3.6-.4-.5-.7-1.2-.7-2 0-2 1.7-3.3 3.9-3.3C12 8.7 13.5 6 12.8 2z",
  resposta: "M4 5h16v11H11l-5 4v-4H4z",
} as const;

export type NomePictograma = keyof typeof DESENHOS;

interface PictogramaProps {
  nome: NomePictograma;
  cor: string;
  tamanho?: number;
}

export default function Pictograma({ nome, cor, tamanho = 25 }: PictogramaProps) {
  return (
    <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
      <Path
        d={DESENHOS[nome]}
        fill={cor}
        // Nos riscos os traços se cruzam; evenodd abriria buracos nos cruzamentos
        fillRule={nome === "historico" ? "nonzero" : "evenodd"}
      />
    </Svg>
  );
}
