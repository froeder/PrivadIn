import React, { useRef } from "react";
import { Modal, Platform } from "react-native";
import { useReduzirMovimento } from "../hooks/useReduzirMovimento";
import type { AppUser } from "../types";
import { PerfilColega } from "./perfil";

interface UserProfileModalProps {
  visible: boolean;
  userId: string | null;
  currentUserId: string;
  onClose: () => void;
  onOpenTransfer?: (recipientUser: AppUser) => void;
}

/** Perfil de colega em tela cheia, aberto do Ranking, das Ligas, do Cuiter e da Administração. */
export default function UserProfileModal({
  visible,
  userId,
  currentUserId,
  onClose,
  onOpenTransfer,
}: UserProfileModalProps) {
  const reduzir = useReduzirMovimento();
  const voltar = useRef(onClose);
  const gorjetaPara = useRef<AppUser | null>(null);
  // Quem abre apaga o ID ao fechar, e a tela ainda está descendo
  const ultimo = useRef(userId);
  if (userId) ultimo.current = userId;

  const abrirGorjeta = () => {
    const pessoa = gorjetaPara.current;
    gorjetaPara.current = null;
    if (pessoa) onOpenTransfer?.(pessoa);
  };

  return (
    <Modal
      visible={visible && userId !== null}
      animationType={reduzir ? "none" : "slide"}
      onRequestClose={() => voltar.current()}
      // O iOS só abre o envio depois que esta tela terminou de fechar
      onDismiss={abrirGorjeta}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {ultimo.current ? (
        <PerfilColega
          uid={ultimo.current}
          uidAtual={currentUserId}
          voltar={voltar}
          onFechar={onClose}
          onGorjeta={
            onOpenTransfer
              ? (pessoa) => {
                  gorjetaPara.current = pessoa;
                  onClose();
                  if (Platform.OS !== "ios") abrirGorjeta();
                }
              : undefined
          }
        />
      ) : null}
    </Modal>
  );
}
