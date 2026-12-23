import React, { useRef, useState } from "react";
import { Linking } from "react-native";
import { ChevronRight, ExternalLink } from "lucide-react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import type { AppUser } from "../../types";
import { exportUserDataCsv } from "../../utils/exportData";
import { Aviso, Folheto, Linha, Secao } from "../ui";
import ExcluirConta from "./ExcluirConta";
import TrocarSenha from "./TrocarSenha";

const PAGINA_EXCLUSAO = "froeder.github.io/privadin-exclusao.html";
const EMAIL_ENCARREGADO = "froeder3@gmail.com";

interface SegurancaProps {
  user: AppUser;
  onVerHistorico?: () => void;
  onRecado: (texto: string) => void;
}

export default function Seguranca({ user, onVerHistorico, onRecado }: SegurancaProps) {
  const { colors } = useTheme();
  const [folheto, setFolheto] = useState<"senha" | "excluir" | null>(null);
  const [semLink, setSemLink] = useState<string | null>(null);
  const exportacao = useEnvio();
  const enviando = useRef(false);

  const seta = <ChevronRight size={20} color={colors.tinta2} strokeWidth={2.25} />;
  const paraFora = <ExternalLink size={20} color={colors.tinta2} strokeWidth={2.25} />;
  const abrirLink = (url: string, reserva: string) => {
    setSemLink(null);
    Linking.openURL(url).catch(() => setSemLink(reserva));
  };
  const ocupar = (ocupado: boolean) => {
    enviando.current = ocupado;
  };
  const fechar = () => {
    if (!enviando.current) setFolheto(null);
  };
  const falha = exportacao.erro ?? semLink;

  return (
    <>
      {falha ? (
        <Aviso
          acao="Fechar"
          onAcao={() => {
            exportacao.setErro(null);
            setSemLink(null);
          }}
        >
          {falha}
        </Aviso>
      ) : null}
      <Linha titulo="E-mail" apoio={user.email} />
      <Linha titulo="Termos de uso" apoio={user.termsAccepted ? "Aceitos" : "Ainda não aceitos"} />
      <Linha titulo="Trocar senha" onPress={() => setFolheto("senha")} fim={seta} />

      <Secao titulo="Seus dados">
        <Linha
          titulo={exportacao.ocupado ? "Preparando o arquivo" : "Baixar meus dados"}
          apoio="Perfil, pontos e sessões em CSV."
          onPress={() =>
            exportacao.enviar(
              () => exportUserDataCsv(user),
              "O arquivo não foi gerado. Confira a conexão e tente de novo."
            )
          }
          fim={seta}
        />
        {onVerHistorico ? (
          <Linha
            titulo="Corrigir ou apagar sessões"
            apoio="No Histórico, sem fechar a conta."
            onPress={onVerHistorico}
            fim={seta}
          />
        ) : null}
        <Linha
          titulo="Como a exclusão funciona"
          apoio={PAGINA_EXCLUSAO}
          onPress={() =>
            abrirLink(`https://${PAGINA_EXCLUSAO}`, `Abra ${PAGINA_EXCLUSAO} no navegador.`)
          }
          fim={paraFora}
        />
        <Linha
          titulo="Falar com o encarregado de dados"
          apoio={EMAIL_ENCARREGADO}
          onPress={() =>
            abrirLink(`mailto:${EMAIL_ENCARREGADO}`, `Escreva para ${EMAIL_ENCARREGADO}.`)
          }
          fim={paraFora}
        />
        <Linha
          titulo="Excluir minha conta"
          apoio="Apaga tudo e não dá para desfazer."
          onPress={() => setFolheto("excluir")}
          fim={seta}
        />
      </Secao>

      <Folheto
        aberto={folheto !== null}
        titulo={folheto === "excluir" ? "Excluir a conta?" : "Trocar senha"}
        onFechar={fechar}
      >
        {folheto === "senha" ? (
          <TrocarSenha
            email={user.email}
            onOcupar={ocupar}
            onFeito={(recado) => {
              setFolheto(null);
              onRecado(recado);
            }}
          />
        ) : null}
        {folheto === "excluir" ? <ExcluirConta onOcupar={ocupar} onCancelar={fechar} /> : null}
      </Folheto>
    </>
  );
}
