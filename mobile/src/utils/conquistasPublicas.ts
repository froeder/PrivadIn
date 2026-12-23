import type { AppUser } from "../types";
import { formatWonEditions } from "./editions";

export interface ConquistaPublica {
  id: string;
  titulo: string;
  texto: string;
  feita: boolean;
}

/** As conquistas que os colegas veem. A lista e as regras são outras, diferentes das do Histórico. */
export function conquistasPublicas(
  pessoa: AppUser,
  { temSessao, temPost }: { temSessao: boolean; temPost: boolean }
): ConquistaPublica[] {
  const sequencia = Math.max(pessoa.currentDailyStreak ?? 0, pessoa.bestStreak ?? 0);
  const pontos = pessoa.totalPoints ?? 0;
  const vitorias = formatWonEditions(pessoa.wonEditions);

  return [
    {
      id: "pioneer",
      titulo: "Pioneiro do Trono",
      texto: "Fez a primeira sessão remunerada.",
      falta: "Fazer a primeira sessão.",
      feita: pontos > 0 || temSessao,
    },
    {
      id: "streak_3",
      titulo: "Cagador Fiel",
      texto: "Manteve uma sequência de pelo menos 3 dias.",
      falta: "Chegar a 3 dias seguidos.",
      feita: sequencia >= 3,
    },
    {
      id: "streak_7",
      titulo: "Mestre do Relâmpago",
      texto: "Alcançou 7 dias seguidos de cagada remunerada.",
      falta: "Chegar a 7 dias seguidos.",
      feita: sequencia >= 7,
    },
    {
      id: "champion_edition",
      titulo: "Campeão da Edição",
      texto: `${vitorias.titleText}.`,
      falta: "Vencer o ranking de uma edição.",
      feita: vitorias.count > 0,
    },
    {
      id: "champion_dynasty",
      titulo: "Dinastia do Trono",
      texto: "Conquistou 3 ou mais edições.",
      falta: "Vencer 3 edições.",
      feita: vitorias.count >= 3,
    },
    {
      id: "points_100",
      titulo: "Lorde das Fezes",
      texto: "Passou de 100 pontos no total.",
      falta: "Chegar a 100 pontos no total.",
      feita: pontos >= 100,
    },
    {
      id: "crypto_whale",
      titulo: "Magnata Poopcoin",
      texto: "Tem 10 poopcoins ou mais na carteira.",
      falta: "Juntar 10 poopcoins na carteira.",
      feita: (pessoa.poopcoinBalance ?? 0) >= 10,
    },
    {
      id: "high_roller",
      titulo: "Hora Nobre",
      texto: "A hora de trabalho vale R$ 25 ou mais.",
      falta: "Ter a hora de trabalho a partir de R$ 25.",
      feita: (pessoa.hourlyRate ?? 0) >= 25,
    },
    {
      id: "speaker",
      titulo: "Filósofo de Banheiro",
      texto: "Publicou pensamentos no Cuiter.",
      falta: "Publicar no Cuiter.",
      feita: temPost,
    },
    {
      id: "league_member",
      titulo: "Trabalhador em Equipe",
      texto: "Tem uma liga privada.",
      falta: "Criar uma liga privada.",
      feita: Boolean(pessoa.ownedGroupId),
    },
  ].map(({ falta, ...conquista }) => ({
    ...conquista,
    texto: conquista.feita ? conquista.texto : falta,
  }));
}
