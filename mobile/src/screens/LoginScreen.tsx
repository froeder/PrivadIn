import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SenhaPerdida, Termos, textoDaFalha } from "../components/entrada";
import {
  alturaTrinco,
  Aviso,
  Botao,
  Caixinha,
  Campo,
  CampoSenha,
  MensagemErro,
  Seletor,
  Texto,
  Trinco,
} from "../components/ui";
import { useAppLanguage } from "../hooks/useAppLanguage";
import { useTheme } from "../hooks/useTheme";
import { fetchAppSettings, loginWithEmail, registerWithEmail } from "../services/authService";
import { redeemInviteOnSignup } from "../services/referralService";
import { getCurrentAppVersion } from "../services/updateService";
import { ESPACO, LARGURA_MAXIMA_FOLHA } from "../theme";
import type { AppSettings } from "../types";
import {
  APELIDO_MAXIMO,
  APELIDO_MINIMO,
  emailValido,
  SENHA_MINIMA,
} from "../utils/entrada";
import type { ChaveTexto } from "../utils/i18n";

type Modo = "entrar" | "criar";
type CampoDaTela = "apelido" | "email" | "senha" | "termos";

/** O formulário de entrar inteiro, para o botão ficar na primeira dobra */
const ALTURA_FORMULARIO = 420;
const TRINCO_MAXIMO = 280;
const TRINCO_MINIMO = 132;
/** Quanto do trinco a borda da tela esconde */
const CORTE_TRINCO = 0.25;
/** Do começo da tela ao fim do nome do app */
const LARGURA_LETREIRO = 184;

/** Falhas que se resolvem em um campo aparecem nele */
const CAMPO_DA_FALHA: Record<string, CampoDaTela> = {
  "apelido-em-uso": "apelido",
  "auth/invalid-email": "email",
  "auth/weak-password": "senha",
};

interface LoginScreenProps {
  /** Resultado que só chega depois que o app já abriu */
  onRecado: (titulo: string, texto: string) => void;
}

export default function LoginScreen({ onRecado }: LoginScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const janela = useWindowDimensions();
  const { language, changeLanguage, t } = useAppLanguage();

  const [modo, setModo] = useState<Modo>("entrar");
  const [apelido, setApelido] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [liga, setLiga] = useState("");
  const [convite, setConvite] = useState("");
  const [aceitos, setAceitos] = useState(false);
  const [comCodigos, setComCodigos] = useState(false);

  const [falta, setFalta] = useState<{ campo: CampoDaTela; chave: ChaveTexto } | null>(null);
  const [falha, setFalha] = useState<any>(null);
  const [ocupado, setOcupado] = useState(false);
  const [painel, setPainel] = useState<"senha" | "termos" | null>(null);
  const [senhaTrocada, setSenhaTrocada] = useState(false);
  const [ajustes, setAjustes] = useState<AppSettings | null>(null);

  const refApelido = useRef<TextInputInstance>(null);
  const refEmail = useRef<TextInputInstance>(null);
  const refSenha = useRef<TextInputInstance>(null);

  const criando = modo === "criar";
  const versaoDosTermos = ajustes?.termsOfUseVersion ?? 1;

  useEffect(() => {
    fetchAppSettings().then(setAjustes);
  }, []);

  const trocarModo = (novo: Modo) => {
    if (ocupado) return;
    setModo(novo);
    setFalta(null);
    setFalha(null);
    setSenhaTrocada(false);
  };

  /** Escrever em um campo apaga a reclamação dele */
  const aoEscrever = (campo: CampoDaTela, guardar: (texto: string) => void) => (texto: string) => {
    guardar(texto);
    if (falta?.campo === campo) setFalta(null);
    if (falha) setFalha(null);
  };

  const conferir = (): typeof falta => {
    if (criando) {
      if (!apelido.trim()) return { campo: "apelido", chave: "errNameRequired" };
      if (apelido.trim().length < APELIDO_MINIMO) return { campo: "apelido", chave: "errNameMin" };
    }
    if (!email.trim()) return { campo: "email", chave: "errEmailRequired" };
    if (!emailValido(email.trim())) return { campo: "email", chave: "errEmailInvalid" };
    if (!senha) return { campo: "senha", chave: "errPasswordRequired" };
    if (senha.length < SENHA_MINIMA) return { campo: "senha", chave: "errPasswordMin" };
    if (criando && !aceitos) return { campo: "termos", chave: "errMustAcceptTerms" };
    return null;
  };

  const irParaCampo = (campo?: CampoDaTela) => {
    if (campo === "apelido") refApelido.current?.focus();
    if (campo === "email") refEmail.current?.focus();
    if (campo === "senha") refSenha.current?.focus();
  };

  const enviar = async () => {
    if (ocupado) return;
    const problema = conferir();
    setFalta(problema);
    setFalha(null);
    setSenhaTrocada(false);
    if (problema) {
      irParaCampo(problema.campo);
      return;
    }

    Keyboard.dismiss();
    setOcupado(true);
    try {
      const { falhaLiga } = criando
        ? await registerWithEmail(email, senha, apelido, liga || undefined, versaoDosTermos)
        : await loginWithEmail(email, senha, liga || undefined);
      // Daqui em diante quem troca de tela é o App, então o trinco continua ocupado
      if (falhaLiga) {
        onRecado("Código da liga", `${falhaLiga} Tente de novo em Ranking, Minhas ligas.`);
      }
      if (criando && convite) {
        redeemInviteOnSignup(convite).then((texto) => onRecado("Convite", texto));
      }
    } catch (err: any) {
      console.warn("Entrada:", err?.codigo || err?.message);
      setFalha(err);
      setOcupado(false);
    }
  };

  const textoFalha = falha ? textoDaFalha(falha, t, criando ? "errRegister" : "errSignIn") : null;
  const campoDaFalha = CAMPO_DA_FALHA[falha?.codigo];
  const erroDe = (campo: CampoDaTela) =>
    falta?.campo === campo ? t(falta.chave) : campoDaFalha === campo ? textoFalha : null;

  // O trinco cede altura para o botão caber na primeira dobra, e largura para o nome do app
  const tamanhoTrinco = Math.round(
    Math.min(
      TRINCO_MAXIMO,
      (janela.width - LARGURA_LETREIRO) / (1 - CORTE_TRINCO),
      Math.max(
        TRINCO_MINIMO,
        (janela.height - insets.top - insets.bottom - ALTURA_FORMULARIO - ESPACO.p20) /
          alturaTrinco(1)
      )
    )
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[estilos.tela, { backgroundColor: colors.louca }]}
    >
      <ScrollView
        // Ao puxar, aparece a porta e não um vão branco
        style={{ backgroundColor: colors.verdeAgua }}
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            estilos.porta,
            {
              height: insets.top + ESPACO.p8 + alturaTrinco(tamanhoTrinco) + ESPACO.p12,
              paddingTop: insets.top,
            },
          ]}
        >
          <View style={[estilos.trinco, { top: insets.top + ESPACO.p8, right: -tamanhoTrinco * CORTE_TRINCO }]}>
            <Trinco
              estado={ocupado ? "ocupado" : "livre"}
              palavra={ocupado ? t("latchBusy") : t("latchFree")}
              tamanho={tamanhoTrinco}
            />
          </View>
          <View style={[estilos.coluna, estilos.letreiro]}>
            <Texto estilo="numero" accessibilityRole="header">
              PrivadIn
            </Texto>
            <Texto estilo="nome" style={estilos.frase}>
              {t("subtitle")}
            </Texto>
          </View>
        </View>

        <View style={[estilos.folha, { backgroundColor: colors.louca }]}>
          <View style={[estilos.coluna, estilos.formulario]}>
            <Seletor
              opcoes={[
                { valor: "entrar", nome: t("tabSignIn") },
                { valor: "criar", nome: t("tabRegister") },
              ]}
              atual={modo}
              onTrocar={trocarModo}
            />

            {senhaTrocada ? (
              <View style={estilos.recado}>
                <Aviso tipo="feito">{t("changeDone")}</Aviso>
              </View>
            ) : null}

            {criando ? (
              <Campo
                ref={refApelido}
                rotulo={t("labelName")}
                value={apelido}
                onChangeText={aoEscrever("apelido", setApelido)}
                maxLength={APELIDO_MAXIMO}
                autoCapitalize="words"
                autoComplete="nickname"
                textContentType="nickname"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => refEmail.current?.focus()}
                editable={!ocupado}
                ajuda={t("hintName")}
                erro={erroDe("apelido")}
              />
            ) : null}
            <Campo
              ref={refEmail}
              rotulo={t("labelEmail")}
              value={email}
              onChangeText={aoEscrever("email", setEmail)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => refSenha.current?.focus()}
              editable={!ocupado}
              erro={erroDe("email")}
            />
            <CampoSenha
              // Guardar e criar senha pedem sugestões diferentes ao celular
              key={modo}
              ref={refSenha}
              rotulo={t("labelPassword")}
              nova={criando}
              olho={{ mostrar: t("showPassword"), esconder: t("hidePassword") }}
              value={senha}
              onChangeText={aoEscrever("senha", setSenha)}
              returnKeyType={criando ? "done" : "go"}
              onSubmitEditing={criando ? undefined : enviar}
              editable={!ocupado}
              ajuda={criando ? t("hintPassword") : undefined}
              erro={erroDe("senha")}
            />

            <View style={estilos.atalhos}>
              {criando ? null : (
                <Botao tipo="texto" desabilitado={ocupado} onPress={() => setPainel("senha")}>
                  {t("forgotPassword")}
                </Botao>
              )}
              {comCodigos ? null : (
                <Botao tipo="texto" desabilitado={ocupado} onPress={() => setComCodigos(true)}>
                  {t(criando ? "codesRegister" : "codesSignIn")}
                </Botao>
              )}
            </View>

            {comCodigos ? (
              <Campo
                rotulo={t("labelGroupCode")}
                value={liga}
                onChangeText={(texto) => setLiga(texto.trim().toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={32}
                editable={!ocupado}
                ajuda={t("groupCodeHint")}
              />
            ) : null}
            {comCodigos && criando ? (
              <Campo
                rotulo={t("labelInviteCode")}
                value={convite}
                onChangeText={(texto) => setConvite(texto.trim().toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={8}
                editable={!ocupado}
                ajuda={t("inviteCodeHint")}
              />
            ) : null}

            {criando ? (
              <View>
                <Caixinha
                  marcada={aceitos}
                  onTrocar={(marcada) => {
                    setAceitos(marcada);
                    if (falta?.campo === "termos") setFalta(null);
                  }}
                  desabilitado={ocupado}
                  erro={erroDe("termos")}
                >
                  {t("termsLabel")}
                </Caixinha>
                <Botao
                  tipo="texto"
                  desabilitado={ocupado}
                  onPress={() => setPainel("termos")}
                  style={estilos.lerTermos}
                >
                  {t("termsRead")}
                </Botao>
              </View>
            ) : null}

            {textoFalha && !campoDaFalha ? <MensagemErro>{textoFalha}</MensagemErro> : null}
            {criando && falha?.codigo === "auth/email-already-in-use" ? (
              <Botao tipo="contorno" onPress={() => trocarModo("entrar")}>
                {t("signInInstead")}
              </Botao>
            ) : null}

            <Botao alto ocupado={ocupado} onPress={enviar}>
              {criando
                ? t(ocupado ? "btnRegistering" : "btnRegister")
                : t(ocupado ? "btnSigningIn" : "btnSignIn")}
            </Botao>
          </View>

          <View
            style={[
              estilos.coluna,
              estilos.rodape,
              { paddingBottom: Math.max(insets.bottom, ESPACO.p12) },
            ]}
          >
            <View style={estilos.sobre}>
              <Texto estilo="apoio" cor={colors.tinta2}>
                {t("footerSecurity")}
              </Texto>
              <Texto estilo="apoio" cor={colors.tinta2} tabular>
                {`${t("termsVersion")} ${getCurrentAppVersion()}`}
              </Texto>
            </View>
            <Botao
              tipo="texto"
              rotulo={t("otherLanguageLabel")}
              onPress={() => void changeLanguage(language === "pt-BR" ? "en-US" : "pt-BR")}
            >
              {t("otherLanguage")}
            </Botao>
          </View>
        </View>
      </ScrollView>

      {painel === "senha" ? (
        <SenhaPerdida
          emailInicial={email}
          t={t}
          onFechar={() => setPainel(null)}
          onTrocada={(novoEmail) => {
            setPainel(null);
            setEmail(novoEmail);
            setSenha("");
            setFalha(null);
            setFalta(null);
            setSenhaTrocada(true);
          }}
        />
      ) : null}
      <Termos
        aberto={painel === "termos"}
        texto={ajustes?.termsOfUseText}
        versao={versaoDosTermos}
        t={t}
        onFechar={() => setPainel(null)}
        onAceitar={() => {
          setAceitos(true);
          if (falta?.campo === "termos") setFalta(null);
          setPainel(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { flexGrow: 1 },
  porta: { overflow: "hidden", justifyContent: "flex-end" },
  trinco: { position: "absolute" },
  coluna: { width: "100%", maxWidth: LARGURA_MAXIMA_FOLHA, alignSelf: "center" },
  letreiro: { paddingHorizontal: ESPACO.p20, paddingBottom: ESPACO.p16 },
  frase: { maxWidth: 176 },
  folha: { flexGrow: 1 },
  formulario: { gap: ESPACO.p16, padding: ESPACO.p20, paddingTop: ESPACO.p16 },
  // O Aviso já traz a margem lateral da folha
  recado: { marginHorizontal: -ESPACO.p20, marginVertical: -ESPACO.p12 },
  atalhos: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: ESPACO.p20,
    marginVertical: -ESPACO.p8,
  },
  lerTermos: { alignSelf: "flex-start", marginLeft: 28 + ESPACO.p12 },
  rodape: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO.p20,
    marginTop: "auto",
    paddingHorizontal: ESPACO.p20,
  },
  sobre: { flex: 1 },
});
