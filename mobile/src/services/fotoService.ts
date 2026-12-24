import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

/**
 * Foto do perfil guardada no próprio Firestore, em texto, porque o Cloud Storage
 * só funciona no plano pago do Firebase.
 *
 * - user_photos/{uid}: `foto` (JPEG pequeno em base64) e `versao`.
 * - users/{uid}.avatar: só uma referência. A foto dentro do perfil seria baixada de
 *   novo em toda lista de pessoas e não caberia no registro das edições.
 *
 * A referência começa com "data:" para as versões antigas do app tentarem abrir como
 * imagem, falharem e mostrarem a inicial, em vez de escrever o endereço na tela.
 */
const PREFIXO = "data:,foto/";
const CABECALHO = "data:image/jpeg;base64,";
/** O mesmo limite está nas regras do Firestore */
const TAMANHO_MAXIMO = 100_000;
const chaveDe = (uid: string) => `@privadin:foto:${uid}`;

interface Foto {
  versao: number;
  /** Nula quando a pessoa não tem mais foto */
  foto: string | null;
}

const naMemoria = new Map<string, Foto>();
const aCaminho = new Map<string, Promise<string | null>>();

function lerReferencia(avatar?: string | null): { uid: string; versao: number } | null {
  if (!avatar?.startsWith(PREFIXO)) return null;
  const [uid, versao] = avatar.slice(PREFIXO.length).split("/");
  return uid ? { uid, versao: Number(versao) || 0 } : null;
}

export function ehReferenciaDeFoto(avatar?: string | null): boolean {
  return lerReferencia(avatar) !== null;
}

/** Foto enviada quando o projeto tinha Cloud Storage. O arquivo não abre mais. */
export function ehFotoPerdida(avatar?: string | null): boolean {
  return /^https:\/\/firebasestorage\./.test(avatar?.trim() ?? "");
}

/** O que já foi carregado nesta sessão, para a foto não piscar ao trocar de tela. */
export function fotoNaMemoria(avatar?: string | null): string | null {
  const referencia = lerReferencia(avatar);
  const guardada = referencia && naMemoria.get(referencia.uid);
  return guardada && guardada.versao >= referencia.versao ? guardada.foto : null;
}

/** Procura na memória, no aparelho e só então no banco. Nunca falha: sem foto, devolve nulo. */
export function carregarFoto(avatar?: string | null): Promise<string | null> {
  const referencia = lerReferencia(avatar);
  if (!avatar || !referencia) return Promise.resolve(null);
  const guardada = naMemoria.get(referencia.uid);
  if (guardada && guardada.versao >= referencia.versao) return Promise.resolve(guardada.foto);

  let busca = aCaminho.get(avatar);
  if (!busca) {
    busca = buscar(referencia.uid, referencia.versao)
      .catch((error) => {
        console.warn("Foto do perfil:", error);
        return null;
      })
      .finally(() => aCaminho.delete(avatar));
    aCaminho.set(avatar, busca);
  }
  return busca;
}

async function buscar(uid: string, versao: number): Promise<string | null> {
  const noAparelho: Foto | null = await AsyncStorage.getItem(chaveDe(uid))
    .then((texto) => (texto ? JSON.parse(texto) : null))
    .catch(() => null);
  if (noAparelho?.foto && noAparelho.versao >= versao) {
    naMemoria.set(uid, noAparelho);
    return noAparelho.foto;
  }
  const dados = (await getDoc(doc(db, "user_photos", uid))).data();
  const foto = typeof dados?.foto === "string" ? dados.foto : null;
  guardar(uid, { foto, versao: Math.max(versao, Number(dados?.versao) || 0) });
  return foto;
}

function guardar(uid: string, foto: Foto) {
  naMemoria.set(uid, foto);
  const gravacao = foto.foto
    ? AsyncStorage.setItem(chaveDe(uid), JSON.stringify(foto))
    : AsyncStorage.removeItem(chaveDe(uid));
  // Sem espaço no aparelho, a foto só é baixada de novo na próxima vez
  gravacao.catch((error) => console.warn("Foto no aparelho:", error));
}

/** Salva a foto e aponta o perfil para ela. Devolve o novo `avatar`. */
export async function salvarFoto(uid: string, base64: string): Promise<string> {
  const foto = CABECALHO + base64.replace(/\s/g, "");
  if (foto.length > TAMANHO_MAXIMO) {
    throw new Error("A foto ficou grande demais. Escolha outra.");
  }
  const versao = Date.now();
  const avatar = `${PREFIXO}${uid}/${versao}`;
  const lote = writeBatch(db);
  lote.set(doc(db, "user_photos", uid), { foto, versao });
  lote.update(doc(db, "users", uid), { avatar });
  await lote.commit();
  guardar(uid, { foto, versao });
  return avatar;
}

/** Apaga a foto e põe o emoji no lugar dela. */
export async function removerFoto(uid: string, emoji: string): Promise<void> {
  const lote = writeBatch(db);
  lote.delete(doc(db, "user_photos", uid));
  lote.update(doc(db, "users", uid), { avatar: emoji });
  await lote.commit();
  guardar(uid, { foto: null, versao: Date.now() });
}
