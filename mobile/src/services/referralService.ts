/**
 * Convites sem Cloud Function: o app grava tudo em uma única transação e as
 * regras do Firestore (firestore.rules, seção CONVITES) conferem cada condição.
 *
 * - referral_codes/{code}      -> { uid }
 * - referral_accounts/{uid}    -> { code, count, lastInvitee }
 * - referrals/{inviteeUid}     -> bônus pago (um por usuário)
 * - referral_emails/{emailKey} -> um bônus por caixa de entrada
 * - user_private/{uid}.pendingInviteCode -> aguardando confirmação do e-mail
 */
import { doc, getDoc, increment, runTransaction, serverTimestamp, setDoc, Timestamp } from "firebase/firestore";
import { sendEmailVerification } from "firebase/auth";
import { auth, db } from "./firebase";
import { mensagemDe } from "../utils/erros";
import { canonicalJson, randomNonce, sha256Hex } from "./cryptoUtils";
import { GENESIS_HASH, poopcoinChainHeadRef, POOPCOIN_TOTAL_SUPPLY } from "./poopcoinService";

export const BONUS = 100;
const MAX_INVITES = 10;
const CLAIM_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export interface ReferralStatus {
  code: string;
  invitedCount: number;
  maxInvites: number;
  bonus: number;
  invitedStatus: "pending" | "completed" | null;
  emailVerified: boolean;
  canRedeem: boolean;
}

/** Precisa dar o mesmo resultado que emailKey() das regras do Firestore. */
function emailKey(email: string): string {
  const [rawLocal, rawDomain = ""] = email.toLowerCase().split("@");
  const domain = rawDomain === "googlemail.com" ? "gmail.com" : rawDomain;
  const local = rawLocal.split("+")[0];
  return `${domain === "gmail.com" ? local.replace(/\./g, "") : local}@${domain}`;
}

async function ensureInviteCode(uid: string): Promise<{ code: string; count: number }> {
  const accountRef = doc(db, "referral_accounts", uid);
  const existing = await getDoc(accountRef);
  if (existing.exists()) {
    return { code: existing.data().code, count: Number(existing.data().count ?? 0) };
  }

  const code = Array.from(
    { length: 8 },
    () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  ).join("");
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(accountRef)).exists()) return;
    transaction.set(doc(db, "referral_codes", code), { uid });
    transaction.set(accountRef, { code, count: 0 });
  });
  const saved = await getDoc(accountRef);
  return { code: saved.data()?.code ?? code, count: Number(saved.data()?.count ?? 0) };
}

/** Devolve quem é o dono do código, ou explica por que ele não serve. */
async function findInviter(uid: string, code: string): Promise<string> {
  const codeSnap = await getDoc(doc(db, "referral_codes", code));
  if (!codeSnap.exists()) throw new Error("Código de convite não encontrado.");
  const inviterUid = codeSnap.data().uid as string;
  if (inviterUid === uid) throw new Error("Você não pode usar o seu próprio código.");
  const account = await getDoc(doc(db, "referral_accounts", inviterUid));
  if (Number(account.data()?.count ?? 0) >= MAX_INVITES) {
    throw new Error("Quem te convidou já atingiu o limite de convidados.");
  }
  return inviterUid;
}

function ledgerEntry(
  previousHash: string,
  sequence: number,
  createdAt: Timestamp,
  createdBy: string,
  userId: string,
  reason: string,
  lockedAmount: number
) {
  const payload = {
    previousHash,
    sequence,
    createdAt,
    type: "referral_bonus",
    entries: [{ userId, delta: BONUS }],
    affectedUserIds: [userId],
    fromUserId: null,
    toUserId: userId,
    amount: BONUS,
    createdBy,
    createdByRole: "player",
    status: "active",
    reversesTransactionHash: null,
    linkedLogId: null,
    linkedPostId: null,
    reason,
    nonce: randomNonce(),
  };
  const hash = sha256Hex(canonicalJson(payload));
  return { ...payload, hash, reversedByTransactionHash: null, lockedAmount };
}

/** Paga os dois bônus de uma vez. Qualquer condição violada cancela tudo. */
async function claimBonus(uid: string, email: string, code: string): Promise<void> {
  const inviterUid = await findInviter(uid, code);
  const key = emailKey(email);

  await runTransaction(db, async (transaction) => {
    const referralRef = doc(db, "referrals", uid);
    const accountRef = doc(db, "referral_accounts", inviterUid);
    const [referral, account, head] = await Promise.all([
      transaction.get(referralRef),
      transaction.get(accountRef),
      transaction.get(poopcoinChainHeadRef),
    ]);
    if (referral.exists()) return;

    const headData = head.data();
    const minted = Number(headData?.mintedSupply ?? 0);
    if (!headData?.supplyMigratedAt || POOPCOIN_TOTAL_SUPPLY - minted < BONUS * 2) {
      throw new Error("Não há PoopCoins disponíveis no suprimento agora.");
    }

    const createdAt = Timestamp.now();
    const sequence = Math.max(0, Math.trunc(Number(headData.lastSequence ?? 0))) + 1;
    const welcome = ledgerEntry(
      String(headData.lastHash ?? GENESIS_HASH), sequence, createdAt, uid, uid,
      "Bônus de boas-vindas por convite (não transferível)", BONUS
    );
    const reward = ledgerEntry(
      welcome.hash, sequence + 1, createdAt, uid, inviterUid,
      "Bônus por convidar um novo competidor", 0
    );

    // createdAt precisa ser a hora do servidor: as regras exigem
    transaction.set(referralRef, { inviterUid, code, emailKey: key, createdAt: serverTimestamp() });
    transaction.set(doc(db, "referral_emails", key), { uid });
    transaction.update(accountRef, {
      count: Number(account.data()?.count ?? 0) + 1,
      lastInvitee: uid,
    });
    transaction.set(doc(db, "poopcoin_transactions", welcome.hash), welcome);
    transaction.set(doc(db, "poopcoin_transactions", reward.hash), reward);
    transaction.set(
      poopcoinChainHeadRef,
      {
        lastHash: reward.hash,
        lastSequence: sequence + 1,
        updatedAt: createdAt,
        mintedSupply: minted + BONUS * 2,
        circulatingSupply: Number(headData.circulatingSupply ?? 0) + BONUS * 2,
      },
      { merge: true }
    );
    transaction.update(doc(db, "users", uid), {
      poopcoinBalance: increment(BONUS),
      poopcoinLockedBalance: increment(BONUS),
    });
    transaction.update(doc(db, "users", inviterUid), { poopcoinBalance: increment(BONUS) });
  });
}

/**
 * Consulta a situação dos convites. Com `code`, registra o convite recebido.
 * O bônus é pago assim que o e-mail estiver verificado.
 */
export async function syncReferral(inviteCode?: string): Promise<ReferralStatus> {
  const user = auth.currentUser;
  if (!user?.email) throw new Error("Usuário não autenticado.");
  const { uid, email } = user;

  const privateRef = doc(db, "user_private", uid);
  const createdAt = Date.parse(user.metadata.creationTime ?? "");
  const withinWindow = Date.now() - createdAt < CLAIM_WINDOW_MS;

  let [referralSnap, privateSnap] = await Promise.all([
    getDoc(doc(db, "referrals", uid)),
    getDoc(privateRef),
  ]);
  let pending: string | null = privateSnap.data()?.pendingInviteCode ?? null;

  if (inviteCode) {
    const code = inviteCode.trim().toUpperCase();
    if (referralSnap.exists()) throw new Error("Você já usou um código de convite.");
    if (!withinWindow) throw new Error("Códigos de convite só valem nos primeiros 7 dias da conta.");
    await findInviter(uid, code);
    await setDoc(privateRef, { pendingInviteCode: code }, { merge: true });
    pending = code;
  }

  if (!referralSnap.exists() && pending && withinWindow) {
    await user.reload();
    if (auth.currentUser?.emailVerified) {
      try {
        await user.getIdToken(true); // as regras leem email_verified do token
        await claimBonus(uid, email, pending);
        referralSnap = await getDoc(doc(db, "referrals", uid));
      } catch (error: any) {
        console.warn("Convite ainda não creditado:", error?.message);
      }
    }
  }

  const account = await ensureInviteCode(uid);

  return {
    code: account.code,
    invitedCount: account.count,
    maxInvites: MAX_INVITES,
    bonus: BONUS,
    invitedStatus: referralSnap.exists() ? "completed" : pending && withinWindow ? "pending" : null,
    emailVerified: Boolean(auth.currentUser?.emailVerified),
    canRedeem: !referralSnap.exists() && !pending && withinWindow,
  };
}

export async function sendInviteVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error("Usuário não autenticado.");
  await sendEmailVerification(auth.currentUser);
}

/** Usado logo após o cadastro com código. Nunca impede a criação da conta. */
export async function redeemInviteOnSignup(code: string): Promise<string> {
  try {
    const status = await syncReferral(code);
    if (status.invitedStatus === "completed") {
      return `Você ganhou ${status.bonus} poopcoins de boas-vindas.`;
    }
    await sendInviteVerificationEmail();
    return `Enviamos um e-mail de confirmação. Confirme e abra o app de novo para ganhar ${status.bonus} poopcoins.`;
  } catch (error: any) {
    return `Sua conta foi criada, mas o convite não valeu. ${mensagemDe(error, "Confira a conexão.")} Tente de novo em Perfil, Convidar colegas.`;
  }
}
