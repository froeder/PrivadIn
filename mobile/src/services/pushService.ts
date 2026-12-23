import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  arrayRemove,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import type { AppUser, EditionRecord } from "../types";
import { nomeDe } from "../utils/placar";

/**
 * Avisos com o app fechado, sem servidor: o aparelho de quem pontua (ou do admin
 * que fecha a edição) lê os endereços dos colegas e envia pelo serviço do Expo.
 *
 * - push_tokens/{uid}: `tokens` dos aparelhos e `pontos`, se quer avisos de pontos.
 *   As contas ativas leem; só a própria pessoa escreve.
 * - user_private/{uid}.scoreNotificationsEnabled: a preferência, como sempre foi.
 */
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
/** O Expo aceita até 100 mensagens por pedido */
const MENSAGENS_POR_PEDIDO = 100;
const MAX_APARELHOS = 5;
const TOKEN_STORAGE_KEY = "@privadin:push_token";

const pushTokensRef = collection(db, "push_tokens");

/**
 * Registra o aparelho para receber avisos. Usa require tardio para não quebrar
 * builds antigos que ainda não incluem os módulos nativos.
 */
export async function registerForPushNotifications(uid: string): Promise<string | null> {
  if (Platform.OS === "web") return null;

  try {
    const Notifications = require("expo-notifications");
    const Device = require("expo-device");
    const Constants = require("expo-constants").default;

    if (!Device.isDevice) return null; // push não funciona em emulador

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("scores", {
        name: "Pontuações",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#eab308",
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== "granted") {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== "granted") return null;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    if (!token) return null;

    await salvarToken(uid, token);
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
    return token;
  } catch (error) {
    console.warn("[Push] Não foi possível registrar notificações:", error);
    return null;
  }
}

async function salvarToken(uid: string, token: string): Promise<void> {
  const privadoRef = doc(db, "user_private", uid);
  const [atual, privado] = await Promise.all([getDoc(doc(pushTokensRef, uid)), getDoc(privadoRef)]);
  const outros = tokensDe(atual.data()).filter((outro) => outro !== token);

  const lote = writeBatch(db);
  lote.set(doc(pushTokensRef, uid), {
    // Os mais antigos saem: reinstalar o app gera um endereço novo e o velho morre
    tokens: [...outros, token].slice(-MAX_APARELHOS),
    pontos: privado.data()?.scoreNotificationsEnabled !== false,
    updatedAt: serverTimestamp(),
  });
  if (privado.data()?.expoPushTokens) {
    // Lugar antigo, que só a Cloud Function lia
    lote.update(privadoRef, { expoPushTokens: deleteField() });
  }
  await lote.commit();
}

/**
 * Tira este aparelho dos avisos da conta que está saindo. Precisa rodar antes do
 * logout e não o segura: sem conexão, a gravação do Firestore nunca termina.
 */
export async function desligarPush(uid: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return;
    const gravacao = updateDoc(doc(pushTokensRef, uid), {
      tokens: arrayRemove(token),
      updatedAt: serverTimestamp(),
    }).catch((error) => console.warn("[Push] O aparelho continuou na conta:", error));
    await Promise.race([gravacao, new Promise((resolve) => setTimeout(resolve, 3000))]);
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (error) {
    console.warn("[Push] Não foi possível desligar os avisos:", error);
  }
}

/**
 * Preferência de notificações de pontuação (user_private/{uid}.scoreNotificationsEnabled).
 * Quando desativada, o usuário não notifica os outros ao pontuar e também não
 * recebe notificações quando os outros pontuam. Ausente = ativada.
 */
export async function getScoreNotificationsEnabled(uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db, "user_private", uid));
  return snap.exists() ? snap.data()?.scoreNotificationsEnabled !== false : true;
}

export async function setScoreNotificationsEnabled(uid: string, enabled: boolean): Promise<void> {
  const lote = writeBatch(db);
  lote.set(doc(db, "user_private", uid), { scoreNotificationsEnabled: enabled }, { merge: true });
  // Cópia que os colegas leem na hora de enviar
  lote.set(
    doc(pushTokensRef, uid),
    { pontos: enabled, updatedAt: serverTimestamp() },
    { merge: true }
  );
  await lote.commit();
}

/** Avisa os colegas que `autor` pontuou. Nunca falha: o registro já está gravado. */
export async function avisarPontos(autor: AppUser, pontos: number): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    if (!(await getScoreNotificationsEnabled(autor.uid))) return;
    await enviar(await destinatarios(autor.uid), {
      title: `${nomeCurto(nomeDe(autor))} pontuou`,
      body: `+${pontos.toLocaleString("pt-BR")} pts na rodada.`,
      data: { type: "poop_scored", userId: autor.uid },
    });
  } catch (error) {
    console.warn("[Push] Os colegas não foram avisados dos pontos:", error);
  }
}

/** Avisa todo mundo, inclusive quem desligou os avisos de pontos, que a edição fechou. */
export async function avisarEdicao(edicao: EditionRecord): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await enviar(await destinatarios(), {
      title: `Edição ${edicao.romanEdition} fechada`,
      body: `${resultadoDe(edicao.winnerNames ?? [])} A nova rodada já começou.`,
      data: { type: "weekly_reset", edition: edicao.edition },
    });
  } catch (error) {
    console.warn("[Push] Os colegas não foram avisados do fechamento:", error);
  }
}

function resultadoDe(vencedores: string[]): string {
  const nomes = vencedores.filter(Boolean).map(nomeCurto);
  if (nomes.length === 0) return "Ninguém pontuou.";
  if (nomes.length === 1) return `Venceu ${nomes[0]}.`;
  if (nomes.length > 3) return `${nomes.length} pessoas empataram em 1º.`;
  return `Venceram ${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}.`;
}

const nomeCurto = (nome: string) => nome.slice(0, 60);

function tokensDe(dados: Record<string, unknown> | undefined): string[] {
  return Array.isArray(dados?.tokens)
    ? dados.tokens.filter(
        (token): token is string =>
          typeof token === "string" && /^(Exponent|Expo)PushToken\[.+\]$/.test(token)
      )
    : [];
}

/**
 * Aparelhos das contas ativas. Com `autor`, é aviso de pontos: ficam de fora quem
 * desligou esse aviso e os aparelhos do próprio autor, mesmo que outra conta que
 * passou por eles ainda os tenha.
 */
async function destinatarios(autor?: string): Promise<string[]> {
  const [contas, desativadas] = await Promise.all([
    getDocs(pushTokensRef),
    getDocs(query(collection(db, "users"), where("isActive", "==", false))),
  ]);
  const fora = new Set(desativadas.docs.map(({ id }) => id));
  const tokens = new Set<string>();
  contas.forEach((conta) => {
    if (fora.has(conta.id) || (autor && conta.data().pontos === false)) return;
    tokensDe(conta.data()).forEach((token) => tokens.add(token));
  });
  contas.forEach((conta) => {
    if (conta.id === autor) tokensDe(conta.data()).forEach((token) => tokens.delete(token));
  });
  return [...tokens];
}

async function enviar(
  tokens: string[],
  aviso: { title: string; body: string; data: Record<string, unknown> }
): Promise<void> {
  const pedidos: Promise<void>[] = [];
  for (let i = 0; i < tokens.length; i += MENSAGENS_POR_PEDIDO) {
    const mensagens = tokens
      .slice(i, i + MENSAGENS_POR_PEDIDO)
      .map((to) => ({ to, ...aviso, sound: "default", channelId: "scores" }));
    pedidos.push(pedir(mensagens));
  }
  await Promise.all(pedidos);
}

/** Um pedido que falha não impede os outros. */
async function pedir(mensagens: object[]): Promise<void> {
  try {
    const resposta = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(mensagens),
    });
    if (!resposta.ok) console.warn("[Push] O Expo recusou o envio:", resposta.status);
  } catch (error) {
    console.warn("[Push] Falha ao enviar os avisos:", error);
  }
}

/** Exibe notificações também com o app aberto. */
export function configureForegroundNotifications(): void {
  if (Platform.OS === "web") return;
  try {
    const Notifications = require("expo-notifications");
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (error) {
    console.warn("[Push] expo-notifications indisponível neste build:", error);
  }
}
