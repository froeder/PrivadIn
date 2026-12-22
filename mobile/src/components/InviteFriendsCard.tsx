import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  ReferralStatus,
  sendInviteVerificationEmail,
  syncReferral,
} from "../services/referralService";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.froeder.privadin";

export default function InviteFriendsCard() {
  const [status, setStatus] = useState<ReferralStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");

  const load = useCallback(async (inviteCode?: string) => {
    setBusy(true);
    setError(null);
    try {
      setStatus(await syncReferral(inviteCode));
    } catch (err: any) {
      if (inviteCode) Alert.alert("Convite", err?.message || "Não foi possível usar o código.");
      else setError(err?.message || "Não foi possível carregar os convites.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleShare = async () => {
    if (!status) return;
    await Share.share({
      message: `Vem competir comigo no PrivadIn! 🚽 Crie sua conta com o meu código ${status.code} e ganhe ${status.bonus} PoopCoins.\n\nBaixe o app: ${PLAY_STORE_URL}`,
    });
  };

  const handleCopy = async () => {
    if (!status) return;
    await Clipboard.setStringAsync(status.code);
    Alert.alert("Copiado!", "Código de convite copiado.");
  };

  const handleResend = async () => {
    try {
      await sendInviteVerificationEmail();
      Alert.alert("E-mail enviado", "Confira sua caixa de entrada (e o spam).");
    } catch (err: any) {
      Alert.alert("Erro", err?.message || "Não foi possível enviar o e-mail.");
    }
  };

  const limitReached = status ? status.invitedCount >= status.maxInvites : false;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🎁 Convide amigos</Text>

      {!status ? (
        <>
          {busy && <ActivityIndicator color="#eab308" />}
          {error && (
            <TouchableOpacity onPress={() => load()}>
              <Text style={styles.text}>{error} Toque para tentar de novo.</Text>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <>
          <Text style={styles.text}>
            Você e quem você convidar ganham {status.bonus} PoopCoins quando a nova conta for
            criada e o e-mail confirmado. O bônus do convidado vale só no Cuiter e na Loja.
          </Text>

          <TouchableOpacity style={styles.codeBox} onPress={handleCopy}>
            <Text style={styles.code}>{status.code}</Text>
            <Text style={styles.hint}>toque para copiar</Text>
          </TouchableOpacity>

          <Text style={styles.counter}>
            {status.invitedCount} de {status.maxInvites} convidados
          </Text>

          <TouchableOpacity
            style={[styles.button, limitReached && styles.buttonDisabled]}
            onPress={handleShare}
            disabled={limitReached}
          >
            <Text style={styles.buttonText}>
              {limitReached ? "Limite de convites atingido" : "📤 Compartilhar convite"}
            </Text>
          </TouchableOpacity>

          {status.invitedStatus === "pending" && (
            <View style={styles.section}>
              <Text style={styles.text}>
                {status.emailVerified
                  ? "Seu bônus ainda não foi creditado. Toque em \"Já confirmei\" para tentar de novo."
                  : `Confirme seu e-mail para receber ${status.bonus} PoopCoins.`}
              </Text>
              {!status.emailVerified && (
                <TouchableOpacity onPress={handleResend}>
                  <Text style={styles.link}>Reenviar e-mail de confirmação</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => load()} disabled={busy}>
                <Text style={styles.link}>{busy ? "Verificando..." : "Já confirmei"}</Text>
              </TouchableOpacity>
            </View>
          )}

          {status.canRedeem && (
            <View style={styles.section}>
              <Text style={styles.text}>Recebeu um código de convite?</Text>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={(value) => setCode(value.trim().toUpperCase())}
                placeholder="CÓDIGO"
                placeholderTextColor="#64748b"
                autoCapitalize="characters"
                maxLength={8}
              />
              <TouchableOpacity onPress={() => load(code)} disabled={busy || code.length !== 8}>
                <Text style={styles.link}>{busy ? "Enviando..." : "Usar código"}</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.35)",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },
  title: { color: "#f8fafc", fontSize: 16, fontWeight: "900", marginBottom: 8 },
  text: { color: "#94a3b8", fontSize: 12, lineHeight: 18 },
  codeBox: {
    backgroundColor: "#1e293b",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginVertical: 12,
  },
  code: { color: "#eab308", fontSize: 24, fontWeight: "900", letterSpacing: 4 },
  hint: { color: "#64748b", fontSize: 10, marginTop: 2 },
  counter: { color: "#cbd5e1", fontSize: 12, fontWeight: "700", marginBottom: 10 },
  button: { backgroundColor: "#eab308", borderRadius: 14, paddingVertical: 13, alignItems: "center" },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#020617", fontSize: 14, fontWeight: "900" },
  section: { marginTop: 14, borderTopWidth: 1, borderTopColor: "#1e293b", paddingTop: 12 },
  input: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    color: "#f8fafc",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    letterSpacing: 2,
  },
  link: { color: "#eab308", fontSize: 13, fontWeight: "800", paddingVertical: 8 },
});
