import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { deleteGroupAsAdmin } from "../../services/adminService";
import { ESPACO } from "../../theme";
import type { RankingGroup } from "../../types";
import { contem } from "../../utils/busca";
import { formatDateTime } from "../../utils/date";
import { formatarPessoas } from "../../utils/format";
import { toRoman } from "../../utils/roman";
import { Botao, Folheto, Linha, Texto, Vazio } from "../ui";
import Busca, { Nada } from "./Busca";
import Carregado from "./Carregado";
import Confirmacao from "./Confirmacao";
import type { AreaProps } from "./tipos";

const membros = ({ memberIds, memberCount }: RankingGroup) => memberIds?.length ?? memberCount ?? 0;

export default function Ligas({ admin, carga, onTentar, avisar, nome }: AreaProps) {
  const { colors } = useTheme();
  const [termo, setTermo] = useState("");
  const [liga, setLiga] = useState<RankingGroup | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const envio = useEnvio();

  const abrir = (qual: RankingGroup) => {
    envio.setErro(null);
    setExcluindo(false);
    setLiga(qual);
  };

  const excluir = async (qual: RankingGroup) => {
    const deu = await envio.enviar(
      () => deleteGroupAsAdmin(admin, qual),
      "A liga não foi excluída. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setLiga(null);
    avisar(`A liga “${qual.name}” foi excluída.`);
  };

  const lista = (ligas: RankingGroup[]) => {
    if (ligas.length === 0) {
      return <Vazio titulo="Nenhuma liga ainda" texto="As ligas que a firma criar aparecem aqui." />;
    }
    const achadas = ligas.filter(({ name, description, ownerId }) =>
      contem(termo, [name, description, nome(ownerId)])
    );
    return (
      <>
        <Busca
          rotulo="Buscar liga"
          dica="Nome, descrição ou quem criou"
          termo={termo}
          onTermo={setTermo}
        />
        {achadas.length === 0 ? <Nada termo={termo}>Nenhuma liga.</Nada> : null}
        {achadas.map((qual) => (
          <Linha
            key={qual.id}
            titulo={qual.name}
            apoio={`Criada por ${nome(qual.ownerId)}`}
            valor={formatarPessoas(membros(qual))}
            apoioValor={`Edição ${toRoman(qual.edition ?? 1)}`}
            onPress={() => abrir(qual)}
          />
        ))}
      </>
    );
  };

  return (
    <>
      <Carregado dados={carga.ligas} falha="As ligas não carregaram" onTentar={onTentar}>
        {lista}
      </Carregado>
      <Folheto
        aberto={liga !== null}
        titulo={liga ? (excluindo ? `Excluir “${liga.name}”?` : liga.name) : ""}
        onFechar={() => {
          if (!envio.ocupado) setLiga(null);
        }}
      >
        {liga && !excluindo ? (
          <>
            {liga.description ? <Texto>{liga.description}</Texto> : null}
            <View style={estilos.sangria}>
              <Linha titulo="Criada por" valor={nome(liga.ownerId)} />
              <Linha titulo="Criada em" valor={formatDateTime(liga.createdAt)} />
              <Linha titulo="Quem participa" valor={formatarPessoas(membros(liga))} />
              <Linha titulo="Edição" valor={toRoman(liga.edition ?? 1)} />
              <Linha titulo="Código" valor={liga.id} />
            </View>
            <Botao tipo="perigo" onPress={() => setExcluindo(true)}>
              Excluir liga
            </Botao>
          </>
        ) : null}
        {liga && excluindo ? (
          <Confirmacao
            acao="Excluir liga"
            fazendo="Excluindo"
            perigo
            envio={envio}
            onConfirmar={() => excluir(liga)}
            onCancelar={() => abrir(liga)}
          >
            <Texto>
              Ela some para {formatarPessoas(membros(liga))}. Os pontos de cada um no ranking da
              firma não mudam.
            </Texto>
            <Texto cor={colors.tinta2}>Não dá para desfazer.</Texto>
          </Confirmacao>
        ) : null}
      </Folheto>
    </>
  );
}

const estilos = StyleSheet.create({
  sangria: { marginHorizontal: -ESPACO.p20 },
});
