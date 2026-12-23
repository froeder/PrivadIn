import React, { useCallback, useRef, useState } from "react";
import { updateOverallRankingVisibility } from "../../services/adminService";
import type { AppSettings } from "../../types";
import { mensagemDe } from "../../utils/erros";
import { Aviso, Ferrolho, Secao } from "../ui";
import Carregado from "./Carregado";
import FaixasDeBonus from "./FaixasDeBonus";
import Regras from "./Regras";
import Termos from "./Termos";
import type { AreaProps } from "./tipos";

interface CompeticaoProps extends AreaProps {
  /** Algum dos formulários da página tem mudança sem salvar */
  onMudou: (mudou: boolean) => void;
}

export interface FormularioAdminProps extends Pick<AreaProps, "admin" | "avisar"> {
  /** Só o valor de quando a página abriu: o que está sendo escrito não pode sumir */
  ajustes: AppSettings;
  onMudou: (mudou: boolean) => void;
}

function RankingGeral({ admin, avisar, ajustes }: Omit<FormularioAdminProps, "onMudou">) {
  const [escolha, setEscolha] = useState<boolean | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const ligado = escolha ?? ajustes.overallRankingVisible !== false;

  const trocar = async (visivel: boolean) => {
    setFalha(null);
    setEscolha(visivel);
    try {
      await updateOverallRankingVisibility(admin, visivel);
      avisar(visivel ? "O ranking geral aparece para todos." : "O ranking geral está escondido.");
    } catch (err) {
      console.warn("Ranking geral:", err);
      setFalha(mensagemDe(err, "O ranking geral não mudou. Confira a conexão e tente de novo."));
    } finally {
      setEscolha(null);
    }
  };

  return (
    <Secao titulo="Ranking">
      <Ferrolho
        titulo="Mostrar o ranking geral"
        apoio={
          ligado
            ? "A firma vê a semana e os pontos de todos os tempos."
            : "A firma só vê a semana. Volta a aparecer quando a edição fecha."
        }
        ligado={ligado}
        desabilitado={escolha !== null}
        onTrocar={trocar}
      />
      {falha ? (
        <Aviso acao="Fechar" onAcao={() => setFalha(null)}>
          {falha}
        </Aviso>
      ) : null}
    </Secao>
  );
}

export default function Competicao({ admin, carga, onTentar, avisar, onMudou }: CompeticaoProps) {
  const mudancas = useRef<Record<string, boolean>>({});

  const marcar = useCallback(
    (qual: string, mudou: boolean) => {
      mudancas.current[qual] = mudou;
      onMudou(Object.values(mudancas.current).some(Boolean));
    },
    [onMudou]
  );
  const marcarRegras = useCallback((mudou: boolean) => marcar("regras", mudou), [marcar]);
  const marcarFaixas = useCallback((mudou: boolean) => marcar("faixas", mudou), [marcar]);
  const marcarTermos = useCallback((mudou: boolean) => marcar("termos", mudou), [marcar]);

  return (
    <Carregado dados={carga.ajustes} falha="As regras não carregaram" onTentar={onTentar}>
      {(ajustes) => {
        const comum = { admin, avisar, ajustes };
        return (
          <>
            <Regras {...comum} onMudou={marcarRegras} />
            <RankingGeral {...comum} />
            <FaixasDeBonus {...comum} onMudou={marcarFaixas} />
            <Termos {...comum} onMudou={marcarTermos} />
          </>
        );
      }}
    </Carregado>
  );
}
