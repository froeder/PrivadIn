import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { resetWeeklyCompetition } from "../../services/adminService";
import { ESPACO, FONTE } from "../../theme";
import type { AppUser } from "../../types";
import { resultadoDe } from "../../utils/editions";
import { formatNumber, formatarPessoas } from "../../utils/format";
import { nomeDe } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import UserAvatar from "../UserAvatar";
import { Botao, Campo, Linha, MensagemErro, Plaquinha, Secao, Texto, Vazio } from "../ui";
import Carregado from "./Carregado";
import type { AreaProps } from "./tipos";

const PALAVRA = "RESETAR";

type Fechamento = Awaited<ReturnType<typeof resetWeeklyCompetition>>;

/** Quem vence se a edição fechar agora. A conta do serviço inclui quem está banido. */
function lideres(pessoas: AppUser[]): AppUser[] {
  const maior = Math.max(0, ...pessoas.map(({ weeklyPoints }) => weeklyPoints ?? 0));
  return maior > 0 ? pessoas.filter(({ weeklyPoints }) => weeklyPoints === maior) : [];
}

interface FecharEdicaoProps extends Pick<AreaProps, "admin" | "carga" | "onTentar"> {
  onFechou: () => void;
  onVoltar: () => void;
}

export default function FecharEdicao({
  admin,
  carga,
  onTentar,
  onFechou,
  onVoltar,
}: FecharEdicaoProps) {
  const { colors } = useTheme();
  const [palavra, setPalavra] = useState("");
  const [fechamento, setFechamento] = useState<Fechamento | null>(null);
  const { ocupado, erro, enviar } = useEnvio();

  // Durante o fechamento a edição já muda no banco; a página espera o resultado
  const emVigor = useRef(carga.ajustes?.edition ?? 1);
  if (!ocupado && !fechamento && carga.ajustes) emVigor.current = carga.ajustes.edition ?? 1;
  const edicao = emVigor.current;

  // Se outro admin fechou enquanto a página estava aberta, a confirmação era para a edição passada
  useEffect(() => setPalavra(""), [edicao]);

  const fechar = async () => {
    const deu = await enviar(async () => {
      setFechamento(await resetWeeklyCompetition(admin));
    }, "O fechamento não terminou. Confira a conexão e a Auditoria antes de tentar de novo.");
    if (deu) onFechou();
  };

  if (fechamento) {
    const { newEdition, usersReset, editionRecord } = fechamento;
    return (
      <>
        <Vazio
          titulo={`Edição ${toRoman(newEdition - 1)} fechada`}
          texto={editionRecord?.winners.length ? resultadoDe(editionRecord) : "Ninguém pontuou."}
        />
        <Linha titulo="Em disputa agora" valor={toRoman(newEdition)} />
        <Linha titulo="Semana zerada" valor={formatarPessoas(usersReset)} />
        <Linha titulo="Ranking geral" valor="Visível" />
        <View style={estilos.bloco}>
          <Botao onPress={onVoltar}>Voltar para a Administração</Botao>
        </View>
      </>
    );
  }

  const atual = toRoman(edicao);
  const seguinte = toRoman(edicao + 1);
  const passos = [
    `Quem tem mais pontos na semana vence a ${atual} e ganha a plaquinha. Se empatar, todos vencem.`,
    "Os pontos da semana voltam a zero. Os pontos totais e as poopcoins ficam.",
    `Começa a edição ${seguinte}, e as ligas também avançam uma edição.`,
    "O ranking geral volta a aparecer, mesmo se estiver escondido.",
  ];

  return (
    <Carregado dados={carga.ajustes} falha="A edição não carregou" onTentar={onTentar}>
      {() => (
        <>
          <View style={estilos.edicao}>
            <Plaquinha texto={atual} />
            <Texto style={estilos.aberta}>em disputa agora</Texto>
          </View>

          <Secao titulo="Na frente agora">
            <Carregado
              dados={carga.pessoas}
              falha="O ranking não carregou"
              onTentar={onTentar}
            >
              {(pessoas) => {
                const naFrente = lideres(pessoas);
                if (naFrente.length === 0) {
                  return (
                    <Texto style={estilos.texto}>
                      Ninguém pontuou nesta semana. Se fechar agora, a edição fica sem vencedor.
                    </Texto>
                  );
                }
                return naFrente.map((pessoa) => (
                  <Linha
                    key={pessoa.uid}
                    titulo={nomeDe(pessoa)}
                    apoio={
                      pessoa.isActive === false
                        ? "Banido, mas vence se a edição fechar assim"
                        : undefined
                    }
                    valor={formatNumber(pessoa.weeklyPoints ?? 0)}
                    inicio={
                      <UserAvatar
                        name={nomeDe(pessoa)}
                        avatar={pessoa.avatar}
                        size={40}
                        borderWidth={0}
                        backgroundColor={colors.bancada}
                        textColor={colors.tinta}
                        fontFamily={FONTE.gabarito800}
                      />
                    }
                  />
                ));
              }}
            </Carregado>
          </Secao>

          <Secao titulo="O que acontece">
            <View style={estilos.passos}>
              {passos.map((passo, i) => (
                <View key={passo} accessible style={estilos.passo}>
                  <Texto estilo="nome" tabular style={estilos.numero}>
                    {i + 1}
                  </Texto>
                  <Texto style={estilos.oQue}>{passo}</Texto>
                </View>
              ))}
            </View>
          </Secao>

          <View style={estilos.bloco}>
            <Texto forte>
              Não dá para desfazer. Feche no domingo à noite, no horário combinado com a firma.
            </Texto>
            <Campo
              rotulo={`Digite ${PALAVRA} para confirmar`}
              value={palavra}
              onChangeText={setPalavra}
              editable={!ocupado}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              placeholder={PALAVRA}
            />
            {erro ? <MensagemErro>{erro}</MensagemErro> : null}
            <Botao
              tipo="perigo"
              ocupado={ocupado}
              desabilitado={palavra.trim().toUpperCase() !== PALAVRA && !ocupado}
              onPress={fechar}
            >
              {ocupado
                ? `Fechando a ${atual}`
                : palavra.trim().toUpperCase() === PALAVRA
                  ? `Fechar a edição ${atual}`
                  : `Falta digitar ${PALAVRA}`}
            </Botao>
          </View>
        </>
      )}
    </Carregado>
  );
}

const estilos = StyleSheet.create({
  edicao: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p12,
    paddingHorizontal: ESPACO.p20,
    paddingTop: ESPACO.p20,
  },
  aberta: { flex: 1 },
  texto: { paddingHorizontal: ESPACO.p20 },
  passos: { paddingHorizontal: ESPACO.p20, gap: ESPACO.p12 },
  passo: { flexDirection: "row", gap: ESPACO.p12 },
  numero: { width: 20 },
  oQue: { flex: 1 },
  bloco: { padding: ESPACO.p20, paddingTop: ESPACO.p32, gap: ESPACO.p16 },
});
