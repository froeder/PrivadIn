import React from "react";
import { StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import type { Envio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { deactivateUser, reactivateUser, setUserRole } from "../../services/adminService";
import { ESPACO, LINHA } from "../../theme";
import type { AppSettings, AppUser } from "../../types";
import { formatarQuando, toDate } from "../../utils/date";
import { normalizeWonEditions } from "../../utils/editions";
import { formatNumber } from "../../utils/format";
import { nomeDe } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import { Botao, Linha, Numero, Texto } from "../ui";
import { AjustarPontos, AjustarPoopcoins, EditarEdicoes, FazerEsperar } from "./AcoesPessoa";
import Confirmacao from "./Confirmacao";

export type Passo = "resumo" | "pontos" | "poopcoins" | "espera" | "edicoes" | "papel" | "acesso";

/** Sempre com o nome: no meio de uma ação, tem que dar para ver de quem é. */
export const TITULOS: Record<Passo, (pessoa: AppUser) => string> = {
  resumo: nomeDe,
  pontos: (pessoa) => `Pontos de ${nomeDe(pessoa)}`,
  poopcoins: (pessoa) => `Poopcoins de ${nomeDe(pessoa)}`,
  espera: (pessoa) => `Espera de ${nomeDe(pessoa)}`,
  edicoes: (pessoa) => `Edições de ${nomeDe(pessoa)}`,
  papel: (pessoa) =>
    pessoa.role === "admin" ? `Tirar ${nomeDe(pessoa)} de admin?` : `Promover ${nomeDe(pessoa)}?`,
  acesso: (pessoa) =>
    pessoa.isActive === false
      ? `Devolver o acesso a ${nomeDe(pessoa)}?`
      : `Banir ${nomeDe(pessoa)}?`,
};

/** Envia, fecha o painel e mostra o resultado na página. */
export type Aplicar = (acao: () => Promise<unknown>, reserva: string, feito: string) => void;

interface PainelPessoaProps {
  pessoa: AppUser;
  admin: AppUser;
  ajustes?: AppSettings | null;
  passo: Passo;
  envio: Envio;
  onPasso: (passo: Passo) => void;
  onAplicar: Aplicar;
  onVerPerfil: () => void;
}

export default function PainelPessoa({
  pessoa,
  admin,
  ajustes,
  passo,
  envio,
  onPasso,
  onAplicar,
  onVerPerfil,
}: PainelPessoaProps) {
  const { colors } = useTheme();
  const nome = nomeDe(pessoa);
  const souEu = pessoa.uid === admin.uid;
  const banido = pessoa.isActive === false;
  const ehAdmin = pessoa.role === "admin";
  const voltar = () => onPasso("resumo");
  const formulario = { pessoa, envio, onAplicar, onCancelar: voltar };

  switch (passo) {
    case "pontos":
      return <AjustarPontos {...formulario} admin={admin} />;
    case "poopcoins":
      return <AjustarPoopcoins {...formulario} admin={admin} />;
    case "espera":
      return <FazerEsperar {...formulario} admin={admin} espera={ajustes?.cooldownMinutes} />;
    case "edicoes":
      return <EditarEdicoes {...formulario} admin={admin} atual={ajustes?.edition} />;

    case "papel":
      return (
        <Confirmacao
          acao={ehAdmin ? "Tirar de admin" : "Promover a admin"}
          fazendo={ehAdmin ? "Tirando" : "Promovendo"}
          perigo={ehAdmin}
          envio={envio}
          onCancelar={voltar}
          onConfirmar={() =>
            onAplicar(
              () => setUserRole(admin, pessoa, ehAdmin ? "player" : "admin"),
              "O papel não mudou. Confira a conexão e tente de novo.",
              ehAdmin ? `${nome} não é mais admin.` : `${nome} agora é admin.`
            )
          }
        >
          <Texto>
            {ehAdmin
              ? `${nome} perde o acesso à Administração. Pontos, poopcoins e histórico continuam como estão.`
              : `${nome} vai poder fazer tudo o que você faz aqui: ajustar pontos, banir, mudar regras e fechar a edição.`}
          </Texto>
        </Confirmacao>
      );

    case "acesso":
      return (
        <Confirmacao
          acao={banido ? "Devolver o acesso" : "Banir"}
          fazendo={banido ? "Devolvendo" : "Banindo"}
          perigo={!banido}
          envio={envio}
          onCancelar={voltar}
          onConfirmar={() =>
            onAplicar(
              () => (banido ? reactivateUser(admin, pessoa) : deactivateUser(admin, pessoa)),
              "O acesso não mudou. Confira a conexão e tente de novo.",
              banido ? `${nome} pode entrar de novo.` : `${nome} perdeu o acesso ao app.`
            )
          }
        >
          <Texto>
            {banido
              ? `${nome} volta a entrar no app e a aparecer no ranking, com os pontos que tem hoje.`
              : `${nome} não consegue mais entrar e some do ranking. Nada é apagado, e dá para devolver o acesso depois.`}
          </Texto>
        </Confirmacao>
      );
  }

  const edicoes = normalizeWonEditions(pessoa.wonEditions);
  const esperaAte = toDate(pessoa.cooldownUntil);
  const esperando = esperaAte && esperaAte.getTime() > Date.now();
  const seta = <ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />;
  const entrada = (titulo: string, destino: Passo, apoio?: string) => (
    <Linha titulo={titulo} apoio={apoio} onPress={() => onPasso(destino)} fim={seta} />
  );

  return (
    <>
      <View>
        <Texto>
          {[
            pessoa.name !== nome ? pessoa.name : "",
            souEu ? "Você" : "",
            banido ? "Banido" : "",
            ehAdmin ? "Admin" : "",
          ]
            .filter(Boolean)
            .join(", ") || "Jogador"}
        </Texto>
        <Texto cor={colors.tinta2}>{pessoa.email}</Texto>
      </View>
      <View style={estilos.numeros}>
        <Numero valor={formatNumber(pessoa.totalPoints ?? 0)} texto="pontos totais" />
        <Numero valor={formatNumber(pessoa.weeklyPoints ?? 0)} texto="na semana" />
        <Numero valor={formatNumber(pessoa.poopcoinBalance ?? 0)} texto="poopcoins" />
      </View>
      <View style={[estilos.sangria, estilos.acoes, { borderTopColor: colors.rejunte }]}>
        <Linha titulo="Ver perfil" onPress={onVerPerfil} fim={seta} />
        {entrada("Ajustar pontos", "pontos")}
        {entrada("Ajustar poopcoins", "poopcoins")}
        {entrada(
          "Fazer esperar",
          "espera",
          esperando ? `Só registra depois de ${formatarQuando(esperaAte).toLowerCase()}` : undefined
        )}
        {entrada(
          "Edições vencidas",
          "edicoes",
          edicoes.length > 0 ? edicoes.map(toRoman).join(", ") : "Nenhuma"
        )}
        {souEu ? (
          <Linha titulo="Seu papel e acesso" apoio="Só outro admin pode tirar você daqui" />
        ) : (
          entrada(ehAdmin ? "Tirar de admin" : "Promover a admin", "papel")
        )}
      </View>
      {souEu ? null : (
        <Botao tipo={banido ? "contorno" : "perigo"} onPress={() => onPasso("acesso")}>
          {banido ? "Devolver o acesso" : "Banir"}
        </Botao>
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  numeros: { flexDirection: "row", gap: ESPACO.p12 },
  sangria: { marginHorizontal: -ESPACO.p20 },
  acoes: { borderTopWidth: LINHA },
});
