import { getFunctions, httpsCallable } from "firebase/functions";
import { sendEmailVerification } from "firebase/auth";
import { app, auth, FIRESTORE_DATABASE_ID } from "./firebase";

export interface ReferralStatus {
  code: string;
  invitedCount: number;
  maxInvites: number;
  bonus: number;
  invitedStatus: "pending" | "completed" | null;
  emailVerified: boolean;
  canRedeem: boolean;
}

const callReferral = httpsCallable<{ database: string; code?: string }, ReferralStatus>(
  getFunctions(app, "us-central1"),
  "referral"
);

/**
 * Consulta a situação dos convites. Com `code`, registra o convite recebido.
 * O servidor paga o bônus pendente assim que o e-mail estiver verificado.
 */
export async function syncReferral(code?: string): Promise<ReferralStatus> {
  const { data } = await callReferral({
    database: FIRESTORE_DATABASE_ID,
    ...(code ? { code: code.trim().toUpperCase() } : {}),
  });
  return data;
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
      return `Você ganhou ${status.bonus} PoopCoins de boas-vindas! 🎉`;
    }
    await sendInviteVerificationEmail();
    return `Enviamos um e-mail de confirmação. Confirme e abra o app de novo para ganhar ${status.bonus} PoopCoins.`;
  } catch (error: any) {
    return `Sua conta foi criada, mas houve um problema com o convite: ${error?.message || "tente novamente"}. Confira em Perfil > Convide amigos.`;
  }
}
