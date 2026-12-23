import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Share, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import type { AppUser, RankingGroup } from "../types";
import {
  createGroup,
  deleteGroup,
  getGroupMembers,
  getUserGroups,
  joinGroup,
  leaveGroup,
  normalizeGroupName,
  removeGroupMember,
  updateGroup,
} from "../services/groupService";
import { fetchAppSettings } from "../services/authService";
import { useRecado } from "../hooks/useRecado";
import { useTheme } from "../hooks/useTheme";
import { ESPACO } from "../theme";
import { nomeDe, ordenar, type ModoRanking } from "../utils/placar";
import {
  CodigoLiga,
  FormularioEntrar,
  FormularioLiga,
  ListaLigas,
  TopoLiga,
} from "../components/ligas";
import { Classificacao, TopoRanking, resumoDaTurma } from "../components/ranking";
import TransferPoopcoinsModal from "../components/TransferPoopcoinsModal";
import UserProfileModal from "../components/UserProfileModal";
import { Aviso, Botao, Folheto, Linha, MensagemErro, Texto, Vazio } from "../components/ui";

interface GroupsScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
}

/** Um folheto só, que troca de conteúdo: modal sobre modal trava no iOS. */
type Painel =
  | { tipo: "criar" }
  | { tipo: "entrar" }
  | { tipo: "convidar"; recemCriada?: boolean }
  | { tipo: "administrar" }
  | { tipo: "remover"; pessoa: AppUser }
  | { tipo: "excluir" }
  | { tipo: "sair" };

/** Os serviços lançam mensagens prontas em português; as do Firebase têm `code`. */
function mensagemDe(err: any, reserva: string): string {
  return err?.message && !err.code ? err.message : reserva;
}

export default function GroupsScreen({ user, onRefreshUser }: GroupsScreenProps) {
  const { colors } = useTheme();
  const [ligas, setLigas] = useState<RankingGroup[]>([]);
  const [integrantes, setIntegrantes] = useState<Record<string, AppUser[]>>({});
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [modo, setModo] = useState<ModoRanking>("weekly");
  const [pontosPorRegistro, setPontosPorRegistro] = useState(2000);

  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [falhou, setFalhou] = useState(false);

  const [painel, setPainel] = useState<Painel | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [recado, avisar] = useRecado();

  const [perfilId, setPerfilId] = useState<string | null>(null);
  const [gorjetaPara, setGorjetaPara] = useState<AppUser | null>(null);

  const aberta = ligas.find((liga) => liga.id === abertaId) ?? null;
  const souDono = aberta?.ownerId === user.uid;
  const administro = souDono || user.role === "admin";
  const pessoas = aberta ? integrantes[aberta.id] : undefined;

  const ultimoPedido = useRef(0);

  const carregar = useCallback(async () => {
    const pedido = ++ultimoPedido.current;
    let deuCerto = true;
    try {
      const minhas = await getUserGroups(user.uid);
      if (pedido !== ultimoPedido.current) return;
      setLigas(minhas);
      setCarregando(false);

      // Uma liga que falha não esconde as outras
      const listas = await Promise.allSettled(
        minhas.map((liga) => getGroupMembers(liga.memberIds))
      );
      if (pedido !== ultimoPedido.current) return;
      setIntegrantes((antes) => {
        const depois: Record<string, AppUser[]> = {};
        minhas.forEach((liga, i) => {
          const lista = listas[i];
          if (lista.status === "fulfilled") depois[liga.id] = lista.value;
          else if (antes[liga.id]) depois[liga.id] = antes[liga.id];
        });
        return depois;
      });
      deuCerto = listas.every((lista) => lista.status === "fulfilled");
    } catch (err) {
      console.error("Erro ao carregar ligas:", err);
      if (pedido !== ultimoPedido.current) return;
      deuCerto = false;
    }
    setFalhou(!deuCerto);
    setCarregando(false);
    setAtualizando(false);
  }, [user.uid]);

  useEffect(() => {
    carregar();
    fetchAppSettings()
      .then((settings) => setPontosPorRegistro(settings.pointsPerLog ?? 2000))
      .catch(console.warn);
  }, [carregar]);

  // Dentro de uma liga, o voltar do Android leva à lista
  useEffect(() => {
    if (!abertaId) return;
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      setAbertaId(null);
      return true;
    });
    return () => inscricao.remove();
  }, [abertaId]);

  const atualizar = () => {
    setAtualizando(true);
    carregar();
    onRefreshUser();
  };

  const abrirPainel = (proximo: Painel | null) => {
    setErro(null);
    setCopiado(false);
    setPainel(proximo);
  };

  const fecharPainel = () => {
    if (!ocupado) abrirPainel(null);
  };

  const executar = async (acao: () => Promise<void>, reserva: string) => {
    setErro(null);
    setOcupado(true);
    try {
      await acao();
    } catch (err) {
      setErro(mensagemDe(err, reserva));
    } finally {
      setOcupado(false);
    }
  };

  const criar = (nome: string, descricao: string) =>
    executar(async () => {
      const id = await createGroup(user, normalizeGroupName(nome), descricao);
      onRefreshUser();
      await carregar();
      setAbertaId(id);
      abrirPainel({ tipo: "convidar", recemCriada: true });
    }, "A liga não foi criada. Confira a conexão e tente de novo.");

  const entrar = (codigo: string) =>
    executar(async () => {
      const id = await joinGroup(user, codigo);
      onRefreshUser();
      await carregar();
      setAbertaId(id);
      abrirPainel(null);
      avisar("Você entrou na liga.");
    }, "Não foi possível entrar. Confira a conexão e tente de novo.");

  const salvar = (nome: string, descricao: string) =>
    executar(async () => {
      if (!aberta) return;
      await updateGroup(user, aberta, { name: normalizeGroupName(nome), description: descricao });
      await carregar();
      abrirPainel(null);
      avisar("Liga salva.");
    }, "A liga não foi salva. Confira a conexão e tente de novo.");

  const remover = (pessoa: AppUser) =>
    executar(async () => {
      if (!aberta) return;
      await removeGroupMember(user, aberta, pessoa.uid);
      await carregar();
      abrirPainel(null);
      avisar(`${nomeDe(pessoa)} saiu da liga.`);
    }, "Ninguém foi removido. Confira a conexão e tente de novo.");

  const excluir = () =>
    executar(async () => {
      if (!aberta) return;
      const { name } = aberta;
      await deleteGroup(user, aberta);
      onRefreshUser();
      setAbertaId(null);
      await carregar();
      abrirPainel(null);
      avisar(`Liga “${name}” excluída.`);
    }, "A liga não foi excluída. Confira a conexão e tente de novo.");

  const sair = () =>
    executar(async () => {
      if (!aberta) return;
      const { name } = aberta;
      await leaveGroup(user, aberta);
      onRefreshUser();
      setAbertaId(null);
      await carregar();
      abrirPainel(null);
      avisar(`Você saiu da liga “${name}”.`);
    }, "Você continua na liga. Confira a conexão e tente de novo.");

  const copiarCodigo = async (liga: RankingGroup) => {
    try {
      await Clipboard.setStringAsync(liga.id);
      setCopiado(true);
    } catch {
      setErro("Não foi possível copiar. O código acima pode ser selecionado.");
    }
  };

  const compartilharCodigo = async (liga: RankingGroup) => {
    try {
      await Share.share({
        message: `🏆 Junte-se à minha liga "${liga.name}" no PrivadIn!\nCódigo de acesso: ${liga.id}\nBaixe o app e venha disputar a liderança da cagada remunerada!`,
      });
    } catch (err: any) {
      console.error("Erro ao compartilhar código:", err.message);
    }
  };

  const mensagem = erro ? <MensagemErro>{erro}</MensagemErro> : null;

  const conteudoDoPainel = (): { titulo: string; corpo: React.ReactNode } | null => {
    if (!painel) return null;
    if (painel.tipo === "criar") {
      return {
        titulo: "Criar liga",
        corpo: (
          <>
            <Texto>Você administra a liga e convida quem quiser. Cada pessoa pode criar uma.</Texto>
            <FormularioLiga
              ocupado={ocupado}
              erro={erro}
              textoEnviar="Criar liga"
              textoEnviando="Criando"
              onEnviar={criar}
            />
          </>
        ),
      };
    }
    if (painel.tipo === "entrar") {
      return {
        titulo: "Entrar com código",
        corpo: <FormularioEntrar ocupado={ocupado} erro={erro} onEnviar={entrar} />,
      };
    }
    if (!aberta) return null;

    switch (painel.tipo) {
      case "convidar":
        return {
          titulo: painel.recemCriada ? "Liga criada" : "Convidar",
          corpo: (
            <>
              <CodigoLiga
                liga={aberta}
                copiado={copiado}
                onCopiar={() => copiarCodigo(aberta)}
                onCompartilhar={() => compartilharCodigo(aberta)}
              />
              {mensagem}
            </>
          ),
        };
      case "administrar":
        return {
          titulo: "Administrar liga",
          corpo: (
            <>
              <FormularioLiga
                nomeInicial={aberta.name}
                descricaoInicial={aberta.description}
                ocupado={ocupado}
                erro={erro}
                textoEnviar="Salvar"
                textoEnviando="Salvando"
                onEnviar={salvar}
              />
              <Texto estilo="secao" accessibilityRole="header" style={estilos.secao}>
                Pessoas
              </Texto>
              <View style={estilos.sangria}>
                {ordenar(pessoas ?? [], "weekly").map((pessoa) => {
                  const dono = pessoa.uid === aberta.ownerId;
                  return (
                    <Linha
                      key={pessoa.uid}
                      titulo={nomeDe(pessoa)}
                      apoio={dono ? "Criou a liga" : undefined}
                      fim={
                        dono ? null : (
                          <Botao
                            tipo="texto"
                            rotulo={`Remover ${nomeDe(pessoa)}`}
                            desabilitado={ocupado}
                            onPress={() => abrirPainel({ tipo: "remover", pessoa })}
                          >
                            Remover
                          </Botao>
                        )
                      }
                    />
                  );
                })}
              </View>
              <Botao
                tipo="perigo"
                desabilitado={ocupado}
                onPress={() => abrirPainel({ tipo: "excluir" })}
                style={estilos.secao}
              >
                Excluir liga
              </Botao>
            </>
          ),
        };
      case "remover":
        return {
          titulo: `Remover ${nomeDe(painel.pessoa)}?`,
          corpo: (
            <>
              <Texto>
                A pessoa sai da liga “{aberta.name}” e pode voltar com o código. Os pontos dela não
                mudam.
              </Texto>
              {mensagem}
              <Botao tipo="perigo" ocupado={ocupado} onPress={() => remover(painel.pessoa)}>
                {ocupado ? "Removendo" : `Remover ${nomeDe(painel.pessoa)}`}
              </Botao>
              <Botao
                tipo="contorno"
                desabilitado={ocupado}
                onPress={() => abrirPainel({ tipo: "administrar" })}
              >
                Cancelar
              </Botao>
            </>
          ),
        };
      case "excluir":
        return {
          titulo: `Excluir “${aberta.name}”?`,
          corpo: (
            <>
              <Texto>
                A liga some para todo mundo que está nela e não dá para recuperar. Os pontos de cada
                pessoa não mudam.
              </Texto>
              {mensagem}
              <Botao tipo="perigo" ocupado={ocupado} onPress={excluir}>
                {ocupado ? "Excluindo" : `Excluir “${aberta.name}”`}
              </Botao>
              <Botao
                tipo="contorno"
                desabilitado={ocupado}
                onPress={() => abrirPainel({ tipo: "administrar" })}
              >
                Cancelar
              </Botao>
            </>
          ),
        };
      case "sair":
        return {
          titulo: `Sair de “${aberta.name}”?`,
          corpo: (
            <>
              <Texto>Para voltar, você vai precisar do código. Seus pontos não mudam.</Texto>
              {mensagem}
              <Botao tipo="perigo" ocupado={ocupado} onPress={sair}>
                {ocupado ? "Saindo" : `Sair de “${aberta.name}”`}
              </Botao>
              <Botao tipo="contorno" desabilitado={ocupado} onPress={fecharPainel}>
                Cancelar
              </Botao>
            </>
          ),
        };
    }
  };

  const folheto = conteudoDoPainel();

  return (
    <View style={[estilos.tela, { backgroundColor: colors.louca }]}>
      <TopoRanking
        atual="groups"
        aviso={
          <>
            {recado ? <Aviso tipo="feito">{recado}</Aviso> : null}
            {falhou && ligas.length > 0 && (!aberta || pessoas) ? (
              <Aviso onAcao={carregar}>Não foi possível atualizar as ligas.</Aviso>
            ) : null}
          </>
        }
      />

      {aberta ? (
        <Classificacao
          pessoas={ordenar(pessoas ?? [], modo)}
          modo={modo}
          uidAtual={user.uid}
          pontosPorRegistro={pontosPorRegistro}
          carregando={!pessoas && !falhou}
          atualizando={atualizando}
          onAtualizar={atualizar}
          onAbrir={(pessoa) => setPerfilId(pessoa.uid)}
          marcaDe={(pessoa) => (pessoa.uid === aberta.ownerId ? "criou a liga" : undefined)}
          topo={
            <TopoLiga
              liga={aberta}
              modo={modo}
              onTrocarModo={setModo}
              onVoltar={() => setAbertaId(null)}
              onConvidar={() => abrirPainel({ tipo: "convidar" })}
            />
          }
          vazio={
            <Vazio titulo="O ranking da liga não carregou" texto="Confira a conexão e tente de novo.">
              <Botao onPress={carregar}>Tentar de novo</Botao>
            </Vazio>
          }
          rodape={
            <View style={estilos.rodape}>
              {pessoas?.length === 1 ? (
                <>
                  <Texto>Só tem você aqui. Mande o código para a equipe.</Texto>
                  <Botao onPress={() => abrirPainel({ tipo: "convidar" })}>Convidar</Botao>
                </>
              ) : pessoas && pessoas.length > 1 ? (
                <Texto cor={colors.tinta2}>{resumoDaTurma(pessoas)}</Texto>
              ) : null}
              {administro ? (
                <Botao tipo="contorno" onPress={() => abrirPainel({ tipo: "administrar" })}>
                  Administrar liga
                </Botao>
              ) : null}
              {souDono ? null : (
                <Botao tipo="perigo" onPress={() => abrirPainel({ tipo: "sair" })}>
                  Sair da liga
                </Botao>
              )}
            </View>
          }
        />
      ) : (
        <ListaLigas
          ligas={ligas}
          integrantes={integrantes}
          uidAtual={user.uid}
          carregando={carregando}
          falhou={falhou}
          atualizando={atualizando}
          onAtualizar={atualizar}
          onAbrir={(liga) => {
            setModo("weekly");
            setAbertaId(liga.id);
          }}
          onCriar={() => abrirPainel({ tipo: "criar" })}
          onEntrar={() => abrirPainel({ tipo: "entrar" })}
        />
      )}

      <Folheto aberto={folheto !== null} titulo={folheto?.titulo ?? ""} onFechar={fecharPainel}>
        {folheto?.corpo}
      </Folheto>

      <UserProfileModal
        visible={perfilId !== null}
        userId={perfilId}
        currentUserId={user.uid}
        onClose={() => setPerfilId(null)}
        onOpenTransfer={setGorjetaPara}
      />

      <TransferPoopcoinsModal
        visible={gorjetaPara !== null}
        currentUser={user}
        initialRecipientUser={gorjetaPara}
        onClose={() => setGorjetaPara(null)}
        onSuccess={() => {
          onRefreshUser();
          carregar();
        }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
  rodape: { padding: ESPACO.p20, gap: ESPACO.p12 },
  secao: { marginTop: ESPACO.p16 },
  // As linhas trazem a própria margem lateral
  sangria: { marginHorizontal: -ESPACO.p20 },
});
