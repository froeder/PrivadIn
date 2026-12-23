import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import type { AppUser, TabType } from "../types";
import { toRoman } from "../utils/roman";
import { ShellContext } from "../contexts/ShellContext";
import { useTheme } from "../hooks/useTheme";
import { usePoopNotifications } from "../hooks/usePoopNotifications";
import { PAREDE_POR_ABA } from "../theme";
import { Barra, Cabecalho } from "./ui";
import NotificationCenter from "./NotificationCenter";

export interface ShellProps {
  currentUser: AppUser | null;
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  edition?: number;
  children: React.ReactNode;
}

/** Telas já redesenhadas trazem o próprio cabeçalho; as outras recebem um daqui. */
const TELAS_COM_CABECALHO: TabType[] = [
  "timer",
  "ranking",
  "cuiter",
  "groups",
  "poopcoins",
  "analytics",
  "profile",
];

/** Para onde o botão voltar do Android leva. No Trono, sai do app. */
const VOLTAR_PARA: Partial<Record<TabType, TabType>> = {
  groups: "ranking",
  admin: "profile",
};

export default function Shell({
  currentUser,
  currentTab,
  onTabChange,
  edition = 1,
  children,
}: ShellProps) {
  const { colors } = useTheme();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    markAllAsRead,
    clearNotifications,
    permission,
    requestNotificationPermission,
  } = usePoopNotifications(currentUser);

  useEffect(() => {
    const inscricao = BackHandler.addEventListener("hardwareBackPress", () => {
      if (currentTab === "timer") return false;
      onTabChange(VOLTAR_PARA[currentTab] ?? "timer");
      return true;
    });
    return () => inscricao.remove();
  }, [currentTab, onTabChange]);

  const abrirNotificacoes = useCallback(() => {
    setNotificationsOpen(true);
    if (unreadCount > 0) markAllAsRead();
  }, [unreadCount, markAllAsRead]);

  const contexto = useMemo(
    () => ({
      usuario: currentUser,
      edicao: edition,
      naoLidas: unreadCount,
      abrirNotificacoes,
      irPara: onTabChange,
    }),
    [currentUser, edition, unreadCount, abrirNotificacoes, onTabChange]
  );

  return (
    <ShellContext.Provider value={contexto}>
      <View style={[styles.container, { backgroundColor: colors.louca }]}>
        {TELAS_COM_CABECALHO.includes(currentTab) ? null : (
          <View style={{ backgroundColor: colors[PAREDE_POR_ABA[currentTab]] }}>
            <Cabecalho titulo="PrivadIn" apoio={`Edição ${toRoman(edition)}`} />
          </View>
        )}
        <View style={styles.content}>{children}</View>
        <Barra atual={currentTab} onTrocar={onTabChange} />

        <NotificationCenter
          isOpen={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkAllAsRead={markAllAsRead}
          onClearNotifications={clearNotifications}
          permission={permission}
          onRequestPermission={requestNotificationPermission}
          onSelectNotification={(item) => {
            setNotificationsOpen(false);
            if (item.type === "cuiter") {
              onTabChange("cuiter");
            } else if (item.type === "poopcoin") {
              onTabChange("poopcoins");
            } else {
              onTabChange("ranking");
            }
          }}
        />
      </View>
    </ShellContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
});
