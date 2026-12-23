import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useAdministracao } from "../hooks/useAdministracao";
import { useRecado } from "../hooks/useRecado";
import type { AppUser, ShopItem } from "../types";
import { foraDoLeitor } from "../utils/leitor";
import { nomeDe } from "../utils/placar";
import {
  AREAS,
  Auditoria,
  Cadastros,
  Competicao,
  FecharEdicao,
  FormularioItem,
  Indice,
  Ligas,
  Poopcoins,
  Prateleira,
  Registros,
  Usuarios,
  type Area,
} from "../components/admin";
import UserProfileModal from "../components/UserProfileModal";
import { Aviso, Botao, Folheto, Pagina, Texto, Vazio } from "../components/ui";

interface AdminScreenProps {
  user: AppUser;
  onBack: () => void;
  onRefreshUser?: () => void;
}

export default function AdminScreen({ user, onBack, onRefreshUser }: AdminScreenProps) {
  const souAdmin = user.role === "admin";
  const [carga, tentar] = useAdministracao(souAdmin);

  const [area, setArea] = useState<Area | null>(null);
  const [item, setItem] = useState<ShopItem | "novo" | null>(null);
  const [descartando, setDescartando] = useState(false);
  const [perfil, setPerfil] = useState<string | null>(null);
  const [recado, avisar] = useRecado();
  const semSalvar = useRef(false);

  const { pessoas } = carga;
  const nome = useMemo(() => {
    const nomes = new Map((pessoas ?? []).map((pessoa) => [pessoa.uid, nomeDe(pessoa)]));
    return (uid?: string | null, gravado?: string | null) =>
      (uid && nomes.get(uid)) || gravado?.trim() || "alguém que saiu";
  }, [pessoas]);

  const abrir = (qual: Area) => {
    semSalvar.current = false;
    avisar("");
    setArea(qual);
  };

  /** Do formulário do item para a Loja, e de qualquer área para o índice. */
  const subir = useCallback(() => {
    semSalvar.current = false;
    setDescartando(false);
    if (item) {
      setItem(null);
      return;
    }
    avisar("");
    setArea(null);
  }, [avisar, item]);

  const voltar = useCallback(() => {
    if (semSalvar.current) setDescartando(true);
    else subir();
  }, [subir]);

  // No índice, o voltar do Android fica com o Shell, que leva ao Perfil
  useEffect(() => {
    if (!area) return;
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      voltar();
      return true;
    });
    return () => inscricao.remove();
  }, [area, voltar]);

  const marcarMudanca = useCallback((mudou: boolean) => {
    semSalvar.current = mudou;
  }, []);

  if (!souAdmin) {
    return (
      <Pagina titulo="Administração" onVoltar={onBack} rotuloVoltar="Voltar para o Perfil">
        <Vazio titulo="Só para admins" texto="Sua conta não tem acesso a esta área.">
          <Botao onPress={onBack}>Voltar para o Perfil</Botao>
        </Vazio>
      </Pagina>
    );
  }

  const comum = { admin: user, carga, onTentar: tentar, avisar, nome };

  const conteudo = () => {
    switch (area) {
      case "usuarios":
        return <Usuarios {...comum} onVerPerfil={setPerfil} />;
      case "cadastros":
        return <Cadastros {...comum} />;
      case "ligas":
        return <Ligas {...comum} />;
      case "registros":
        return <Registros {...comum} />;
      case "competicao":
        return <Competicao {...comum} onMudou={marcarMudanca} />;
      case "fechar":
        return (
          <FecharEdicao
            admin={user}
            carga={carga}
            onTentar={tentar}
            onFechou={() => onRefreshUser?.()}
            onVoltar={subir}
          />
        );
      case "poopcoins":
        return <Poopcoins {...comum} />;
      case "loja":
        return <Prateleira {...comum} onEditar={setItem} />;
      case "auditoria":
        return <Auditoria {...comum} />;
      default:
        return null;
    }
  };

  return (
    <View style={estilos.tela}>
      {/* O cabeçalho é escuro nos dois temas; o perfil de colega, não */}
      {perfil ? null : <StatusBar style="light" />}

      <View style={StyleSheet.absoluteFill} {...foraDoLeitor(area !== null)}>
        <Pagina titulo="Administração" onVoltar={onBack} rotuloVoltar="Voltar para o Perfil">
          <Indice carga={carga} onAbrir={abrir} />
        </Pagina>
      </View>

      {area ? (
        <View style={StyleSheet.absoluteFill} {...foraDoLeitor(item !== null)}>
          <Pagina
            key={area}
            titulo={AREAS[area]}
            onVoltar={voltar}
            rotuloVoltar="Voltar para a Administração"
            faixa={recado ? <Aviso tipo="feito">{recado}</Aviso> : null}
          >
            {conteudo()}
          </Pagina>
        </View>
      ) : null}

      {item ? (
        <Pagina
          titulo={item === "novo" ? "Novo item" : "Editar item"}
          onVoltar={voltar}
          rotuloVoltar="Voltar para a Loja"
        >
          <FormularioItem
            admin={user}
            item={item === "novo" ? null : item}
            onMudou={marcarMudanca}
            onSalvo={(texto) => {
              subir();
              avisar(texto);
            }}
          />
        </Pagina>
      ) : null}

      <Folheto
        aberto={descartando}
        titulo="Voltar sem salvar?"
        onFechar={() => setDescartando(false)}
      >
        <Texto>O que você mudou nesta página ainda não foi salvo.</Texto>
        <Botao onPress={() => setDescartando(false)}>Continuar editando</Botao>
        <Botao tipo="perigo" onPress={subir}>
          Descartar mudanças
        </Botao>
      </Folheto>

      <UserProfileModal
        visible={perfil !== null}
        userId={perfil}
        currentUserId={user.uid}
        onClose={() => setPerfil(null)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, overflow: "hidden" },
});
