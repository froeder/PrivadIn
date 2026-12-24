import React, { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Check } from "lucide-react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { ESPACO, FONTE, LINHA, RAIO, TOQUE_MINIMO } from "../../theme";
import type { AppUser } from "../../types";
import { ehFotoPerdida, removerFoto as apagarFoto, salvarFoto as enviarFoto } from "../../services/fotoService";
import { updateUserProfileCustomization } from "../../services/poopService";
import { LOUCAS, loucaDe } from "../../utils/loucas";
import UserAvatar from "../UserAvatar";
import { Botao, Campo, Folheto, MensagemErro, Texto } from "../ui";
import Recorte, { type FotoEscolhida } from "./Recorte";

const EMOJIS = [
  "🚽", "💩", "👑", "🚀", "💎", "🦄", "⚡", "🕶️",
  "🎮", "🦁", "🧻", "💰", "☕", "🔥", "🐱", "🐶",
];
const EMOJI_SEM_FOTO = "🚽";
const ABRIR_CONFIGURACOES = "Abrir configurações";

const ehFoto = (avatar?: string) => /^(https?:|data:)/.test(avatar ?? "");
const FOTO_PERDIDA = "Sua foto antiga não está mais disponível. Escolha a foto de novo.";

export interface FormularioProps {
  user: AppUser;
  /** Avisa quando há algo que se perde ao voltar */
  onMudou: (mudou: boolean) => void;
  onSalvo: (recado: string) => void;
}

interface IdentidadeProps extends FormularioProps {
  /** A parede da página acompanha a louça escolhida, antes de salvar */
  louca: string;
  onLouca: (valor: string) => void;
  /** A foto é salva na hora, sem esperar o resto do formulário */
  onFoto: () => void;
}

export default function Identidade({
  user,
  louca,
  onLouca,
  onFoto,
  onMudou,
  onSalvo,
}: IdentidadeProps) {
  const { colors } = useTheme();
  const nomeAtual = user.nickname || user.name || "";
  const emojiAtual = ehFoto(user.avatar) ? "" : (user.avatar ?? "").trim();
  const [apelido, setApelido] = useState(nomeAtual);
  const [frase, setFrase] = useState(user.bio ?? "");
  const perdeuFoto = ehFotoPerdida(user.avatar);
  const [foto, setFoto] = useState(ehFoto(user.avatar) && !perdeuFoto ? user.avatar : undefined);
  const [emoji, setEmoji] = useState(emojiAtual);
  const [semApelido, setSemApelido] = useState(false);

  const [folheto, setFolheto] = useState<"recorte" | "remover" | null>(null);
  const [escolhida, setEscolhida] = useState<FotoEscolhida | null>(null);
  const [recadoFoto, setRecadoFoto] = useState<{ texto: string; permissao?: boolean } | null>(
    perdeuFoto ? { texto: FOTO_PERDIDA } : null
  );
  const envio = useEnvio();
  const envioFoto = useEnvio();

  const loucaAtual = loucaDe(user.themeColor).valor;
  const mudou =
    apelido.trim() !== nomeAtual.trim() ||
    frase.trim() !== (user.bio ?? "").trim() ||
    (!foto && emoji !== "" && emoji !== emojiAtual) ||
    louca !== loucaAtual;
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const escolherFoto = async (origem: "galeria" | "camera") => {
    const daGaleria = origem === "galeria";
    setRecadoFoto(null);
    try {
      const permissao = daGaleria
        ? await ImagePicker.requestMediaLibraryPermissionsAsync()
        : await ImagePicker.requestCameraPermissionsAsync();
      if (!permissao.granted) {
        setRecadoFoto({
          texto: `O PrivadIn está sem acesso à ${daGaleria ? "galeria" : "câmera"}. Libere nas configurações do celular.`,
          permissao: true,
        });
        return;
      }
      const resultado = daGaleria
        ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 })
        : await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (resultado.canceled || !resultado.assets[0]) return;
      const { uri, width, height } = resultado.assets[0];
      envioFoto.setErro(null);
      setEscolhida({ uri, width, height });
      setFolheto("recorte");
    } catch (err) {
      console.warn("Escolha da foto:", err);
      setRecadoFoto({ texto: `A ${daGaleria ? "galeria" : "câmera"} não abriu. Tente de novo.` });
    }
  };

  const salvarFoto = async (gerar: () => Promise<string>) => {
    const deu = await envioFoto.enviar(
      async () => setFoto(await enviarFoto(user.uid, await gerar())),
      "A foto não foi salva. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setFolheto(null);
    setRecadoFoto({ texto: "Foto salva." });
    onFoto();
  };

  const removerFoto = async () => {
    const novo = emoji || EMOJI_SEM_FOTO;
    const deu = await envioFoto.enviar(
      () => apagarFoto(user.uid, novo),
      "A foto continua no perfil. Confira a conexão e tente de novo."
    );
    if (!deu) return;
    setFoto(undefined);
    setEmoji(novo);
    setFolheto(null);
    setRecadoFoto({ texto: "Foto removida." });
    onFoto();
  };

  const fecharFolheto = () => {
    if (!envioFoto.ocupado) setFolheto(null);
  };

  const salvar = async () => {
    if (!apelido.trim()) {
      setSemApelido(true);
      return;
    }
    const deu = await envio.enviar(
      () =>
        updateUserProfileCustomization(user.uid, {
          nickname: apelido.trim(),
          bio: frase.trim(),
          // Só vai o que a pessoa escolheu: a foto já foi salva no envio dela
          ...(!foto && emoji ? { avatar: emoji } : {}),
          ...(louca !== loucaAtual ? { themeColor: louca } : {}),
        }),
      "A identidade não foi salva. Confira a conexão e tente de novo."
    );
    if (deu) onSalvo("Identidade salva.");
  };

  return (
    <View style={estilos.formulario}>
      <View style={estilos.foto}>
        <UserAvatar
          avatar={foto ?? emoji}
          badge={user.equippedBadge}
          name={apelido || nomeAtual}
          size={84}
          borderWidth={0}
          backgroundColor={colors[loucaDe(louca).cor]}
          textColor={colors.tinta}
          fontFamily={FONTE.gabarito800}
        />
        <View style={estilos.acoesFoto}>
          <Botao tipo="texto" onPress={() => escolherFoto("galeria")}>
            {foto ? "Trocar foto" : "Escolher foto da galeria"}
          </Botao>
          <Botao tipo="texto" onPress={() => escolherFoto("camera")}>
            Tirar foto agora
          </Botao>
          {foto ? (
            <Botao
              tipo="texto"
              onPress={() => {
                envioFoto.setErro(null);
                setFolheto("remover");
              }}
            >
              Remover foto
            </Botao>
          ) : null}
        </View>
      </View>
      {recadoFoto ? (
        <View accessibilityLiveRegion="polite">
          <Texto forte>{recadoFoto.texto}</Texto>
          {recadoFoto.permissao ? (
            <Botao
              tipo="texto"
              onPress={() => Linking.openSettings().catch(() => undefined)}
              style={estilos.configuracoes}
            >
              {ABRIR_CONFIGURACOES}
            </Botao>
          ) : null}
        </View>
      ) : null}

      <Campo
        rotulo="Apelido"
        value={apelido}
        onChangeText={(texto) => {
          setApelido(texto);
          setSemApelido(false);
        }}
        placeholder="Mestre do Trono"
        maxLength={28}
        contador
        ajuda="É o nome no ranking e no Cuiter."
        erro={semApelido ? "Escreva um apelido para salvar." : null}
      />
      <Campo
        rotulo="Frase"
        value={frase}
        onChangeText={setFrase}
        placeholder="Trabalhando duro, faturando sentado."
        maxLength={120}
        contador
        multiline
      />

      {foto ? null : (
        <View>
          <Texto forte>Emoji no lugar da foto</Texto>
          {user.equippedBadge ? (
            <Texto estilo="apoio" cor={colors.tinta2}>
              Enquanto você usar o emblema {user.equippedBadge} da Loja, é ele que aparece.
            </Texto>
          ) : null}
          <View style={estilos.emojis}>
            {EMOJIS.map((opcao) => {
              const aqui = emoji === opcao;
              return (
                <Pressable
                  key={opcao}
                  onPress={() => setEmoji(opcao)}
                  accessibilityRole="radio"
                  accessibilityLabel={opcao}
                  accessibilityState={{ checked: aqui }}
                  style={({ pressed }) => [
                    estilos.emoji,
                    { borderColor: aqui ? colors.tinta : colors.rejunte },
                    aqui && { borderWidth: 3 },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Texto maxFontSizeMultiplier={1} style={estilos.desenho}>
                    {opcao}
                  </Texto>
                </Pressable>
              );
            })}
          </View>
          <Campo
            rotulo="Outro emoji"
            value={EMOJIS.includes(emoji) ? "" : emoji}
            onChangeText={(texto) => setEmoji(texto.trim() || emojiAtual)}
            placeholder="Escreva um aqui"
            maxLength={4}
          />
        </View>
      )}

      <View accessibilityRole="radiogroup" accessibilityLabel="Cor da louça">
        <Texto forte>Cor da louça</Texto>
        <Texto estilo="apoio" cor={colors.tinta2}>
          Pinta a parede atrás do seu crachá.
        </Texto>
        <View style={estilos.loucas}>
          {LOUCAS.map(({ valor, cor, nome }) => {
            const aqui = valor === louca;
            return (
              <Pressable
                key={valor}
                onPress={() => onLouca(valor)}
                accessibilityRole="radio"
                accessibilityLabel={nome}
                accessibilityState={{ checked: aqui }}
                style={({ pressed }) => [estilos.louca, pressed && { opacity: 0.7 }]}
              >
                <View
                  style={[
                    estilos.amostra,
                    { backgroundColor: colors[cor], borderColor: aqui ? colors.tinta : colors[cor] },
                  ]}
                >
                  {aqui ? <Check size={24} color={colors.tinta} strokeWidth={3} /> : null}
                </View>
                <Texto estilo="apoio" forte={aqui}>
                  {nome}
                </Texto>
              </Pressable>
            );
          })}
        </View>
      </View>

      {envio.erro ? <MensagemErro>{envio.erro}</MensagemErro> : null}
      <Botao ocupado={envio.ocupado} onPress={salvar}>
        {envio.ocupado ? "Salvando" : "Salvar identidade"}
      </Botao>

      <Folheto
        aberto={folheto !== null}
        titulo={folheto === "remover" ? "Remover a foto?" : "Enquadrar a foto"}
        onFechar={fecharFolheto}
      >
        {folheto === "recorte" && escolhida ? (
          <Recorte
            foto={escolhida}
            ocupado={envioFoto.ocupado}
            erro={envioFoto.erro}
            onSalvar={salvarFoto}
            onCancelar={fecharFolheto}
          />
        ) : null}
        {folheto === "remover" ? (
          <>
            <Texto>No lugar dela entra o emoji {emoji || EMOJI_SEM_FOTO}.</Texto>
            {envioFoto.erro ? <MensagemErro>{envioFoto.erro}</MensagemErro> : null}
            <Botao tipo="perigo" ocupado={envioFoto.ocupado} onPress={removerFoto}>
              {envioFoto.ocupado ? "Removendo" : "Remover foto"}
            </Botao>
            <Botao tipo="contorno" desabilitado={envioFoto.ocupado} onPress={fecharFolheto}>
              Cancelar
            </Botao>
          </>
        ) : null}
      </Folheto>
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: { padding: ESPACO.p20, gap: ESPACO.p20 },
  foto: { flexDirection: "row", alignItems: "center", gap: ESPACO.p20 },
  acoesFoto: { flex: 1, alignItems: "flex-start" },
  configuracoes: { alignSelf: "flex-start" },
  emojis: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: ESPACO.p8,
    marginTop: ESPACO.p8,
    marginBottom: ESPACO.p16,
  },
  emoji: {
    width: TOQUE_MINIMO + 4,
    height: TOQUE_MINIMO + 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: LINHA,
    borderRadius: RAIO.placa,
  },
  desenho: { fontSize: 24, lineHeight: 32 },
  loucas: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: ESPACO.p12,
    marginTop: ESPACO.p8,
  },
  louca: { width: "47%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: ESPACO.p12 },
  amostra: {
    width: 56,
    height: TOQUE_MINIMO,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderRadius: RAIO.papel,
  },
});
