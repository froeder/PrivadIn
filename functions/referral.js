/**
 * Convite de usuários com bônus em PoopCoins.
 *
 * Tudo roda no servidor (Admin SDK): as coleções referral_* não têm regra no
 * Firestore, então nenhum cliente consegue lê-las ou escrevê-las.
 *
 * - referral_codes/{code}        -> { uid }
 * - referral_accounts/{uid}      -> { code, count }   (convites já pagos)
 * - referrals/{inviteeUid}       -> { inviterUid, status: "pending" | "completed" }
 * - referral_emails/{sha256}     -> { inviteeUid }    (um bônus por e-mail, para sempre)
 */
const crypto = require("crypto");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");

const BONUS = 100;
const MAX_INVITES = 10;
const CLAIM_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const TOTAL_SUPPLY = 1_000_000;
const GENESIS_HASH = "0".repeat(64);
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com",
  "10minutemail.com", "10minutemail.net", "temp-mail.org", "tempmail.com",
  "tempmail.net", "tempmailo.com", "yopmail.com", "throwawaymail.com",
  "trashmail.com", "getnada.com", "nada.email", "maildrop.cc", "dispostable.com",
  "fakeinbox.com", "mintemail.com", "mohmal.com", "emailondeck.com",
  "moakt.com", "tmpmail.org", "tmpmail.net", "1secmail.com", "mail.tm",
]);

class ReferralError extends Error {
  constructor(message) {
    super(message);
    this.name = "ReferralError";
  }
}

/** Ignora apelidos "+algo" e, no Gmail, os pontos: são a mesma caixa de entrada. */
function normalizeEmailKey(email) {
  const [rawLocal, rawDomain = ""] = String(email || "").trim().toLowerCase().split("@");
  let local = rawLocal.split("+")[0];
  let domain = rawDomain;
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

// Mesmo formato de hash do ledger gerado pelos apps (cryptoUtils.canonicalJson)
function canonicalize(value) {
  if (value === null || value === undefined) return value;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === "object") {
    return Object.keys(value).sort().reduce((acc, key) => {
      acc[key] = canonicalize(value[key]);
      return acc;
    }, {});
  }
  return value;
}

function randomCode() {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]
  ).join("");
}

function isActiveUser(snap) {
  return snap.exists && snap.data().isActive !== false;
}

async function ensureInviteCode(db, uid) {
  const accountRef = db.collection("referral_accounts").doc(uid);

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomCode();
    const codeRef = db.collection("referral_codes").doc(candidate);
    const code = await db.runTransaction(async (tx) => {
      const account = await tx.get(accountRef);
      if (account.exists && account.data().code) return account.data().code;
      if ((await tx.get(codeRef)).exists) return null;
      tx.set(codeRef, { uid, createdAt: Timestamp.now() });
      tx.set(accountRef, { code: candidate, count: 0 }, { merge: true });
      return candidate;
    });
    if (code) return code;
  }
  throw new ReferralError("Não foi possível gerar o seu código. Tente novamente.");
}

/** Registra o vínculo convidado -> padrinho. Ainda não credita nada. */
async function claimCode(db, authUser, rawCode, now) {
  const uid = authUser.uid;
  const code = String(rawCode || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(code)) {
    throw new ReferralError("Código de convite inválido.");
  }

  const createdAt = Date.parse(authUser.metadata.creationTime);
  if (!(now - createdAt <= CLAIM_WINDOW_MS)) {
    throw new ReferralError("Códigos de convite só valem para contas criadas há no máximo 7 dias.");
  }

  const emailKey = normalizeEmailKey(authUser.email);
  if (DISPOSABLE_DOMAINS.has(emailKey.split("@")[1])) {
    throw new ReferralError("E-mails temporários não participam do programa de convites.");
  }

  await db.runTransaction(async (tx) => {
    const referralRef = db.collection("referrals").doc(uid);
    const [referral, codeSnap, userSnap, emailSnap] = await Promise.all([
      tx.get(referralRef),
      tx.get(db.collection("referral_codes").doc(code)),
      tx.get(db.collection("users").doc(uid)),
      tx.get(db.collection("referral_emails").doc(sha256(emailKey))),
    ]);

    if (referral.exists) throw new ReferralError("Você já usou um código de convite.");
    if (emailSnap.exists) throw new ReferralError("Este e-mail já recebeu um bônus de convite.");
    if (!codeSnap.exists) throw new ReferralError("Código de convite não encontrado.");
    if (!isActiveUser(userSnap)) throw new ReferralError("Seu usuário não está ativo.");

    const inviterUid = codeSnap.data().uid;
    if (inviterUid === uid) throw new ReferralError("Você não pode usar o seu próprio código.");

    const [inviter, account] = await Promise.all([
      tx.get(db.collection("users").doc(inviterUid)),
      tx.get(db.collection("referral_accounts").doc(inviterUid)),
    ]);
    if (!isActiveUser(inviter)) throw new ReferralError("Quem te convidou não está mais ativo.");
    if (normalizeEmailKey(inviter.data().email) === emailKey) {
      throw new ReferralError("Você não pode convidar a si mesmo.");
    }
    if (Number(account.data()?.count ?? 0) >= MAX_INVITES) {
      throw new ReferralError("Quem te convidou já atingiu o limite de convidados.");
    }

    tx.set(referralRef, { inviterUid, code, status: "pending", createdAt: Timestamp.now() });
  });
}

function ledgerEntry({ previousHash, sequence, createdAt, userId, userIdForAudit, reason, lockedAmount }) {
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
    createdBy: userIdForAudit,
    createdByRole: "player",
    status: "active",
    reversesTransactionHash: null,
    linkedLogId: null,
    linkedPostId: null,
    reason,
    nonce: crypto.randomBytes(16).toString("hex"),
  };
  const hash = sha256(JSON.stringify(canonicalize(payload)));
  return { ...payload, hash, reversedByTransactionHash: null, lockedAmount };
}

/**
 * Paga o bônus de um convite pendente, de forma atômica.
 * Exige e-mail verificado: é a prova de que a conta é de verdade.
 */
async function completeReferral(db, authUser) {
  const uid = authUser.uid;
  if (!authUser.emailVerified) return;

  const emailKey = normalizeEmailKey(authUser.email);

  await db.runTransaction(async (tx) => {
    const referralRef = db.collection("referrals").doc(uid);
    const referral = await tx.get(referralRef);
    if (!referral.exists || referral.data().status !== "pending") return;

    const { inviterUid } = referral.data();
    const inviteeRef = db.collection("users").doc(uid);
    const inviterRef = db.collection("users").doc(inviterUid);
    const accountRef = db.collection("referral_accounts").doc(inviterUid);
    const emailRef = db.collection("referral_emails").doc(sha256(emailKey));
    const headRef = db.collection("poopcoin_chain").doc("head");

    const [invitee, inviter, account, emailSnap, headSnap] = await Promise.all(
      [inviteeRef, inviterRef, accountRef, emailRef, headRef].map((ref) => tx.get(ref))
    );

    if (!isActiveUser(invitee) || !isActiveUser(inviter) || emailSnap.exists) return;
    const count = Number(account.data()?.count ?? 0);
    if (count >= MAX_INVITES) return;

    // Os bônus saem do suprimento total: sem saldo disponível, o convite fica pendente
    const head = headSnap.data() || {};
    const minted = Number(head.mintedSupply ?? 0);
    const total = Number(head.totalSupply ?? TOTAL_SUPPLY);
    if (!head.supplyMigratedAt || total - minted < BONUS * 2) return;

    const createdAt = Timestamp.now();
    const sequence = Math.max(0, Math.trunc(Number(head.lastSequence ?? 0))) + 1;
    const welcome = ledgerEntry({
      previousHash: head.lastHash || GENESIS_HASH,
      sequence,
      createdAt,
      userId: uid,
      userIdForAudit: uid,
      reason: "Bônus de boas-vindas por convite (não transferível)",
      lockedAmount: BONUS,
    });
    const reward = ledgerEntry({
      previousHash: welcome.hash,
      sequence: sequence + 1,
      createdAt,
      userId: inviterUid,
      userIdForAudit: uid,
      reason: "Bônus por convidar um novo competidor",
      lockedAmount: 0,
    });

    const transactions = db.collection("poopcoin_transactions");
    tx.set(transactions.doc(welcome.hash), welcome);
    tx.set(transactions.doc(reward.hash), reward);
    tx.set(
      headRef,
      {
        lastHash: reward.hash,
        lastSequence: sequence + 1,
        updatedAt: createdAt,
        mintedSupply: minted + BONUS * 2,
        circulatingSupply: Number(head.circulatingSupply ?? 0) + BONUS * 2,
      },
      { merge: true }
    );
    tx.update(inviteeRef, {
      poopcoinBalance: FieldValue.increment(BONUS),
      poopcoinLockedBalance: FieldValue.increment(BONUS),
    });
    tx.update(inviterRef, { poopcoinBalance: FieldValue.increment(BONUS) });
    tx.set(accountRef, { count: count + 1 }, { merge: true });
    tx.set(emailRef, { inviteeUid: uid, createdAt });
    tx.update(referralRef, { status: "completed", completedAt: createdAt });
  });
}

/**
 * Operação única usada pelo app: opcionalmente registra um código, tenta pagar
 * o convite pendente e devolve a situação do usuário.
 */
async function processReferral(db, authUser, code, now = Date.now()) {
  if (code) await claimCode(db, authUser, code, now);
  await completeReferral(db, authUser);

  const inviteCode = await ensureInviteCode(db, authUser.uid);
  const [account, referral] = await Promise.all([
    db.collection("referral_accounts").doc(authUser.uid).get(),
    db.collection("referrals").doc(authUser.uid).get(),
  ]);
  const invitedStatus = referral.exists ? referral.data().status : null;
  const createdAt = Date.parse(authUser.metadata.creationTime);

  return {
    code: inviteCode,
    invitedCount: Number(account.data()?.count ?? 0),
    maxInvites: MAX_INVITES,
    bonus: BONUS,
    invitedStatus,
    emailVerified: Boolean(authUser.emailVerified),
    canRedeem: !referral.exists && now - createdAt <= CLAIM_WINDOW_MS,
  };
}

module.exports = { processReferral, normalizeEmailKey, ReferralError, BONUS, MAX_INVITES };
