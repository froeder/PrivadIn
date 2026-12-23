import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { X } from "lucide-react-native";
import type { Envio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import {
  adjustUserPoints,
  setUserCooldown,
  updateUserWonEditions,
} from "../../services/adminService";
import {
  MAX_REASON_LENGTH,
  MAX_TRANSFER_AMOUNT,
  adjustPoopcoins,
} from "../../services/poopcoinService";
import { ESPACO } from "../../theme";
import type { AppUser } from "../../types";
import { normalizeWonEditions } from "../../utils/editions";
import { formatNumber } from "../../utils/format";
import { nomeDe } from "../../utils/placar";
import { toRoman } from "../../utils/roman";
import { Botao, Campo, Linha, Prontos, Seletor, Texto, type Opcao } from "../ui";
import Confirmacao from "./Confirmacao";
import type { Aplicar } from "./PainelPessoa";

interface AcaoProps {
  pessoa: AppUser;
  admin: AppUser;
  envio: Envio;
  onAplicar: Aplicar;
  onCancelar: () => void;
}

type Sentido = "dar" | "tirar";

const SENTIDOS: Array<Opcao<Sentido>> = [
  { valor: "dar", nome: "Dar" },
  { valor: "tirar", nome: "Tirar" },
];

const prontos = (valores: number[], unidade: string) =>
  valores.map((valor) => ({
    valor,
    nome: formatNumber(valor),
    rotulo: `${formatNumber(valor)} ${unidade}`,
  }));

const PONTOS = prontos([2000, 5000], "pontos");
const POOPCOINS = prontos([5, 10, 50, 100], "poopcoins");
const ESPERA_PADRAO = 30;
const ESPERA_MAXIMA = 1440;
const ESPERAS = [
  { valor: 0, nome: "Tirar a espera" },
  ...[15, 30, 60, 120].map((valor) => ({ valor, nome: `${valor} min`, rotulo: `${valor} minutos` })),
];

const soDigitos = (texto: string) => texto.replace(/\D/g, "");

/** Quantidade e sentido separados: o teclado numérico do iPhone não tem o sinal de menos. */
function useAjuste() {
  const [sentido, setSentido] = useState<Sentido>("dar");
  const [texto, setTexto] = useState("");
  const quanto = Number(texto || 0);
  return {
    sentido,
    setSentido,
    texto,
    setTexto: (novo: string) => setTexto(soDigitos(novo)),
    quanto,
    delta: sentido === "dar" ? quanto : -quanto,
  };
}

export function AjustarPontos({ pessoa, admin, envio, onAplicar, onCancelar }: AcaoProps) {
  const { sentido, setSentido, texto, setTexto, quanto, delta } = useAjuste();
  const total = pessoa.totalPoints ?? 0;
  const semana = pessoa.weeklyPoints ?? 0;
  const frase = `${formatNumber(quanto)} ${quanto === 1 ? "ponto" : "pontos"}`;

  return (
    <Confirmacao
      acao={`${sentido === "dar" ? "Dar" : "Tirar"} ${frase}`}
      fazendo="Ajustando"
      falta={quanto === 0 ? "Falta dizer quantos" : null}
      perigo={sentido === "tirar"}
      envio={envio}
      onCancelar={onCancelar}
      onConfirmar={() =>
        onAplicar(
          () => adjustUserPoints(admin, pessoa, delta),
          "Os pontos não mudaram. Confira a conexão e tente de novo.",
          sentido === "dar"
            ? `${nomeDe(pessoa)} ganhou ${frase}.`
            : `${nomeDe(pessoa)} perdeu ${frase}.`
        )
      }
    >
      <Seletor opcoes={SENTIDOS} atual={sentido} onTrocar={setSentido} />
      <Campo
        rotulo="Quantos pontos"
        value={texto}
        onChangeText={setTexto}
        placeholder="2000"
        keyboardType="number-pad"
        maxLength={7}
      />
      <Prontos
        opcoes={PONTOS}
        atual={quanto || null}
        onEscolher={(valor) => setTexto(String(valor))}
      />
      <View style={estilos.sangria}>
        <Linha
          titulo="Pontos totais"
          apoio={`Agora, ${formatNumber(total)}`}
          valor={formatNumber(total + delta)}
        />
        <Linha
          titulo="Na semana"
          apoio={`Agora, ${formatNumber(semana)}`}
          valor={formatNumber(semana + delta)}
        />
      </View>
    </Confirmacao>
  );
}

export function AjustarPoopcoins({ pessoa, admin, envio, onAplicar, onCancelar }: AcaoProps) {
  const { sentido, setSentido, texto, setTexto, quanto, delta } = useAjuste();
  const [motivo, setMotivo] = useState("");
  const saldo = pessoa.poopcoinBalance ?? 0;
  const frase = `${formatNumber(quanto)} ${quanto === 1 ? "poopcoin" : "poopcoins"}`;
  const falta =
    quanto === 0
      ? "Falta dizer quantas"
      : quanto > MAX_TRANSFER_AMOUNT
        ? `O máximo são ${formatNumber(MAX_TRANSFER_AMOUNT)}`
        : !motivo.trim()
          ? "Falta o motivo"
          : null;

  return (
    <Confirmacao
      acao={`${sentido === "dar" ? "Dar" : "Tirar"} ${frase}`}
      fazendo="Ajustando"
      falta={falta}
      perigo={sentido === "tirar"}
      envio={envio}
      onCancelar={onCancelar}
      onConfirmar={() =>
        onAplicar(
          () => adjustPoopcoins(admin, pessoa, delta, motivo),
          "O saldo não mudou. Confira a conexão e tente de novo.",
          sentido === "dar"
            ? `${nomeDe(pessoa)} ganhou ${frase}.`
            : `${nomeDe(pessoa)} perdeu ${frase}.`
        )
      }
    >
      <Seletor opcoes={SENTIDOS} atual={sentido} onTrocar={setSentido} />
      <Campo
        rotulo="Quantas poopcoins"
        value={texto}
        onChangeText={setTexto}
        placeholder="10"
        keyboardType="number-pad"
        maxLength={6}
      />
      <Prontos
        opcoes={POOPCOINS}
        atual={quanto || null}
        onEscolher={(valor) => setTexto(String(valor))}
      />
      <Campo
        rotulo="Motivo"
        ajuda="Aparece no extrato da firma."
        value={motivo}
        onChangeText={setMotivo}
        placeholder="Correção de um registro perdido"
        maxLength={MAX_REASON_LENGTH}
        contador
        multiline
      />
      <View style={estilos.sangria}>
        <Linha
          titulo="Saldo"
          apoio={`Agora, ${formatNumber(saldo)}`}
          valor={formatNumber(saldo + delta)}
        />
      </View>
    </Confirmacao>
  );
}

interface FazerEsperarProps extends AcaoProps {
  /** Espera entre registros que vale para a firma toda */
  espera?: number;
}

export function FazerEsperar({
  pessoa,
  admin,
  espera,
  envio,
  onAplicar,
  onCancelar,
}: FazerEsperarProps) {
  const [texto, setTexto] = useState(String(ESPERA_PADRAO));
  const minutos = Number(texto || 0);
  const falta =
    texto === ""
      ? "Falta dizer quanto tempo"
      : minutos > ESPERA_MAXIMA
        ? `O máximo são ${formatNumber(ESPERA_MAXIMA)} min`
        : null;
  const nome = nomeDe(pessoa);
  const daFirma = espera ? `, de ${espera} min` : "";

  return (
    <Confirmacao
      acao={minutos === 0 ? "Tirar a espera" : `Fazer esperar ${minutos} min`}
      fazendo="Salvando"
      falta={falta}
      envio={envio}
      onCancelar={onCancelar}
      onConfirmar={() =>
        onAplicar(
          () => setUserCooldown(admin, pessoa.uid, pessoa.name, minutos),
          "A espera não mudou. Confira a conexão e tente de novo.",
          minutos === 0 ? `${nome} não tem mais espera extra.` : `${nome} vai esperar ${minutos} min.`
        )
      }
    >
      <Texto>
        {minutos === 0
          ? `A espera extra acaba agora. A da firma${daFirma}, continua contando desde o último registro.`
          : `Conta a partir de agora e vale uma vez. Depois disso, volta a espera da firma${daFirma}.`}
      </Texto>
      <Campo
        rotulo="Minutos de espera"
        value={texto}
        onChangeText={(novo) => setTexto(soDigitos(novo))}
        keyboardType="number-pad"
        maxLength={4}
        selectTextOnFocus
      />
      <Prontos
        opcoes={ESPERAS}
        atual={texto === "" ? null : minutos}
        onEscolher={(valor) => setTexto(String(valor))}
      />
    </Confirmacao>
  );
}

interface EditarEdicoesProps extends AcaoProps {
  /** Edição em disputa agora */
  atual?: number;
}

export function EditarEdicoes({
  pessoa,
  admin,
  atual,
  envio,
  onAplicar,
  onCancelar,
}: EditarEdicoesProps) {
  const { colors } = useTheme();
  const salvas = normalizeWonEditions(pessoa.wonEditions);
  const [edicoes, setEdicoes] = useState(salvas);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const mudou = edicoes.join() !== salvas.join();

  const juntar = (novas: number[]) =>
    setEdicoes((antes) => normalizeWonEditions([...antes, ...novas]));

  const adicionar = () => {
    const novas = normalizeWonEditions(texto);
    // A conversão ignora letra que não é romana: "abc" viraria a edição C
    if (novas.length === 0 || !/^(\d+|[ivxlcdm]+)([\s,;/]+(\d+|[ivxlcdm]+))*[\s,;/]*$/i.test(texto.trim())) {
      setErro("Escreva o número da edição, como 15 ou XV.");
      return;
    }
    juntar(novas);
    setTexto("");
    setErro(null);
  };

  return (
    <Confirmacao
      acao="Salvar edições"
      fazendo="Salvando"
      falta={texto.trim() ? "Falta adicionar a edição escrita" : mudou ? null : "Nada mudou ainda"}
      envio={envio}
      onCancelar={onCancelar}
      onConfirmar={() =>
        onAplicar(
          () => updateUserWonEditions(pessoa.uid, edicoes, admin),
          "As edições não mudaram. Confira a conexão e tente de novo.",
          `Edições de ${nomeDe(pessoa)} salvas.`
        )
      }
    >
      <Texto>
        Cada edição vira uma plaquinha no perfil de {nomeDe(pessoa)}. Esta mudança não aparece na
        Auditoria.
      </Texto>
      <View style={estilos.sangria}>
        {edicoes.length === 0 ? (
          <Linha titulo="Nenhuma edição" />
        ) : (
          edicoes.map((edicao) => (
            <Linha
              key={edicao}
              titulo={`Edição ${toRoman(edicao)}`}
              apoio={salvas.includes(edicao) ? undefined : "Nova"}
              rotulo={`Tirar a edição ${toRoman(edicao)}`}
              onPress={() => setEdicoes((antes) => antes.filter((outra) => outra !== edicao))}
              fim={<X size={20} color={colors.tinta2} strokeWidth={2.25} />}
            />
          ))
        )}
      </View>
      <Campo
        rotulo="Adicionar edições"
        ajuda="Número ou romano. Separe com vírgula."
        erro={erro}
        value={texto}
        onChangeText={(novo) => {
          setTexto(novo);
          setErro(null);
        }}
        placeholder="15, XVI"
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={adicionar}
        returnKeyType="done"
      />
      {texto.trim() ? (
        <Botao tipo="contorno" onPress={adicionar}>
          Adicionar
        </Botao>
      ) : atual && !edicoes.includes(atual) ? (
        <Botao tipo="contorno" onPress={() => juntar([atual])}>
          {`Adicionar a atual, ${toRoman(atual)}`}
        </Botao>
      ) : null}
    </Confirmacao>
  );
}

const estilos = StyleSheet.create({
  sangria: { marginHorizontal: -ESPACO.p20 },
});
