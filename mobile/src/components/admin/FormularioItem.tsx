import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useEnvio } from "../../hooks/useEnvio";
import { useTheme } from "../../hooks/useTheme";
import { calculateCurrentItemPrice, saveShopItem } from "../../services/poopcoinService";
import { ESPACO } from "../../theme";
import type { AppUser, ShopItem, ShopItemCategory, ShopItemRarity } from "../../types";
import { formatPoopcoins } from "../../utils/format";
import { RARIDADE } from "../../utils/loja";
import { Botao, Campo, Ferrolho, Linha, MensagemErro, Prontos, Secao, Texto } from "../ui";

export const NOME_CATEGORIA: Record<ShopItemCategory, string> = {
  title: "Título",
  badge: "Emblema",
  perk: "Privilégio",
};

const O_QUE_FAZ: Record<ShopItemCategory, string> = {
  title: "O nome do item aparece embaixo do nome da pessoa.",
  badge: "O ícone aparece junto da foto da pessoa.",
  perk: "Fica com quem comprar. O efeito é o que você escrever abaixo.",
};

const CATEGORIAS = (Object.keys(NOME_CATEGORIA) as ShopItemCategory[]).map((valor) => ({
  valor,
  nome: NOME_CATEGORIA[valor],
}));
const RARIDADES = (Object.keys(RARIDADE) as ShopItemRarity[]).map((valor) => ({
  valor,
  nome: RARIDADE[valor],
}));

const MULTIPLICADOR_PADRAO = 1.15;
const ICONE_PADRAO = "🎁";

/** O banco guarda 1,15; a tela fala em 15% a mais por venda. */
export const emPorcento = (multiplicador = MULTIPLICADOR_PADRAO) =>
  String(Math.round((multiplicador - 1) * 10000) / 100).replace(".", ",");
const emMultiplicador = (texto: string) =>
  Math.round(10000 + parseFloat(texto.replace(",", ".")) * 100) / 10000;

const escrever = (item: ShopItem | null) => ({
  nome: item?.name ?? "",
  descricao: item?.description ?? "",
  icone: item?.icon ?? "👑",
  categoria: item?.category ?? ("title" as ShopItemCategory),
  raridade: item?.rarity ?? ("comum" as ShopItemRarity),
  efeito: item?.perkEffect ?? "",
  preco: String(item?.basePrice ?? item?.price ?? 20),
  cheio: String(item?.initialStock ?? 10),
  estoque: String(item?.currentStock ?? item?.initialStock ?? 10),
  aumento: emPorcento(item?.priceMultiplier),
  aVenda: item?.active !== false,
});

type Textos = ReturnType<typeof escrever>;

function conferir({ nome, preco, cheio, estoque, aumento }: Textos) {
  return {
    nome: nome.trim() ? null : "Escreva o nome do item.",
    preco: Number(preco) >= 1 ? null : "Escreva 1 ou mais.",
    cheio: Number(cheio) >= 1 ? null : "Escreva 1 ou mais.",
    estoque: !estoque
      ? "Escreva quantos há agora."
      : Number(estoque) > Number(cheio)
        ? `Não pode passar de ${cheio || 0}.`
        : null,
    aumento: emMultiplicador(aumento) >= 1 ? null : "Escreva zero ou mais, como 15.",
  };
}

interface FormularioItemProps {
  admin: AppUser;
  /** Sem item, é um novo */
  item: ShopItem | null;
  onMudou: (mudou: boolean) => void;
  onSalvo: (texto: string) => void;
}

export default function FormularioItem({ admin, item, onMudou, onSalvo }: FormularioItemProps) {
  const { colors } = useTheme();
  const [salvos] = useState(() => escrever(item));
  const [textos, setTextos] = useState(salvos);
  const [conferido, setConferido] = useState(false);
  const { ocupado, erro, enviar } = useEnvio();

  const mudou = (Object.keys(textos) as Array<keyof Textos>).some(
    (chave) => textos[chave] !== salvos[chave]
  );
  useEffect(() => onMudou(mudou), [mudou, onMudou]);

  const erros = conferir(textos);
  const certo = Object.values(erros).every((problema) => problema === null);
  const trocar = (novo: Partial<Textos>) => setTextos((antes) => ({ ...antes, ...novo }));

  const cheio = Number(textos.cheio);
  const precoCom = (restam: number) =>
    formatPoopcoins(
      calculateCurrentItemPrice({
        basePrice: Number(textos.preco),
        initialStock: cheio,
        currentStock: restam,
        priceMultiplier: emMultiplicador(textos.aumento),
      })
    );
  const metade = cheio - Math.floor(cheio / 2);

  const salvar = async () => {
    setConferido(true);
    if (!certo) return;
    const nome = textos.nome.trim();
    const deu = await enviar(
      () =>
        saveShopItem(admin, {
          id: item?.id,
          name: nome,
          description: textos.descricao.trim(),
          category: textos.categoria,
          rarity: textos.raridade,
          icon: textos.icone.trim() || ICONE_PADRAO,
          basePrice: Number(textos.preco),
          initialStock: cheio,
          currentStock: Number(textos.estoque),
          priceMultiplier: emMultiplicador(textos.aumento),
          // O campo só aparece em privilégio; ao mudar de categoria, o efeito não vai junto
          perkEffect:
            textos.categoria === "perk" || textos.categoria === item?.category
              ? textos.efeito.trim() || undefined
              : undefined,
          active: textos.aVenda,
        }),
      "O item não foi salvo. Confira a conexão e tente de novo."
    );
    if (deu) onSalvo(item ? `“${nome}” salvo.` : `“${nome}” está na Loja.`);
  };

  const numero = (
    chave: "preco" | "cheio" | "estoque",
    rotulo: string,
    unidade?: string,
    ajuda?: string
  ) => (
    <Campo
      rotulo={rotulo}
      value={textos[chave]}
      onChangeText={(texto) => trocar({ [chave]: texto.replace(/\D/g, "") })}
      keyboardType="number-pad"
      maxLength={6}
      ajuda={ajuda}
      erro={conferido ? erros[chave] : null}
      fim={unidade ? <Texto cor={colors.tinta2}>{unidade}</Texto> : null}
    />
  );

  return (
    <>
      <View style={estilos.bloco}>
        <Campo
          rotulo="Nome"
          value={textos.nome}
          onChangeText={(nome) => trocar({ nome })}
          placeholder="Rei do Trono"
          maxLength={50}
          erro={conferido ? erros.nome : null}
        />
        <Campo
          rotulo="Descrição"
          value={textos.descricao}
          onChangeText={(descricao) => trocar({ descricao })}
          placeholder="Para quem não larga o posto"
          maxLength={200}
          contador
          multiline
        />
        <Campo
          rotulo="Ícone"
          ajuda="Um emoji."
          value={textos.icone}
          onChangeText={(icone) => trocar({ icone })}
          placeholder={ICONE_PADRAO}
          maxLength={10}
        />
        <View style={estilos.grupo}>
          <Texto forte>Categoria</Texto>
          <Prontos
            opcoes={CATEGORIAS}
            atual={textos.categoria}
            onEscolher={(categoria) => trocar({ categoria })}
          />
          <Texto estilo="apoio" cor={colors.tinta2}>
            {O_QUE_FAZ[textos.categoria]}
          </Texto>
        </View>
        {textos.categoria === "perk" ? (
          <Campo
            rotulo="Efeito"
            ajuda="O que a pessoa ganha. Aparece na Loja."
            value={textos.efeito}
            onChangeText={(efeito) => trocar({ efeito })}
            maxLength={100}
            contador
          />
        ) : null}
        <View style={estilos.grupo}>
          <Texto forte>Raridade</Texto>
          <Prontos
            opcoes={RARIDADES}
            atual={textos.raridade}
            onEscolher={(raridade) => trocar({ raridade })}
          />
        </View>
      </View>

      <Secao titulo="Preço e estoque">
        <View style={[estilos.bloco, estilos.semTopo]}>
          {numero("preco", "Preço base", "poopcoins")}
          <Campo
            rotulo="Aumento por venda"
            ajuda="Sobre o preço base, a cada unidade que sai."
            value={textos.aumento}
            onChangeText={(aumento) => trocar({ aumento: aumento.replace(/[^\d.,]/g, "") })}
            keyboardType="decimal-pad"
            maxLength={6}
            erro={conferido ? erros.aumento : null}
            fim={<Texto cor={colors.tinta2}>%</Texto>}
          />
          {numero("cheio", "Estoque cheio", "unidades")}
          {numero("estoque", "Estoque agora", "unidades")}
        </View>
        {erros.preco || erros.cheio || erros.aumento ? null : (
          <View accessibilityLiveRegion="polite" style={estilos.simulacao}>
            <Linha titulo="Com o estoque cheio" valor={`${precoCom(cheio)} PC`} />
            {cheio > 2 ? (
              <Linha
                titulo="Com metade vendida"
                apoio={`Restam ${metade}`}
                valor={`${precoCom(metade)} PC`}
              />
            ) : null}
            {cheio > 1 ? <Linha titulo="A última unidade" valor={`${precoCom(1)} PC`} /> : null}
          </View>
        )}
      </Secao>

      <Ferrolho
        titulo="À venda"
        apoio={textos.aVenda ? "Aparece na Loja." : "Fica guardado aqui, fora da Loja."}
        ligado={textos.aVenda}
        onTrocar={(aVenda) => trocar({ aVenda })}
      />

      <View style={estilos.bloco}>
        {conferido && !certo ? (
          <MensagemErro>Tem campo para acertar logo acima.</MensagemErro>
        ) : null}
        {erro ? <MensagemErro>{erro}</MensagemErro> : null}
        <Botao ocupado={ocupado} onPress={salvar}>
          {ocupado ? "Salvando" : item ? "Salvar item" : "Criar item"}
        </Botao>
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  bloco: { padding: ESPACO.p20, gap: ESPACO.p20 },
  semTopo: { paddingTop: ESPACO.p8 },
  grupo: { gap: ESPACO.p8 },
  simulacao: { marginBottom: ESPACO.p20 },
});
