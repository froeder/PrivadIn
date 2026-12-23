import React, { useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE } from "../../theme";
import type { AppUser } from "../../types";
import { contem } from "../../utils/busca";
import { formatNumber } from "../../utils/format";
import { nomeDe } from "../../utils/placar";
import UserAvatar from "../UserAvatar";
import { Abas, Botao, Folheto, Linha } from "../ui";
import Busca, { Nada } from "./Busca";
import Carregado from "./Carregado";
import PainelPessoa, { TITULOS, type Passo } from "./PainelPessoa";
import type { AreaProps } from "./tipos";

type Filtro = "todos" | "ativos" | "banidos" | "admins";

const POR_VEZ = 30;

const FILTROS: Record<Filtro, { nome: string; passa: (pessoa: AppUser) => boolean }> = {
  todos: { nome: "Todos", passa: () => true },
  ativos: { nome: "Ativos", passa: ({ isActive }) => isActive !== false },
  banidos: { nome: "Banidos", passa: ({ isActive }) => isActive === false },
  admins: { nome: "Admins", passa: ({ role }) => role === "admin" },
};

interface UsuariosProps extends AreaProps {
  onVerPerfil: (uid: string) => void;
}

export default function Usuarios({
  admin,
  carga,
  onTentar,
  avisar,
  onVerPerfil,
}: UsuariosProps) {
  const { colors } = useTheme();
  const [termo, setTermo] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [quantas, setQuantas] = useState(POR_VEZ);
  const [painel, setPainel] = useState<{ uid: string; passo: Passo } | null>(null);
  const perfilDepois = useRef<string | null>(null);
  const envio = useEnvio();
  const pessoa = carga.pessoas?.find(({ uid }) => uid === painel?.uid);

  const irPara = (uid: string, passo: Passo) => {
    envio.setErro(null);
    setPainel({ uid, passo });
  };

  const fechar = () => {
    if (!envio.ocupado) setPainel(null);
  };

  const aplicar = async (acao: () => Promise<unknown>, reserva: string, feito: string) => {
    if (!(await envio.enviar(acao, reserva))) return;
    setPainel(null);
    avisar(feito);
  };

  const abrirPerfil = () => {
    const uid = perfilDepois.current;
    perfilDepois.current = null;
    if (uid) onVerPerfil(uid);
  };

  const verPerfil = (uid: string) => {
    perfilDepois.current = uid;
    setPainel(null);
    // O iOS só abre outra tela depois que o painel terminou de sair
    if (Platform.OS !== "ios") abrirPerfil();
  };

  const lista = (pessoas: AppUser[]) => {
    const achadas = pessoas.filter(
      (alguem) =>
        FILTROS[filtro].passa(alguem) &&
        contem(termo, [alguem.name, alguem.nickname, alguem.email, alguem.uid])
    );
    const visiveis = achadas.slice(0, quantas);
    const faltam = achadas.length - visiveis.length;
    return (
      <>
        <Busca
          rotulo="Buscar usuário"
          dica="Nome, apelido, e-mail ou chave"
          termo={termo}
          onTermo={setTermo}
        />
        <Abas
          opcoes={(Object.keys(FILTROS) as Filtro[]).map((valor) => ({
            valor,
            nome: `${FILTROS[valor].nome} ${pessoas.filter(FILTROS[valor].passa).length}`,
          }))}
          atual={filtro}
          onTrocar={setFiltro}
        />
        {achadas.length === 0 ? (
          <Nada termo={termo}>
            {filtro === "banidos" ? "Ninguém está banido." : "Ninguém por aqui."}
          </Nada>
        ) : null}
        {visiveis.map((alguem) => {
          const nome = nomeDe(alguem);
          const marcas = [
            alguem.uid === admin.uid ? "Você" : "",
            alguem.isActive === false ? "Banido" : "",
            alguem.role === "admin" ? "Admin" : "",
          ].filter(Boolean);
          const apoio = [...marcas, alguem.email].filter(Boolean).join(", ");
          const pontos = formatNumber(alguem.totalPoints ?? 0);
          const semana = formatNumber(alguem.weeklyPoints ?? 0);
          return (
            <Linha
              key={alguem.uid}
              titulo={nome}
              apoio={apoio}
              valor={pontos}
              apoioValor={`${semana} na semana`}
              rotulo={`${nome}, ${apoio}, ${pontos} pontos, ${semana} na semana`}
              onPress={() => irPara(alguem.uid, "resumo")}
              inicio={
                <UserAvatar
                  name={nome}
                  avatar={alguem.avatar}
                  size={40}
                  borderWidth={0}
                  backgroundColor={colors.bancada}
                  textColor={colors.tinta}
                  fontFamily={FONTE.gabarito800}
                />
              }
            />
          );
        })}
        {faltam > 0 ? (
          <View style={estilos.mais}>
            <Botao tipo="contorno" onPress={() => setQuantas((antes) => antes + POR_VEZ)}>
              {`Mostrar mais ${Math.min(faltam, POR_VEZ)}`}
            </Botao>
          </View>
        ) : null}
      </>
    );
  };

  return (
    <>
      <Carregado dados={carga.pessoas} falha="Os usuários não carregaram" onTentar={onTentar}>
        {lista}
      </Carregado>
      <Folheto
        aberto={painel !== null && pessoa !== undefined}
        titulo={painel && pessoa ? TITULOS[painel.passo](pessoa) : ""}
        onFechar={fechar}
        onFechou={abrirPerfil}
      >
        {painel && pessoa ? (
          <PainelPessoa
            pessoa={pessoa}
            admin={admin}
            ajustes={carga.ajustes}
            passo={painel.passo}
            envio={envio}
            onPasso={(passo) => irPara(pessoa.uid, passo)}
            onAplicar={aplicar}
            onVerPerfil={() => verPerfil(pessoa.uid)}
          />
        ) : null}
      </Folheto>
    </>
  );
}

const estilos = StyleSheet.create({
  mais: { padding: ESPACO.p20 },
});
