import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { AppUser } from "../types";
import {
  MAX_REASON_LENGTH,
  MAX_TRANSFER_AMOUNT,
  formatPoopcoins,
  getActiveUsers,
  getTransferablePoopcoins,
  transferPoopcoins,
} from "../services/poopcoinService";
import { useTheme } from "../hooks/useTheme";
import { ESPACO, FONTE, RAIO, TOQUE_MINIMO } from "../theme";
import { mensagemDe } from "../utils/erros";
import { nomeDe } from "../utils/placar";
import UserAvatar from "./UserAvatar";
import {
  Abas,
  Botao,
  Campo,
  Carregando,
  Folheto,
  Linha,
  MensagemErro,
  Texto,
  Vazio,
} from "./ui";

interface TransferPoopcoinsModalProps {
  visible: boolean;
  currentUser: AppUser;
  initialRecipientUser?: AppUser | null;
  onClose: () => void;
  onSuccess: () => void;
}

type Etapa = "quem" | "quanto" | "conferir" | "enviado";

/** Pelo ID pode não haver perfil carregado, só o UID. */
interface Destino {
  uid: string;
  pessoa?: AppUser;
}

const VALORES_PRONTOS = [1, 5, 10, 50, 100];
const VALOR_INICIAL = "5";

function Avatar({ pessoa }: { pessoa: AppUser }) {
  const { colors } = useTheme();
  return (
    <UserAvatar
      name={nomeDe(pessoa)}
      avatar={pessoa.avatar}
      badge={pessoa.equippedBadge}
      size={40}
      borderWidth={0}
      backgroundColor={colors.bancada}
      textColor={colors.tinta}
      fontFamily={FONTE.gabarito800}
    />
  );
}

/** Envio em três passos no mesmo folheto: para quem, quanto e conferir. */
export default function TransferPoopcoinsModal({
  visible,
  currentUser,
  initialRecipientUser,
  onClose,
  onSuccess,
}: TransferPoopcoinsModalProps) {
  const { colors } = useTheme();
  const [etapa, setEtapa] = useState<Etapa>("quem");
  // Indefinido enquanto carrega; nulo quando falhou
  const [colegas, setColegas] = useState<AppUser[] | null | undefined>(undefined);
  const [forma, setForma] = useState<"lista" | "id">("lista");
  const [busca, setBusca] = useState("");
  const [idDigitado, setIdDigitado] = useState("");
  const [destino, setDestino] = useState<Destino | null>(null);
  const [quantia, setQuantia] = useState(VALOR_INICIAL);
  const [recado, setRecado] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const disponivel = getTransferablePoopcoins(currentUser);
  const preso = Math.max(0, Number(currentUser.poopcoinBalance ?? 0) - disponivel);
  const valor = parseInt(quantia, 10) || 0;
  const nomeDestino = destino?.pessoa ? nomeDe(destino.pessoa) : "este ID";

  const carregarColegas = useCallback(async () => {
    setColegas(undefined);
    const pessoas = await getActiveUsers();
    // Quem abre a tela é uma conta ativa: lista vazia é falha de rede
    setColegas(
      pessoas.length === 0 ? null : pessoas.filter((pessoa) => pessoa.uid !== currentUser.uid)
    );
  }, [currentUser.uid]);

  useEffect(() => {
    if (!visible) return;
    setEtapa(initialRecipientUser ? "quanto" : "quem");
    setDestino(
      initialRecipientUser ? { uid: initialRecipientUser.uid, pessoa: initialRecipientUser } : null
    );
    setForma("lista");
    setBusca("");
    setIdDigitado("");
    setQuantia(VALOR_INICIAL);
    setRecado("");
    setErro(null);
    carregarColegas();
  }, [visible, initialRecipientUser, carregarColegas]);

  const encontrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!colegas || !termo) return colegas ?? [];
    return colegas.filter((pessoa) =>
      [pessoa.name, pessoa.nickname, pessoa.email].some((t) => t?.toLowerCase().includes(termo))
    );
  }, [colegas, busca]);

  const irPara = (proxima: Etapa) => {
    setErro(null);
    setEtapa(proxima);
  };

  const escolher = (proximo: Destino) => {
    setDestino(proximo);
    irPara("quanto");
  };

  const usarId = () => {
    const uid = idDigitado.trim();
    if (!uid) setErro("Cole o ID que a pessoa mandou");
    else if (uid === currentUser.uid) setErro("Esse ID é o seu");
    else escolher({ uid, pessoa: colegas?.find((pessoa) => pessoa.uid === uid) });
  };

  const conferir = () => {
    if (valor <= 0) setErro("Digite um número maior que zero");
    else if (valor > disponivel) setErro(`Você pode enviar até ${formatPoopcoins(disponivel)}`);
    else if (valor > MAX_TRANSFER_AMOUNT) {
      setErro(`O limite por envio é ${formatPoopcoins(MAX_TRANSFER_AMOUNT)}`);
    } else irPara("conferir");
  };

  const enviar = async () => {
    if (!destino) return;
    setErro(null);
    setEnviando(true);
    try {
      await transferPoopcoins(currentUser, destino.uid, valor, recado);
      onSuccess();
      setEtapa("enviado");
    } catch (err) {
      console.error(err);
      setErro(mensagemDe(err, "Nada foi enviado. Confira a conexão e tente de novo."));
    } finally {
      setEnviando(false);
    }
  };

  const fechar = () => {
    if (!enviando) onClose();
  };

  const quem = () => (
    <>
      <View style={estilos.sangria}>
        <Abas
          opcoes={[
            { valor: "lista", nome: "Colegas" },
            { valor: "id", nome: "Por ID" },
          ]}
          atual={forma}
          onTrocar={(proxima) => {
            setErro(null);
            setForma(proxima);
          }}
        />
      </View>
      {forma === "id" ? (
        <>
          <Campo
            rotulo="ID de quem vai receber"
            value={idDigitado}
            onChangeText={(texto) => {
              setIdDigitado(texto);
              setErro(null);
            }}
            ajuda="A pessoa copia em Moedas, no botão Copiar meu ID."
            erro={erro}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Botao onPress={usarId}>Continuar</Botao>
        </>
      ) : (
        <>
          <Campo
            rotulo="Buscar colega"
            rotuloOculto
            value={busca}
            onChangeText={setBusca}
            placeholder="Nome, apelido ou e-mail"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={estilos.sangria}>
            {colegas === undefined ? <Carregando linhas={4} /> : null}
            {colegas === null ? (
              <Vazio titulo="A lista não carregou" texto="Confira a conexão e tente de novo.">
                <Botao onPress={carregarColegas}>Tentar de novo</Botao>
              </Vazio>
            ) : null}
            {colegas && encontrados.length === 0 ? (
              <Texto cor={colors.tinta2} style={estilos.ninguem} accessibilityLiveRegion="polite">
                {busca.trim() ? `Ninguém com “${busca.trim()}”.` : "Só tem você por aqui."}
              </Texto>
            ) : null}
            {encontrados.map((pessoa) => {
              const saldo = `${formatPoopcoins(pessoa.poopcoinBalance || 0)} PC`;
              return (
                <Linha
                  key={pessoa.uid}
                  titulo={nomeDe(pessoa)}
                  valor={saldo}
                  inicio={<Avatar pessoa={pessoa} />}
                  onPress={() => escolher({ uid: pessoa.uid, pessoa })}
                  rotulo={`Enviar para ${nomeDe(pessoa)}, tem ${saldo}`}
                />
              );
            })}
          </View>
        </>
      )}
    </>
  );

  const quanto = () => (
    <>
      <View style={estilos.destino}>
        {destino?.pessoa ? <Avatar pessoa={destino.pessoa} /> : null}
        <Texto estilo="nome" style={estilos.nomeDestino} numberOfLines={2}>
          {destino?.pessoa ? nomeDe(destino.pessoa) : destino?.uid}
        </Texto>
        <Botao tipo="texto" onPress={() => irPara("quem")} rotulo="Trocar quem recebe">
          Trocar
        </Botao>
      </View>
      <Campo
        rotulo="Quantos poopcoins"
        value={quantia}
        onChangeText={(texto) => {
          setQuantia(texto.replace(/\D/g, ""));
          setErro(null);
        }}
        keyboardType="number-pad"
        maxLength={7}
        ajuda={
          preso > 0
            ? `Você pode enviar até ${formatPoopcoins(disponivel)}. Outros ${formatPoopcoins(preso)} vieram de convite e só valem no Cuiter e na Loja.`
            : `Você pode enviar até ${formatPoopcoins(disponivel)}.`
        }
        erro={erro}
      />
      <View style={estilos.prontos}>
        {[...VALORES_PRONTOS, disponivel].map((pronto, i) => {
          const tudo = i === VALORES_PRONTOS.length;
          const escolhido = valor === pronto && (tudo ? !VALORES_PRONTOS.includes(pronto) : true);
          return (
            <Pressable
              key={tudo ? "tudo" : pronto}
              onPress={() => {
                setQuantia(String(Math.floor(pronto)));
                setErro(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={tudo ? `Tudo, ${formatPoopcoins(pronto)}` : String(pronto)}
              accessibilityState={{ selected: escolhido }}
              style={({ pressed }) => [
                estilos.pronto,
                { borderColor: colors.tinta },
                escolhido && { backgroundColor: colors.tinta },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Texto forte cor={escolhido ? colors.louca : colors.tinta} tabular>
                {tudo ? "Tudo" : String(pronto)}
              </Texto>
            </Pressable>
          );
        })}
      </View>
      <Campo
        rotulo="Recado"
        ajuda="Opcional. Aparece no extrato da firma."
        value={recado}
        onChangeText={setRecado}
        maxLength={MAX_REASON_LENGTH}
        contador
        multiline
        placeholder="Pelo papel emprestado"
      />
      <Botao onPress={conferir} desabilitado={disponivel <= 0}>
        {disponivel <= 0 ? "Sem poopcoins para enviar" : "Conferir envio"}
      </Botao>
    </>
  );

  const conferencia = () => (
    <>
      <View style={estilos.sangria}>
        <Linha
          titulo="Para"
          apoio={destino?.pessoa ? undefined : destino?.uid}
          valor={destino?.pessoa ? nomeDestino : undefined}
        />
        <Linha
          titulo="Seu saldo depois"
          valor={`${formatPoopcoins(Number(currentUser.poopcoinBalance ?? 0) - valor)} PC`}
        />
      </View>
      {recado.trim() ? <Texto>“{recado.trim()}”</Texto> : null}
      <Texto>O envio cai na hora e não dá para desfazer por aqui.</Texto>
      {erro ? <MensagemErro>{erro}</MensagemErro> : null}
      <Botao ocupado={enviando} onPress={enviar}>
        {enviando ? "Enviando" : `Enviar ${formatPoopcoins(valor)} PC`}
      </Botao>
      <Botao tipo="contorno" desabilitado={enviando} onPress={() => irPara("quanto")}>
        Voltar
      </Botao>
    </>
  );

  const passos: Record<Etapa, { titulo: string; corpo: () => React.ReactNode }> = {
    quem: { titulo: "Enviar para quem?", corpo: quem },
    quanto: { titulo: "Enviar quanto?", corpo: quanto },
    conferir: { titulo: `Enviar ${formatPoopcoins(valor)} PC?`, corpo: conferencia },
    enviado: {
      titulo: `${formatPoopcoins(valor)} PC ${valor === 1 ? "enviado" : "enviados"}`,
      corpo: () => (
        <>
          <Texto>
            {destino?.pessoa
              ? `Já estão na conta de ${nomeDestino}.`
              : "Já estão na conta de quem você indicou."}
          </Texto>
          <Botao onPress={fechar}>Fechar</Botao>
        </>
      ),
    },
  };
  const passo = passos[etapa];

  return (
    <Folheto aberto={visible} titulo={passo.titulo} onFechar={fechar}>
      {passo.corpo()}
    </Folheto>
  );
}

const estilos = StyleSheet.create({
  // Abas e linhas trazem a própria margem lateral
  sangria: { marginHorizontal: -ESPACO.p20 },
  ninguem: { paddingHorizontal: ESPACO.p20, paddingVertical: ESPACO.p12 },
  destino: { flexDirection: "row", alignItems: "center", gap: ESPACO.p12 },
  nomeDestino: { flex: 1 },
  prontos: { flexDirection: "row", flexWrap: "wrap", gap: ESPACO.p8 },
  pronto: {
    minWidth: TOQUE_MINIMO + 4,
    minHeight: TOQUE_MINIMO,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: ESPACO.p8,
    borderWidth: 2,
    borderRadius: RAIO.placa,
  },
});
