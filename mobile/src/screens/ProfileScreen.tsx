import React, { useState, useMemo, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Modal,
  Linking,
  Platform,
  KeyboardAvoidingView,
  Switch,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppUser, WorkSchedule, ShopItem } from "../types";
import { signOutUser, deleteCurrentUserAccount } from "../services/authService";
import {
  updateUserProfileCustomization,
  updateUserWorkSchedule,
  updateUserFinancialSettings,
  uploadUserAvatarPhoto,
} from "../services/poopService";
import {
  listenShopItems,
  SHOP_CATALOG,
  equipUserItem,
} from "../services/poopcoinService";
import PoopcoinWalletCard from "../components/PoopcoinWalletCard";
import TransferPoopcoinsModal from "../components/TransferPoopcoinsModal";
import UserProfileModal from "../components/UserProfileModal";
import UserAvatar from "../components/UserAvatar";
import InviteFriendsCard from "../components/InviteFriendsCard";
import ChangePasswordModal from "../components/ChangePasswordModal";
import AvatarCropper from "../components/AvatarCropper";
import { TrophiesGallery } from "../components/TrophiesGallery";
import * as ImagePicker from "expo-image-picker";
import { useTheme } from "../hooks/useTheme";
import {
  SupportedLanguage,
  getPersistedLanguage,
  persistLanguage,
} from "../utils/i18n";
import { formatWonEditions } from "../utils/editions";
import { IS_DEV, FIRESTORE_DATABASE_ID } from "../services/firebase";
import { exportUserDataCsv } from "../utils/exportData";
import { Sparkles } from "lucide-react-native";
import {
  getAppDisplayVersion,
  checkAndFetchUpdate,
  reloadApp,
} from "../services/updateService";
import {
  getScoreNotificationsEnabled,
  setScoreNotificationsEnabled,
} from "../services/pushService";

interface ProfileScreenProps {
  user: AppUser;
  onRefreshUser: () => void;
  onNavigateToPoopcoins?: () => void;
  onNavigateToAnalytics?: () => void;
  onNavigateToAdmin?: () => void;
  onOpenYearInReview?: () => void;
}

const AVATAR_PRESETS = [
  "🚽", "💩", "👑", "🚀", "💎", "🦄", "⚡", "🕶️",
  "🎮", "🦁", "🧻", "💰", "☕", "🔥", "🐱", "🐶",
];

const THEME_PALETTES = [
  { id: "gold", label: "Ouro", color: "#eab308", border: "#facc15" },
  { id: "cyan", label: "Ciano", color: "#06b6d4", border: "#22d3ee" },
  { id: "purple", label: "Púrpura", color: "#a855f7", border: "#c084fc" },
  { id: "emerald", label: "Esmeralda", color: "#10b981", border: "#34d399" },
  { id: "orange", label: "Brasa", color: "#f97316", border: "#fb923c" },
  { id: "pink", label: "Neon", color: "#ec4899", border: "#f472b6" },
  { id: "blue", label: "Corporativo", color: "#3b82f6", border: "#60a5fa" },
];

const TIMEZONE_OPTIONS = [
  { id: "America/Sao_Paulo", label: "Brasília (UTC-3)" },
  { id: "America/Manaus", label: "Manaus (UTC-4)" },
  { id: "America/Cuiaba", label: "Cuiabá (UTC-4)" },
  { id: "America/Belem", label: "Belém (UTC-3)" },
  { id: "America/Noronha", label: "Noronha (UTC-2)" },
  { id: "UTC", label: "UTC (Global)" },
];

function parseCurrencyInput(value: string): number {
  const cleaned = value.replace(/[^\d.,]/g, "").trim();
  if (!cleaned) return NaN;

  if (cleaned.includes(".") && cleaned.includes(",")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      return parseFloat(cleaned.replace(/\./g, "").replace(",", "."));
    } else {
      return parseFloat(cleaned.replace(/,/g, ""));
    }
  }

  if (cleaned.includes(",")) {
    return parseFloat(cleaned.replace(",", "."));
  }

  const parts = cleaned.split(".");
  if (parts.length === 2 && parts[1].length === 3 && parseFloat(parts[0]) >= 1) {
    return parseFloat(cleaned.replace(/\./g, ""));
  }

  return parseFloat(cleaned);
}

function timeToMinutes(timeStr: string): number {
  if (!timeStr || !timeStr.includes(":")) return 0;
  const [h, m] = timeStr.split(":").map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export default function ProfileScreen({
  user,
  onRefreshUser,
  onNavigateToPoopcoins,
  onNavigateToAnalytics,
  onNavigateToAdmin,
  onOpenYearInReview,
}: ProfileScreenProps) {
  // Navigation / Modal States
  const [publicProfileModalVisible, setPublicProfileModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [changePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [copiedSelfUid, setCopiedSelfUid] = useState(false);

  // Formatação das Edições Ganhas pelo Usuário
  const wonInfo = useMemo(
    () => formatWonEditions(user.wonEditions),
    [user.wonEditions]
  );

  // Active section tab in screen
  const [activeSection, setActiveSection] = useState<"profile" | "inventory" | "work" | "financial" | "security">("profile");

  // Account Deletion States (Google Play & LGPD Compliance)
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // 1. Profile customization state
  const [nickname, setNickname] = useState(user.nickname || user.name || "");
  const [bio, setBio] = useState(user.bio || "");
  const [selectedAvatar, setSelectedAvatar] = useState(user.avatar || "🚿");
  const [customAvatarInput, setCustomAvatarInput] = useState("");
  const [selectedTheme, setSelectedTheme] = useState(user.themeColor || "#eab308");
  const [savingProfile, setSavingProfile] = useState(false);

  // Photo avatar state
  const [photoUri, setPhotoUri] = useState<string | null>(
    user.avatar?.startsWith("http") ? user.avatar : null
  );
  const [cropperVisible, setCropperVisible] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Preferences: Idioma e Tema de Aparência
  const { theme: appTheme, setTheme: setAppTheme } = useTheme();
  const [language, setLanguage] = useState<SupportedLanguage>("pt-BR");
  const [appearanceTheme, setAppearanceTheme] = useState<"dark" | "light" | "system">(appTheme);

  useEffect(() => {
    setAppearanceTheme(appTheme);
  }, [appTheme]);

  // 2. Work Schedule & Bathroom state
  const [workStart, setWorkStart] = useState(
    user.workSchedule?.horarioInicioExpediente || "09:00"
  );
  const [workEnd, setWorkEnd] = useState(
    user.workSchedule?.horarioFimExpediente || "18:00"
  );
  const [lunchStart, setLunchStart] = useState(
    user.workSchedule?.horarioInicioAlmoco || "12:00"
  );
  const [lunchEnd, setLunchEnd] = useState(
    user.workSchedule?.horarioFimAlmoco || "13:00"
  );
  const [timezone, setTimezone] = useState(
    user.workSchedule?.timezone || "America/Sao_Paulo"
  );
  const [bathroomDurationInput, setBathroomDurationInput] = useState(
    user.bathroomDurationMinutes ? String(user.bathroomDurationMinutes) : "10"
  );
  const [savingWork, setSavingWork] = useState(false);

  // Carregar preferências persistidas (idioma)
  useEffect(() => {
    async function loadPreferences() {
      const savedLang = await getPersistedLanguage();
      setLanguage(savedLang);
    }
    loadPreferences();
  }, []);

  useEffect(() => {
    if (user.bathroomDurationMinutes) {
      setBathroomDurationInput(String(user.bathroomDurationMinutes));
    }
  }, [user.bathroomDurationMinutes]);

  // Sync photoUri when user.avatar changes externally (e.g. after onRefreshUser)
  useEffect(() => {
    if (user.avatar?.startsWith("http")) {
      setPhotoUri(user.avatar);
    } else {
      setPhotoUri(null);
    }
  }, [user.avatar]);

  // Shop items & Inventory state
  const [shopCatalog, setShopCatalog] = useState<ShopItem[]>(SHOP_CATALOG);
  const [inventoryCategory, setInventoryCategory] = useState<"all" | "title" | "badge" | "perk">("all");
  const [equippingItemId, setEquippingItemId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = listenShopItems((items) => {
      setShopCatalog(items);
    });
    return () => unsub();
  }, []);

  const ownedItems = useMemo(() => {
    const list: ShopItem[] = [];
    const seenKeys = new Set<string>();

    shopCatalog.forEach((item) => {
      const isOwned = Boolean(
        user.unlockedItems?.includes(item.id) ||
        user.unlockedItems?.includes(item.name) ||
        (item.category === "title" && user.equippedTitle === item.name) ||
        (item.category === "badge" && user.equippedBadge === item.icon)
      );

      if (isOwned) {
        list.push(item);
        seenKeys.add(item.id);
        seenKeys.add(item.name);
      }
    });

    user.unlockedItems?.forEach((idOrName) => {
      if (!seenKeys.has(idOrName)) {
        list.push({
          id: idOrName,
          name: idOrName,
          description: "Item colecionável exclusivo adquirido",
          category: "badge",
          rarity: "raro",
          price: 0,
          icon: "🎁",
        });
        seenKeys.add(idOrName);
      }
    });

    return list;
  }, [shopCatalog, user.unlockedItems, user.equippedTitle, user.equippedBadge]);

  const filteredOwnedItems = useMemo(() => {
    if (inventoryCategory === "all") return ownedItems;
    return ownedItems.filter((it) => it.category === inventoryCategory);
  }, [ownedItems, inventoryCategory]);

  const handleToggleEquipItem = async (item: ShopItem) => {
    setEquippingItemId(item.id);
    try {
      const isEquipped =
        item.category === "title"
          ? user.equippedTitle === item.name
          : item.category === "badge"
          ? user.equippedBadge === item.icon
          : false;

      await equipUserItem(user.uid, item, !isEquipped);
      onRefreshUser();
    } catch (err: any) {
      Alert.alert("Erro ao Equipar", err?.message || "Não foi possível atualizar o item.");
    } finally {
      setEquippingItemId(null);
    }
  };

  const getRarityBadgeStyle = (rarity: string) => {
    switch (rarity) {
      case "lendario":
        return { border: "#eab308", bg: "rgba(234, 179, 8, 0.15)", text: "#facc15" };
      case "epico":
        return { border: "#c084fc", bg: "rgba(192, 132, 252, 0.15)", text: "#d8b4fe" };
      case "raro":
        return { border: "#38bdf8", bg: "rgba(56, 189, 248, 0.15)", text: "#7dd3fc" };
      default:
        return { border: "#64748b", bg: "rgba(100, 116, 139, 0.15)", text: "#94a3b8" };
    }
  };

  // Handler: Copiar Própria Chave Poopcoin / UID
  const handleCopySelfUid = async () => {
    try {
      await Clipboard.setStringAsync(user.uid);
      setCopiedSelfUid(true);
      setTimeout(() => setCopiedSelfUid(false), 2500);
      Alert.alert(
        "Chave Poopcoin / ID Copiado! 📋",
        "Seu identificador único foi copiado para a área de transferência. Envie para colegas para receber transferências de Poopcoins."
      );
    } catch {
      Alert.alert("Erro", "Não foi possível copiar o ID.");
    }
  };

  // Handler: Alterar Idioma
  const handleChangeLanguage = async (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    await persistLanguage(newLang);
    Alert.alert(
      newLang === "pt-BR" ? "Idioma Atualizado 🇧🇷" : "Language Updated 🇺🇸",
      newLang === "pt-BR"
        ? "O idioma foi definido para Português (Brasil)."
        : "Language set to English (US)."
    );
  };

  // Handler: Alterar Modo de Tema
  const handleChangeAppearance = (newTheme: "dark" | "light" | "system") => {
    setAppearanceTheme(newTheme);
    setAppTheme(newTheme);
    Alert.alert(
      "Aparência Atualizada 🎨",
      `Tema configurado para: ${
        newTheme === "dark"
          ? "Escuro (Noturno OLED)"
          : newTheme === "light"
            ? "Claro"
            : "Acompanhar Sistema"
      }`
    );
  };

  // 3. Financial Settings state
  const [financialMode, setFinancialMode] = useState<"salary" | "hourly">("salary");
  const [salaryInput, setSalaryInput] = useState(
    user.salary ? String(user.salary) : "3000"
  );
  const [hourlyInput, setHourlyInput] = useState(
    user.hourlyRate ? String(user.hourlyRate.toFixed(2)) : "17.05"
  );
  const [savingFinancial, setSavingFinancial] = useState(false);

  // Calculate monthly working hours based on schedule
  const monthlyWorkHours = useMemo(() => {
    const totalDayMin = timeToMinutes(workEnd) - timeToMinutes(workStart);
    const lunchMin = Math.max(0, timeToMinutes(lunchEnd) - timeToMinutes(lunchStart));
    const netDayHours = Math.max(1, (totalDayMin - lunchMin) / 60);
    // Typical 22 working days
    return Math.round(netDayHours * 22) || 176;
  }, [workStart, workEnd, lunchStart, lunchEnd]);

  // Live calculated financial values
  const effectiveCalculations = useMemo(() => {
    if (financialMode === "salary") {
      const sal = parseCurrencyInput(salaryInput);
      if (isNaN(sal) || sal <= 0) return { salary: 0, hourly: 0, perMinute: 0 };
      const hourly = sal / monthlyWorkHours;
      return { salary: sal, hourly, perMinute: hourly / 60 };
    } else {
      const hr = parseCurrencyInput(hourlyInput);
      if (isNaN(hr) || hr <= 0) return { salary: 0, hourly: 0, perMinute: 0 };
      const sal = hr * monthlyWorkHours;
      return { salary: sal, hourly: hr, perMinute: hr / 60 };
    }
  }, [financialMode, salaryInput, hourlyInput, monthlyWorkHours]);

  // Handler: Pick photo from gallery or camera
  const handlePickPhoto = async (source: "gallery" | "camera") => {
    const permResult =
      source === "gallery"
        ? await ImagePicker.requestMediaLibraryPermissionsAsync()
        : await ImagePicker.requestCameraPermissionsAsync();

    if (!permResult.granted) {
      Alert.alert(
        "Permissão necessária",
        source === "gallery"
          ? "Permita o acesso à galeria nas configurações do dispositivo."
          : "Permita o acesso à câmera nas configurações do dispositivo."
      );
      return;
    }

    const result =
      source === "gallery"
        ? await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: false,
            quality: 0.7,
          })
        : await ImagePicker.launchCameraAsync({
            allowsEditing: false,
            quality: 0.7,
          });

    if (!result.canceled && result.assets[0]) {
      setPendingPhotoUri(result.assets[0].uri);
      setCropperVisible(true);
    }
  };

  // Handler: Apply cropped photo (upload to Firebase Storage)
  const handleApplyCrop = async (cropData: {
    zoom: number;
    offsetX: number;
    offsetY: number;
    imageUrl: string;
  }) => {
    if (!cropData.imageUrl) return;
    setUploadingPhoto(true);
    try {
      console.log("[Avatar] Iniciando upload para URI:", cropData.imageUrl);
      const url = await uploadUserAvatarPhoto(user.uid, cropData.imageUrl);
      console.log("[Avatar] Upload OK, URL:", url);
      // Adiciona cache-buster para forçar o React Native a não usar a imagem antiga em cache
      const separator = url.includes("?") ? "&" : "?";
      const cacheBustedUrl = `${url}${separator}_t=${Date.now()}`;
      setPhotoUri(cacheBustedUrl);
      setCustomAvatarInput("");
      setCropperVisible(false);
      setPendingPhotoUri(null);
      onRefreshUser();
      Alert.alert("📸 Foto Atualizada!", "Sua foto de perfil foi salva com sucesso.");
    } catch (err: any) {
      console.error("[Avatar] Erro ao fazer upload da foto:", err);
      Alert.alert(
        "Erro ao salvar foto",
        `Não foi possível salvar a foto.\n\nDetalhe: ${err?.message ?? String(err)}\n\nVerifique sua conexão e tente novamente.`
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Handler: Remove photo (revert to emoji)
  const handleRemovePhoto = () => {
    Alert.alert(
      "Remover Foto",
      "Deseja remover sua foto de perfil e voltar ao avatar emoji?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Remover",
          style: "destructive",
          onPress: async () => {
            try {
              await updateUserProfileCustomization(user.uid, { avatar: selectedAvatar });
              setPhotoUri(null);
              onRefreshUser();
            } catch {
              Alert.alert("Erro", "Não foi possível remover a foto.");
            }
          },
        },
      ]
    );
  };

  // Handler: Save Profile Customization
  const handleSaveProfile = async () => {
    if (!nickname.trim()) {
      Alert.alert("Aviso", "Por favor, insira um apelido ou nome de guerra.");
      return;
    }

    setSavingProfile(true);
    try {
      // Se tiver foto, ela já foi salva no upload. Salva nickname/theme/bio + avatar.
      const finalAvatar = photoUri || customAvatarInput.trim() || selectedAvatar || "🚽";
      await updateUserProfileCustomization(user.uid, {
        nickname: nickname.trim(),
        avatar: finalAvatar,
        themeColor: selectedTheme,
        bio: bio.trim(),
      });
      Alert.alert("Perfil Atualizado! 🎨", "Seu apelido, avatar e tema foram salvos.");
      onRefreshUser();
    } catch (error: any) {
      console.error("Erro ao salvar perfil:", error);
      Alert.alert("Erro", "Não foi possível salvar os dados do perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Handler: Save Work Schedule & Bathroom Duration
  const handleSaveWorkSchedule = async () => {
    const startMin = timeToMinutes(workStart);
    const endMin = timeToMinutes(workEnd);
    if (startMin >= endMin) {
      Alert.alert("Horário Inválido", "O horário de início do expediente deve ser anterior ao término.");
      return;
    }

    const lStartMin = timeToMinutes(lunchStart);
    const lEndMin = timeToMinutes(lunchEnd);
    if (lStartMin >= lEndMin) {
      Alert.alert("Horário de Almoço Inválido", "O início do intervalo de almoço deve ser anterior ao término.");
      return;
    }

    setSavingWork(true);
    try {
      const schedule: WorkSchedule = {
        horarioInicioExpediente: workStart.trim() || "09:00",
        horarioFimExpediente: workEnd.trim() || "18:00",
        horarioInicioAlmoco: lunchStart.trim() || "12:00",
        horarioFimAlmoco: lunchEnd.trim() || "13:00",
        timezone,
      };

      const duration = parseInt(bathroomDurationInput, 10);
      const finalDuration = isNaN(duration) || duration < 1 ? 10 : Math.min(180, duration);

      await updateUserWorkSchedule(user.uid, schedule, finalDuration);
      Alert.alert(
        "Jornada Salva! ⏰",
        `Seus horários de expediente, fuso horário e tempo médio no banheiro (${finalDuration} min) foram atualizados.`
      );
      onRefreshUser();
    } catch (error: any) {
      console.error("Erro ao salvar jornada:", error);
      Alert.alert("Erro", "Não foi possível salvar a jornada de trabalho.");
    } finally {
      setSavingWork(false);
    }
  };

  // Preset Applicator
  const applySchedulePreset = (start: string, end: string, lStart: string, lEnd: string) => {
    setWorkStart(start);
    setWorkEnd(end);
    setLunchStart(lStart);
    setLunchEnd(lEnd);
  };

  // Handler: Save Financial Settings
  const handleSaveFinancials = async () => {
    const { salary, hourly } = effectiveCalculations;
    if (isNaN(salary) || isNaN(hourly) || salary <= 0 || hourly <= 0 || !isFinite(salary) || !isFinite(hourly)) {
      Alert.alert("Erro", "Por favor, insira um valor monetário válido.");
      return;
    }

    setSavingFinancial(true);
    try {
      await updateUserFinancialSettings(user.uid, {
        salary: Number(salary.toFixed(2)),
        hourlyRate: Number(hourly.toFixed(2)),
      });
      Alert.alert(
        "Finanças Atualizadas! 💰",
        `Salário: R$ ${salary.toFixed(2).replace(".", ",")} | Valor/Hora: R$ ${hourly.toFixed(2).replace(".", ",")}`
      );
      onRefreshUser();
    } catch (error: any) {
      console.error("Erro ao salvar configurações financeiras:", error);
      Alert.alert("Erro", "Não foi possível salvar os parâmetros financeiros.");
    } finally {
      setSavingFinancial(false);
    }
  };

  // Logout
  const handleSignOut = () => {
    Alert.alert("Sair", "Deseja realmente sair da sua conta?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: async () => {
          await signOutUser();
        },
      },
    ]);
  };

  // Exclusão de Conta (Google Play Store Policy & LGPD)
  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "EXCLUIR") {
      Alert.alert(
        "Confirmação Necessária",
        "Por favor, digite a palavra EXCLUIR para confirmar a eliminação de todos os seus dados."
      );
      return;
    }

    setIsDeletingAccount(true);
    try {
      await deleteCurrentUserAccount(deletePassword ? deletePassword.trim() : undefined);
      setDeleteModalVisible(false);
      Alert.alert(
        "Conta Excluída",
        "Sua conta e todos os dados foram eliminados definitivamente do PrivadIn, em conformidade com as diretrizes do Google Play e da LGPD."
      );
    } catch (err: any) {
      console.error("Erro ao excluir conta:", err);
      Alert.alert(
        "Erro na Exclusão",
        err.message || "Não foi possível excluir a conta. Verifique sua senha e tente novamente."
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const userThemeColor = user.themeColor || selectedTheme || "#eab308";
  const userHourlyRate = user.hourlyRate || (user.salary ? user.salary / 176 : 20);

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [scoreNotifEnabled, setScoreNotifEnabled] = useState(true);
  const [savingScoreNotif, setSavingScoreNotif] = useState(false);

  useEffect(() => {
    let mounted = true;
    getScoreNotificationsEnabled(user.uid)
      .then((enabled) => mounted && setScoreNotifEnabled(enabled))
      .catch((err) => console.warn("Erro ao carregar preferência de notificações:", err));
    return () => {
      mounted = false;
    };
  }, [user.uid]);

  const handleToggleScoreNotif = async (value: boolean) => {
    if (savingScoreNotif) return;
    const previous = scoreNotifEnabled;
    setScoreNotifEnabled(value);
    setSavingScoreNotif(true);
    try {
      await setScoreNotificationsEnabled(user.uid, value);
    } catch (err) {
      console.error("Erro ao salvar preferência de notificações:", err);
      setScoreNotifEnabled(previous);
      Alert.alert("Erro", "Não foi possível salvar sua preferência. Tente novamente.");
    } finally {
      setSavingScoreNotif(false);
    }
  };

  const handleExportData = async () => {
    if (exportingData) return;
    setExportingData(true);
    try {
      await exportUserDataCsv(user);
    } catch (err: any) {
      console.error("Erro ao exportar dados:", err);
      Alert.alert("Erro", "Não foi possível gerar o arquivo com seus dados. Tente novamente.");
    } finally {
      setExportingData(false);
    }
  };

  const handleCheckUpdates = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const res = await checkAndFetchUpdate();
      if (res.status === "updated") {
        Alert.alert(
          "Atualização Encontrada! 🎉",
          "Uma nova versão foi baixada com sucesso. Deseja reiniciar o aplicativo agora para aplicar as novidades?",
          [
            { text: "Mais tarde", style: "cancel" },
            {
              text: "Reiniciar Agora",
              onPress: () => {
                reloadApp().catch(() => {});
              },
            },
          ]
        );
      } else if (res.status === "up_to_date") {
        Alert.alert("Tudo Atualizado! ✨", res.message);
      } else if (res.status === "disabled") {
        Alert.alert("Aviso", res.message);
      } else {
        Alert.alert(
          "Não foi possível verificar",
          "Verifique sua conexão com a internet ou tente novamente em alguns instantes."
        );
      }
    } catch {
      Alert.alert("Erro", "Falha ao verificar atualizações.");
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header Card */}
      <View style={styles.profileHeader}>
        <UserAvatar
          avatar={photoUri || user.avatar || selectedAvatar || "🚽"}
          badge={user.equippedBadge}
          name={user.nickname || user.name}
          size={84}
          borderColor={userThemeColor}
          borderWidth={3}
          backgroundColor="#1e293b"
          textColor={userThemeColor}
          fontSize={38}
        />

        <Text style={styles.userName}>{user.nickname || user.name || "Cagador Anônimo"}</Text>
        <Text style={styles.userEmail}>{user.email}</Text>

        {user.equippedTitle && (
          <TouchableOpacity
            style={[styles.profileTitleBadge, { borderColor: `${userThemeColor}60` }]}
            onPress={onNavigateToPoopcoins}
            activeOpacity={0.7}
          >
            <Text style={[styles.profileTitleText, { color: userThemeColor }]}>
              👑 {user.equippedTitle}
            </Text>
          </TouchableOpacity>
        )}

        {/* 🏆 Champion of Editions / Trophies Gallery */}
        <TrophiesGallery
          wonEditions={user.wonEditions}
          themeColor={userThemeColor}
          isOwnProfile={true}
          currentUserUid={user.uid}
          userName={user.nickname || user.name}
        />


        {/* Public Profile Preview Button */}
        <TouchableOpacity
          style={[styles.publicProfileButton, { borderColor: `${userThemeColor}80` }]}
          onPress={() => setPublicProfileModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={{ fontSize: 16 }}>👁️</Text>
          <Text style={[styles.publicProfileButtonText, { color: userThemeColor }]}>
            Ver Como os Colegas Me Veem
          </Text>
        </TouchableOpacity>

        {/* Copy Own UID / Poopcoin Key Button */}
        <TouchableOpacity
          style={[styles.copyIdPill, { borderColor: `${userThemeColor}40` }]}
          onPress={handleCopySelfUid}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 13 }}>📋</Text>
          <Text style={styles.copyIdPillText}>
            {copiedSelfUid
              ? "Chave Copiada! ✓"
              : `Chave: ${user.uid ? `${user.uid.slice(0, 10)}...` : ""} (Toque p/ Copiar)`}
          </Text>
        </TouchableOpacity>

        {/* 🛡️ Admin Master Portal Banner (Only for role="admin") */}
        {user.role === "admin" && (
          <TouchableOpacity
            style={styles.adminAccessCard}
            onPress={onNavigateToAdmin}
            activeOpacity={0.85}
          >
            <View style={styles.adminAccessHeader}>
              <View style={styles.adminBadgePill}>
                <Text style={styles.adminBadgePillText}>👑 ACESSO MASTER</Text>
              </View>
              <Text style={styles.adminAccessArrow}>Abrir Painel →</Text>
            </View>
            <Text style={styles.adminAccessTitle}>🛡️ Painel do Administrador</Text>
            <Text style={styles.adminAccessDesc}>
              Gestão de usuários (banir/promover), regras de pontuação, reset semanal e auditoria.
            </Text>
          </TouchableOpacity>
        )}

        {/* 🏷️ Environment Badge (Dev/Prod Indicator) */}
        <View style={[
          styles.envBadge,
          IS_DEV ? styles.envBadgeDev : styles.envBadgeProd,
        ]}>
          <Text style={styles.envBadgeDot}>{IS_DEV ? "🟡" : "🟢"}</Text>
          <View>
            <Text style={[
              styles.envBadgeLabel,
              { color: IS_DEV ? "#fbbf24" : "#4ade80" },
            ]}>
              {IS_DEV ? "HOMOLOGAÇÃO" : "PRODUÇÃO"}
            </Text>
            <Text style={styles.envBadgeDb}>
              Banco: {FIRESTORE_DATABASE_ID}
            </Text>
          </View>
        </View>
      </View>

      {/* Navigation Sub-Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sectionTabsScroll}
        contentContainerStyle={styles.sectionTabs}
      >
        <TouchableOpacity
          style={[
            styles.sectionTabButton,
            activeSection === "profile" && [styles.sectionTabButtonActive, { borderColor: userThemeColor }],
          ]}
          onPress={() => setActiveSection("profile")}
        >
          <Text style={{ fontSize: 15 }}>🎨</Text>
          <Text
            style={[
              styles.sectionTabText,
              activeSection === "profile" && { color: userThemeColor, fontWeight: "800" },
            ]}
          >
            Perfil
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sectionTabButton,
            activeSection === "inventory" && [styles.sectionTabButtonActive, { borderColor: userThemeColor }],
          ]}
          onPress={() => setActiveSection("inventory")}
        >
          <Text style={{ fontSize: 15 }}>🎒</Text>
          <Text
            style={[
              styles.sectionTabText,
              activeSection === "inventory" && { color: userThemeColor, fontWeight: "800" },
            ]}
          >
            Itens {ownedItems.length > 0 ? `(${ownedItems.length})` : ""}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sectionTabButton,
            activeSection === "work" && [styles.sectionTabButtonActive, { borderColor: userThemeColor }],
          ]}
          onPress={() => setActiveSection("work")}
        >
          <Text style={{ fontSize: 15 }}>⏰</Text>
          <Text
            style={[
              styles.sectionTabText,
              activeSection === "work" && { color: userThemeColor, fontWeight: "800" },
            ]}
          >
            Jornada
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sectionTabButton,
            activeSection === "financial" && [styles.sectionTabButtonActive, { borderColor: userThemeColor }],
          ]}
          onPress={() => setActiveSection("financial")}
        >
          <Text style={{ fontSize: 15 }}>💰</Text>
          <Text
            style={[
              styles.sectionTabText,
              activeSection === "financial" && { color: userThemeColor, fontWeight: "800" },
            ]}
          >
            Finanças
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sectionTabButton,
            activeSection === "security" && [styles.sectionTabButtonActive, { borderColor: userThemeColor }],
          ]}
          onPress={() => setActiveSection("security")}
        >
          <Text style={{ fontSize: 15 }}>🔒</Text>
          <Text
            style={[
              styles.sectionTabText,
              activeSection === "security" && { color: userThemeColor, fontWeight: "800" },
            ]}
          >
            Segurança
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* SECTION 1: PROFILE & VISUAL CUSTOMIZATION */}
      {activeSection === "profile" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Edição do Perfil Visual</Text>
          <Text style={styles.cardDescription}>
            Personalize seu apelido de guerra, avatar temático e a cor de destaque do seu perfil.
          </Text>

          {/* Nickname Input */}
          <Text style={styles.inputLabel}>Apelido / Nome de Guerra</Text>
          <TextInput
            style={styles.textInput}
            value={nickname}
            onChangeText={setNickname}
            placeholder="Ex: Mestre do Trono"
            placeholderTextColor="#64748b"
            maxLength={28}
          />

          {/* Bio Input */}
          <Text style={[styles.inputLabel, { marginTop: 14 }]}>Biografia / Frase de Efeito</Text>
          <TextInput
            style={[styles.textInput, { height: 72, textAlignVertical: "top" }]}
            value={bio}
            onChangeText={setBio}
            placeholder="Ex: Trabalhando duro, faturando sentado."
            placeholderTextColor="#64748b"
            multiline
            numberOfLines={3}
            maxLength={120}
          />

          {/* Photo Avatar Picker */}
          <Text style={[styles.inputLabel, { marginTop: 0, marginBottom: 10 }]}>Foto de Perfil</Text>

          {/* Current photo preview */}
          {photoUri ? (
            <View style={styles.photoPreviewRow}>
              <UserAvatar
                avatar={photoUri || user.avatar || selectedAvatar || "🚽"}
                name={user.nickname || user.name}
                size={72}
                borderColor={userThemeColor}
                borderWidth={2.5}
                backgroundColor="#1e293b"
              />
              <View style={styles.photoPreviewActions}>
                <TouchableOpacity
                  style={[styles.photoActionBtn, { borderColor: userThemeColor }]}
                  onPress={() => handlePickPhoto("gallery")}
                  activeOpacity={0.8}
                >
                  <Text style={styles.photoActionIcon}>🖼️</Text>
                  <Text style={[styles.photoActionText, { color: userThemeColor }]}>Trocar Foto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.photoActionBtn, { borderColor: "#ef4444" }]}
                  onPress={handleRemovePhoto}
                  activeOpacity={0.8}
                >
                  <Text style={styles.photoActionIcon}>🗑️</Text>
                  <Text style={[styles.photoActionText, { color: "#ef4444" }]}>Remover Foto</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.photoPickerRow}>
              <TouchableOpacity
                style={[styles.photoPickBtn, { borderColor: `${userThemeColor}60` }]}
                onPress={() => handlePickPhoto("gallery")}
                activeOpacity={0.8}
              >
                <Text style={styles.photoPickIcon}>🖼️</Text>
                <Text style={styles.photoPickLabel}>Galeria</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.photoPickBtn, { borderColor: `${userThemeColor}60` }]}
                onPress={() => handlePickPhoto("camera")}
                activeOpacity={0.8}
              >
                <Text style={styles.photoPickIcon}>📷</Text>
                <Text style={styles.photoPickLabel}>Câmera</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Avatar Emoji Picker — shown when no photo */}
          {!photoUri && (
            <>
              <View style={styles.avatarPhotoSeparator}>
                <View style={styles.separatorLine} />
                <Text style={styles.separatorText}>ou escolha um emoji</Text>
                <View style={styles.separatorLine} />
              </View>

              {/* Avatar Picker */}
              <Text style={[styles.inputLabel, { marginTop: 16 }]}>Escolha seu Avatar</Text>
              <View style={styles.avatarGrid}>
                {AVATAR_PRESETS.map((emoji) => {
                  const isSelected = selectedAvatar === emoji && !customAvatarInput.trim();
                  return (
                    <TouchableOpacity
                      key={emoji}
                      style={[
                        styles.avatarPresetItem,
                        isSelected && [styles.avatarPresetSelected, { borderColor: selectedTheme }],
                      ]}
                      onPress={() => {
                        setSelectedAvatar(emoji);
                        setCustomAvatarInput("");
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={{ fontSize: 24 }}>{emoji}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Custom Avatar Input */}
              <View style={styles.customAvatarRow}>
                <Text style={styles.customAvatarHint}>Ou digite outro emoji:</Text>
                <TextInput
                  style={styles.customAvatarInput}
                  value={customAvatarInput}
                  onChangeText={(txt) => {
                    setCustomAvatarInput(txt);
                    if (txt.trim()) setSelectedAvatar(txt.trim());
                  }}
                  placeholder="Ex: 🐯"
                  placeholderTextColor="#64748b"
                  maxLength={4}
                />
              </View>
            </>
          )}

          {/* Theme Color Selector */}
          <Text style={[styles.inputLabel, { marginTop: 16 }]}>Cor de Destaque do Aplicativo</Text>
          <View style={styles.themePaletteRow}>
            {THEME_PALETTES.map((palette) => {
              const isSelected = selectedTheme === palette.color;
              return (
                <TouchableOpacity
                  key={palette.id}
                  style={[
                    styles.themeColorCircle,
                    { backgroundColor: palette.color },
                    isSelected && styles.themeColorSelected,
                  ]}
                  onPress={() => setSelectedTheme(palette.color)}
                  activeOpacity={0.7}
                >
                  {isSelected && <Text style={styles.themeCheckmark}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Preferências: Idioma & Modo de Tema */}
          <View style={styles.preferencesDivider} />
          <Text style={styles.subSectionTitle}>Preferências do Aplicativo</Text>
          <Text style={styles.cardDescription}>
            Configure o idioma e o modo de exibição da interface do PrivadIn.
          </Text>

          {/* Idioma */}
          <Text style={styles.inputLabel}>Idioma / Language</Text>
          <View style={styles.prefButtonsRow}>
            <TouchableOpacity
              style={[
                styles.prefButton,
                language === "pt-BR" && [
                  styles.prefButtonActive,
                  { borderColor: selectedTheme, backgroundColor: `${selectedTheme}15` },
                ],
              ]}
              onPress={() => handleChangeLanguage("pt-BR")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 16 }}>🇧🇷</Text>
              <Text
                style={[
                  styles.prefButtonText,
                  language === "pt-BR" && { color: selectedTheme, fontWeight: "800" },
                ]}
              >
                Português
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.prefButton,
                language === "en-US" && [
                  styles.prefButtonActive,
                  { borderColor: selectedTheme, backgroundColor: `${selectedTheme}15` },
                ],
              ]}
              onPress={() => handleChangeLanguage("en-US")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 16 }}>🇺🇸</Text>
              <Text
                style={[
                  styles.prefButtonText,
                  language === "en-US" && { color: selectedTheme, fontWeight: "800" },
                ]}
              >
                English
              </Text>
            </TouchableOpacity>
          </View>

          {/* Modo de Aparência (Tema) */}
          <Text style={[styles.inputLabel, { marginTop: 14 }]}>Modo de Aparência</Text>
          <View style={styles.prefButtonsRow}>
            <TouchableOpacity
              style={[
                styles.prefButton,
                appearanceTheme === "dark" && [
                  styles.prefButtonActive,
                  { borderColor: selectedTheme, backgroundColor: `${selectedTheme}15` },
                ],
              ]}
              onPress={() => handleChangeAppearance("dark")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 15 }}>🌙</Text>
              <Text
                style={[
                  styles.prefButtonText,
                  appearanceTheme === "dark" && { color: selectedTheme, fontWeight: "800" },
                ]}
              >
                Escuro
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.prefButton,
                appearanceTheme === "light" && [
                  styles.prefButtonActive,
                  { borderColor: selectedTheme, backgroundColor: `${selectedTheme}15` },
                ],
              ]}
              onPress={() => handleChangeAppearance("light")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 15 }}>☀️</Text>
              <Text
                style={[
                  styles.prefButtonText,
                  appearanceTheme === "light" && { color: selectedTheme, fontWeight: "800" },
                ]}
              >
                Claro
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.prefButton,
                appearanceTheme === "system" && [
                  styles.prefButtonActive,
                  { borderColor: selectedTheme, backgroundColor: `${selectedTheme}15` },
                ],
              ]}
              onPress={() => handleChangeAppearance("system")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 15 }}>⚙️</Text>
              <Text
                style={[
                  styles.prefButtonText,
                  appearanceTheme === "system" && { color: selectedTheme, fontWeight: "800" },
                ]}
              >
                Sistema
              </Text>
            </TouchableOpacity>
          </View>

          {/* Save Profile Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: selectedTheme }]}
            onPress={handleSaveProfile}
            disabled={savingProfile}
          >
            {savingProfile ? (
              <ActivityIndicator color="#020617" />
            ) : (
              <Text style={styles.saveButtonText}>Salvar Identidade</Text>
            )}
          </TouchableOpacity>

          {/* AvatarCropper Modal */}
          <AvatarCropper
            isOpen={cropperVisible}
            imageUrl={pendingPhotoUri || ""}
            onApply={handleApplyCrop}
            onCancel={() => {
              setCropperVisible(false);
              setPendingPhotoUri(null);
            }}
          />

          {/* Upload overlay */}
          {uploadingPhoto && (
            <View style={styles.uploadOverlay}>
              <ActivityIndicator size="large" color={userThemeColor} />
              <Text style={[styles.uploadOverlayText, { color: userThemeColor }]}>
                Enviando foto...
              </Text>
            </View>
          )}
        </View>
      )}

      {/* SECTION 2: WORK SCHEDULE & TIMEZONE */}
      {activeSection === "work" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Configuração da Jornada de Trabalho</Text>
          <Text style={styles.cardDescription}>
            Defina seu expediente e intervalos para calibrar suas horas úteis diárias e mensais.
          </Text>

          {/* Quick Presets */}
          <Text style={styles.inputLabel}>Modelos Prontos de Expediente</Text>
          <View style={styles.presetsContainer}>
            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => applySchedulePreset("09:00", "18:00", "12:00", "13:00")}
            >
              <Text style={styles.presetChipText}>Comercial 09h - 18h</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => applySchedulePreset("08:00", "17:00", "12:00", "13:00")}
            >
              <Text style={styles.presetChipText}>Turno Cedo 08h - 17h</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => applySchedulePreset("10:00", "19:00", "13:00", "14:00")}
            >
              <Text style={styles.presetChipText}>Flexível / Dev 10h - 19h</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.presetChip}
              onPress={() => applySchedulePreset("07:00", "13:00", "10:00", "10:15")}
            >
              <Text style={styles.presetChipText}>Plantão 6 Horas</Text>
            </TouchableOpacity>
          </View>

          {/* Schedule Inputs */}
          <View style={styles.timeInputsRow}>
            <View style={styles.timeInputCol}>
              <Text style={styles.inputLabel}>Entrada</Text>
              <TextInput
                style={styles.timeTextInput}
                value={workStart}
                onChangeText={setWorkStart}
                placeholder="09:00"
                placeholderTextColor="#64748b"
                maxLength={5}
              />
            </View>

            <View style={styles.timeInputCol}>
              <Text style={styles.inputLabel}>Saída</Text>
              <TextInput
                style={styles.timeTextInput}
                value={workEnd}
                onChangeText={setWorkEnd}
                placeholder="18:00"
                placeholderTextColor="#64748b"
                maxLength={5}
              />
            </View>
          </View>

          <View style={[styles.timeInputsRow, { marginTop: 12 }]}>
            <View style={styles.timeInputCol}>
              <Text style={styles.inputLabel}>Início Almoço</Text>
              <TextInput
                style={styles.timeTextInput}
                value={lunchStart}
                onChangeText={setLunchStart}
                placeholder="12:00"
                placeholderTextColor="#64748b"
                maxLength={5}
              />
            </View>

            <View style={styles.timeInputCol}>
              <Text style={styles.inputLabel}>Fim Almoço</Text>
              <TextInput
                style={styles.timeTextInput}
                value={lunchEnd}
                onChangeText={setLunchEnd}
                placeholder="13:00"
                placeholderTextColor="#64748b"
                maxLength={5}
              />
            </View>
          </View>

          {/* Timezone Selector */}
          <Text style={[styles.inputLabel, { marginTop: 16 }]}>Fuso Horário Oficial</Text>
          <View style={styles.timezoneList}>
            {TIMEZONE_OPTIONS.map((tz) => {
              const isSelected = timezone === tz.id;
              return (
                <TouchableOpacity
                  key={tz.id}
                  style={[
                    styles.timezoneChip,
                    isSelected && [styles.timezoneChipSelected, { borderColor: userThemeColor }],
                  ]}
                  onPress={() => setTimezone(tz.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.timezoneChipText,
                      isSelected && { color: userThemeColor, fontWeight: "800" },
                    ]}
                  >
                    {tz.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tempo Médio de Banheiro / Duração Padrão */}
          <Text style={[styles.inputLabel, { marginTop: 18 }]}>
            Tempo Médio no Trono / Duração Padrão (Minutos)
          </Text>
          <Text style={styles.cardDescription}>
            Define a duração média estimada das suas sessões para calibrar alertas de saúde e cálculos de lucratividade.
          </Text>

          {/* Quick Presets for Duration */}
          <View style={styles.presetsContainer}>
            {[5, 10, 15, 20, 30].map((mins) => {
              const isSelected = bathroomDurationInput === String(mins);
              return (
                <TouchableOpacity
                  key={mins}
                  style={[
                    styles.presetChip,
                    isSelected && [styles.presetChipSelected, { borderColor: userThemeColor }],
                  ]}
                  onPress={() => setBathroomDurationInput(String(mins))}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      isSelected && { color: userThemeColor, fontWeight: "800" },
                    ]}
                  >
                    {mins} min {mins === 10 ? "⭐" : ""}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={{ marginTop: 8 }}>
            <TextInput
              style={styles.timeTextInput}
              value={bathroomDurationInput}
              onChangeText={setBathroomDurationInput}
              placeholder="10"
              placeholderTextColor="#64748b"
              keyboardType="numeric"
              maxLength={3}
            />
            <Text style={[styles.customAvatarHint, { marginTop: 4 }]}>
              * Valor permitido: entre 1 e 180 minutos. Padrão: 10 minutos.
            </Text>
          </View>

          {/* Work Calculation Summary Banner */}
          <View style={styles.scheduleSummaryBox}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>HORAS / DIA</Text>
              <Text style={styles.summaryValue}>
                {((timeToMinutes(workEnd) - timeToMinutes(workStart) - (timeToMinutes(lunchEnd) - timeToMinutes(lunchStart))) / 60).toFixed(1)}h
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>HORAS / MÊS</Text>
              <Text style={styles.summaryValue}>{monthlyWorkHours}h</Text>
            </View>
          </View>

          {/* Save Work Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: userThemeColor }]}
            onPress={handleSaveWorkSchedule}
            disabled={savingWork}
          >
            {savingWork ? (
              <ActivityIndicator color="#020617" />
            ) : (
              <Text style={styles.saveButtonText}>Salvar Jornada de Trabalho</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* SECTION 3: FINANCIAL SETTINGS */}
      {activeSection === "financial" && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Configuração Financeira</Text>
          <Text style={styles.cardDescription}>
            Escolha se prefere definir seu salário mensal ou o valor da sua hora. Calculamos exatamente quanto você ganha teoricamente enquanto usa o banheiro durante seu expediente.
          </Text>

          {/* Financial Mode Switcher */}
          <View style={styles.financialModeRow}>
            <TouchableOpacity
              style={[
                styles.financialModeBtn,
                financialMode === "salary" && [
                  styles.financialModeBtnActive,
                  { borderColor: userThemeColor, backgroundColor: `${userThemeColor}15` },
                ],
              ]}
              onPress={() => setFinancialMode("salary")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 16 }}>💵</Text>
              <Text
                style={[
                  styles.financialModeBtnText,
                  financialMode === "salary" && { color: userThemeColor, fontWeight: "800" },
                ]}
              >
                Salário Mensal
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.financialModeBtn,
                financialMode === "hourly" && [
                  styles.financialModeBtnActive,
                  { borderColor: userThemeColor, backgroundColor: `${userThemeColor}15` },
                ],
              ]}
              onPress={() => setFinancialMode("hourly")}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 16 }}>⏱️</Text>
              <Text
                style={[
                  styles.financialModeBtnText,
                  financialMode === "hourly" && { color: userThemeColor, fontWeight: "800" },
                ]}
              >
                Valor da Hora
              </Text>
            </TouchableOpacity>
          </View>

          {/* Input Based on Selected Mode */}
          {financialMode === "salary" ? (
            <View>
              <Text style={styles.inputLabel}>Salário Mensal Bruto / Líquido (R$)</Text>
              <View style={styles.inputRow}>
                <View style={styles.currencyPrefix}>
                  <Text style={styles.currencyText}>R$</Text>
                </View>
                <TextInput
                  style={styles.salaryInput}
                  value={salaryInput}
                  onChangeText={setSalaryInput}
                  keyboardType="numeric"
                  placeholder="3000,00"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>
          ) : (
            <View>
              <Text style={styles.inputLabel}>Valor da Sua Hora de Trabalho (R$/hora)</Text>
              <View style={styles.inputRow}>
                <View style={styles.currencyPrefix}>
                  <Text style={styles.currencyText}>R$</Text>
                </View>
                <TextInput
                  style={styles.salaryInput}
                  value={hourlyInput}
                  onChangeText={setHourlyInput}
                  keyboardType="numeric"
                  placeholder="25,00"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>
          )}

          {/* Real-time Earnings Simulation Card */}
          <View style={styles.earningsSimulationCard}>
            <Text style={styles.earningsSimTitle}>Simulador de Ganhos no Trono 🚽</Text>
            <Text style={styles.earningsSimSubtitle}>
              Valor que você ganha teoricamente da firma enquanto usa o banheiro.
            </Text>

            <View style={styles.earningsGrid}>
              <View style={styles.earningsGridItem}>
                <Text style={styles.earningsGridLabel}>POR HORA</Text>
                <Text style={styles.earningsGridValue}>
                  R$ {effectiveCalculations.hourly.toFixed(2).replace(".", ",")}
                </Text>
              </View>

              <View style={styles.earningsGridItem}>
                <Text style={styles.earningsGridLabel}>POR MINUTO</Text>
                <Text style={[styles.earningsGridValue, { color: "#10b981" }]}>
                  R$ {effectiveCalculations.perMinute.toFixed(2).replace(".", ",")}
                </Text>
              </View>

              <View style={styles.earningsGridItem}>
                <Text style={styles.earningsGridLabel}>SESSÃO 10 MIN</Text>
                <Text style={styles.earningsGridValue}>
                  R$ {(effectiveCalculations.perMinute * 10).toFixed(2).replace(".", ",")}
                </Text>
              </View>

              <View style={styles.earningsGridItem}>
                <Text style={styles.earningsGridLabel}>SESSÃO 15 MIN</Text>
                <Text style={styles.earningsGridValue}>
                  R$ {(effectiveCalculations.perMinute * 15).toFixed(2).replace(".", ",")}
                </Text>
              </View>
            </View>

            <Text style={styles.earningsSimNote}>
              * Valor que você ganha teoricamente enquanto usa o banheiro, calculado proporcionalmente com base em {monthlyWorkHours} horas mensais configuradas na sua jornada.
            </Text>
          </View>

          {/* Save Financials Button */}
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: userThemeColor }]}
            onPress={handleSaveFinancials}
            disabled={savingFinancial}
          >
            {savingFinancial ? (
              <ActivityIndicator color="#020617" />
            ) : (
              <Text style={styles.saveButtonText}>Salvar Parâmetros Financeiros</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* SECTION 4: SECURITY, PRIVACY & ACCOUNT DELETION */}
      {activeSection === "security" && (
        <View style={styles.card}>
          <View style={styles.complianceBadge}>
            <Text style={styles.complianceBadgeText}>🛡️ GOOGLE PLAY & LGPD COMPLIANCE</Text>
          </View>

          <Text style={styles.cardTitle}>Segurança & Exclusão de Conta</Text>
          <Text style={styles.cardDescription}>
            Gerencie a proteção da sua conta, consulte o tratamento de dados e solicite a exclusão definitiva ou parcial conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
          </Text>

          {/* Account Details Box */}
          <View style={styles.accountInfoBox}>
            <View style={styles.accountInfoRow}>
              <Text style={styles.accountInfoLabel}>E-mail Cadastrado:</Text>
              <Text style={styles.accountInfoValue}>{user.email}</Text>
            </View>
            <View style={styles.accountInfoRow}>
              <Text style={styles.accountInfoLabel}>ID do Usuário:</Text>
              <Text style={styles.accountInfoValue} numberOfLines={1}>
                {user.uid}
              </Text>
            </View>
            <View style={styles.accountInfoRow}>
              <Text style={styles.accountInfoLabel}>Termos de Uso:</Text>
              <Text style={[styles.accountInfoValue, { color: "#4ade80" }]}>
                {user.termsAccepted ? "Aceito" : "Pendente"}
              </Text>
            </View>
          </View>

          {/* Notificações de Pontuação */}
          <View style={styles.changePasswordCard}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={[styles.changePasswordHeader, { flex: 1, marginBottom: 0 }]}>
                <Text style={styles.changePasswordTitle}>🔔 Notificações de Pontuação</Text>
                <Text style={styles.changePasswordDesc}>
                  {scoreNotifEnabled
                    ? "Ativado: os outros usuários são avisados quando você pontua e você recebe aviso quando eles pontuam."
                    : "Desativado: ninguém é avisado quando você pontua e você não recebe avisos quando os outros pontuam."}
                </Text>
              </View>
              <Switch
                value={scoreNotifEnabled}
                onValueChange={handleToggleScoreNotif}
                disabled={savingScoreNotif}
                trackColor={{ false: "#334155", true: userThemeColor }}
                thumbColor={scoreNotifEnabled ? "#f8fafc" : "#94a3b8"}
                ios_backgroundColor="#334155"
              />
            </View>
          </View>

          {/* Download dos Dados Pessoais (CSV) */}
          <View style={styles.changePasswordCard}>
            <View style={styles.changePasswordHeader}>
              <Text style={styles.changePasswordTitle}>📥 Baixar Meus Dados</Text>
              <Text style={styles.changePasswordDesc}>
                Exporte em CSV seus dados de perfil, suas pontuações e o histórico de sessões. Salve em Arquivos, Drive ou envie por e-mail e use como quiser.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.changePasswordButton, { backgroundColor: userThemeColor }]}
              onPress={handleExportData}
              disabled={exportingData}
              activeOpacity={0.85}
            >
              {exportingData ? (
                <ActivityIndicator color="#020617" />
              ) : (
                <Text style={styles.changePasswordButtonText}>Baixar Dados (CSV)</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Troca de Senha Autenticada */}
          <View style={styles.changePasswordCard}>
            <View style={styles.changePasswordHeader}>
              <Text style={styles.changePasswordTitle}>🔐 Alteração de Senha de Acesso</Text>
              <Text style={styles.changePasswordDesc}>
                Mantenha sua conta protegida. Você pode alterar sua senha a qualquer momento com validação imediata ou receber um link de redefinição por e-mail.
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.changePasswordButton, { backgroundColor: userThemeColor }]}
              onPress={() => setChangePasswordModalVisible(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.changePasswordButtonText}>Alterar Senha Agora</Text>
            </TouchableOpacity>
          </View>

          {/* Exclusão Parcial de Dados (conforme política oficial) */}
          <View style={styles.partialDeletionCard}>
            <Text style={styles.partialDeletionTitle}>⚙️ Exclusão Parcial de Dados</Text>
            <Text style={styles.partialDeletionText}>
              Você pode remover sessões antigas ou corrigir seus registros sem precisar fechar sua conta. Para gerenciar ou excluir registros específicos do histórico, acesse o painel de histórico.
            </Text>
            {onNavigateToAnalytics && (
              <TouchableOpacity
                style={styles.partialActionBtn}
                onPress={onNavigateToAnalytics}
              >
                <Text style={styles.partialActionBtnText}>Gerenciar Histórico de Sessões 📜</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Política Oficial Link */}
          <TouchableOpacity
            style={styles.policyLinkButton}
            onPress={() =>
              Linking.openURL("https://froeder.github.io/privadin-exclusao.html").catch(() => {
                Alert.alert(
                  "Link da Política",
                  "Acesse https://froeder.github.io/privadin-exclusao.html no seu navegador."
                );
              })
            }
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.policyLinkTitle}>📄 Página Oficial de Exclusão de Dados</Text>
              <Text style={styles.policyLinkSubtitle}>froeder.github.io/privadin-exclusao.html</Text>
            </View>
            <Text style={styles.policyLinkArrow}>↗</Text>
          </TouchableOpacity>

          {/* DPO / Contact info */}
          <View style={styles.dpoContactBox}>
            <Text style={styles.dpoContactTitle}>📧 Canal do Encarregado de Dados (DPO)</Text>
            <Text style={styles.dpoContactText}>
              Dúvidas ou solicitações manuais:{" "}
              <Text
                style={{ color: "#38bdf8", textDecorationLine: "underline" }}
                onPress={() => Linking.openURL("mailto:froeder3@gmail.com")}
              >
                froeder3@gmail.com
              </Text>
            </Text>
          </View>

          {/* ZONA DE PERIGO: Exclusão Total da Conta */}
          <View style={styles.dangerZoneCard}>
            <View style={styles.dangerZoneHeader}>
              <Text style={styles.dangerZoneTitle}>⚠️ Zona de Perigo: Exclusão Permanente</Text>
            </View>
            <Text style={styles.dangerZoneText}>
              A exclusão total da conta é irreversível. Todos os dados serão permanentemente deletados: perfil, sessões, pontos, saldo de PoopCoins e postagens no Cuiter. Caso deseje utilizar o PrivadIn futuramente, você precisará realizar um novo cadastro.
            </Text>

            <TouchableOpacity
              style={styles.deleteAccountButton}
              onPress={() => {
                setDeletePassword("");
                setDeleteConfirmText("");
                setDeleteModalVisible(true);
              }}
            >
              <Text style={styles.deleteAccountButtonText}>
                🗑️ Excluir Minha Conta e Meus Dados
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Career Stats Grid Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Estatísticas da Carreira</Text>
        <View style={styles.statsGrid}>
          <View style={styles.gridItem}>
            <Text style={styles.gridValue}>{user.totalPoints || 0}</Text>
            <Text style={styles.gridLabel}>Pontos Totais</Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridValue}>{user.currentDailyStreak || 0} 🔥</Text>
            <Text style={styles.gridLabel}>Dias Seguidos</Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridValue}>{user.poopcoinBalance || 0} 🪙</Text>
            <Text style={styles.gridLabel}>Poopcoins</Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridValue}>R$ {userHourlyRate.toFixed(2)}</Text>
            <Text style={styles.gridLabel}>Por Hora</Text>
          </View>
        </View>

        {onOpenYearInReview && (
          <TouchableOpacity
            style={[styles.analyticsButton, { borderColor: "rgba(234, 179, 8, 0.6)" }]}
            onPress={onOpenYearInReview}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Sparkles size={16} color="#eab308" />
              <Text style={{ color: "#f8fafc", fontSize: 12, fontWeight: "800" }}>
                Ver Retrospectiva {new Date().getFullYear()}
              </Text>
            </View>
            <Text style={{ color: "#eab308", fontSize: 14, fontWeight: "900" }}>›</Text>
          </TouchableOpacity>
        )}

        {onNavigateToAnalytics && (
          <TouchableOpacity
            style={styles.analyticsButton}
            onPress={onNavigateToAnalytics}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 16 }}>📊</Text>
              <Text style={{ color: "#f8fafc", fontSize: 12, fontWeight: "800" }}>
                Ver Analytics Completo & Gráficos
              </Text>
            </View>
            <Text style={{ color: userThemeColor, fontSize: 14, fontWeight: "900" }}>›</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 🎒 ITENS COMPRADOS / INVENTÁRIO */}
      {(activeSection === "profile" || activeSection === "inventory") && (
        <View style={styles.card}>
        <View style={styles.inventoryHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.inventoryTitleRow}>
              <Text style={{ fontSize: 18 }}>🎒</Text>
              <Text style={styles.cardTitle}>Itens Adquiridos</Text>
              <View style={[styles.inventoryCountBadge, { borderColor: `${userThemeColor}60` }]}>
                <Text style={[styles.inventoryCountBadgeText, { color: userThemeColor }]}>
                  {ownedItems.length} {ownedItems.length === 1 ? "item" : "itens"}
                </Text>
              </View>
            </View>
            <Text style={styles.cardDescription}>
              Seus títulos nobiliárquicos, emblemas de perfil e vantagens compradas na loja.
            </Text>
          </View>
          {onNavigateToPoopcoins && (
            <TouchableOpacity
              style={styles.inventoryShopLink}
              onPress={onNavigateToPoopcoins}
              activeOpacity={0.7}
            >
              <Text style={[styles.inventoryShopLinkText, { color: userThemeColor }]}>
                Loja ›
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {ownedItems.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.inventoryFiltersScroll}
          >
            {[
              { key: "all", label: "✨ Todos", count: ownedItems.length },
              { key: "title", label: "👑 Títulos", count: ownedItems.filter((i) => i.category === "title").length },
              { key: "badge", label: "🥇 Emblemas", count: ownedItems.filter((i) => i.category === "badge").length },
              { key: "perk", label: "☕ Vantagens", count: ownedItems.filter((i) => i.category === "perk").length },
            ].map((f) => (
              <TouchableOpacity
                key={f.key}
                style={[
                  styles.inventoryFilterPill,
                  inventoryCategory === f.key && [
                    styles.inventoryFilterPillActive,
                    { borderColor: userThemeColor, backgroundColor: `${userThemeColor}15` },
                  ],
                ]}
                onPress={() => setInventoryCategory(f.key as any)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.inventoryFilterPillText,
                    inventoryCategory === f.key && { color: userThemeColor, fontWeight: "800" },
                  ]}
                >
                  {f.label} ({f.count})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {filteredOwnedItems.length === 0 ? (
          <View style={styles.inventoryEmptyState}>
            <Text style={styles.inventoryEmptyEmoji}>
              {ownedItems.length === 0 ? "🛍️" : "🔍"}
            </Text>
            <Text style={styles.inventoryEmptyTitle}>
              {ownedItems.length === 0
                ? "Nenhum item comprado ainda"
                : "Nenhum item nesta categoria"}
            </Text>
            <Text style={styles.inventoryEmptyDesc}>
              {ownedItems.length === 0
                ? "Visite a Loja de Poopcoins para desbloquear títulos exclusivos, medalhas para seu avatar e privilégios da firma!"
                : "Você ainda não adquiriu nenhum item desta categoria na loja."}
            </Text>
            {onNavigateToPoopcoins && (
              <TouchableOpacity
                style={[styles.inventoryExploreBtn, { backgroundColor: userThemeColor }]}
                onPress={onNavigateToPoopcoins}
                activeOpacity={0.8}
              >
                <Text style={styles.inventoryExploreBtnText}>
                  Explorar Loja de Poopcoins 🛍️
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.inventoryItemsList}>
            {filteredOwnedItems.map((item) => {
              const rarityStyle = getRarityBadgeStyle(item.rarity);
              const isEquipped =
                item.category === "title"
                  ? user.equippedTitle === item.name
                  : item.category === "badge"
                  ? user.equippedBadge === item.icon
                  : false;
              const isBusy = equippingItemId === item.id;

              return (
                <View key={item.id} style={styles.inventoryItemCard}>
                  <View style={styles.inventoryItemTop}>
                    <View
                      style={[
                        styles.inventoryItemIconBox,
                        { borderColor: rarityStyle.border, backgroundColor: rarityStyle.bg },
                      ]}
                    >
                      <Text style={styles.inventoryItemIcon}>{item.icon}</Text>
                    </View>

                    <View style={styles.inventoryItemMeta}>
                      <View style={styles.inventoryItemHeaderRow}>
                        <Text style={styles.inventoryItemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <View
                          style={[
                            styles.inventoryRarityBadge,
                            { borderColor: rarityStyle.border, backgroundColor: rarityStyle.bg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.inventoryRarityBadgeText,
                              { color: rarityStyle.text },
                            ]}
                          >
                            {item.rarity.toUpperCase()}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.inventoryItemCategoryLabel}>
                        {item.category === "title"
                          ? "👑 Título de Honra"
                          : item.category === "badge"
                          ? "🥇 Emblema de Avatar"
                          : "☕ Privilégio Corporativo"}
                      </Text>

                      <Text style={styles.inventoryItemDescription}>
                        {item.description}
                      </Text>

                      {item.perkEffect && (
                        <View style={styles.inventoryPerkBox}>
                          <Text style={styles.inventoryPerkText}>
                            ⚡ Efeito: {item.perkEffect}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.inventoryItemActions}>
                    {item.category === "perk" ? (
                      <View style={styles.inventoryPerkActiveBadge}>
                        <Text style={styles.inventoryPerkActiveText}>
                          ✓ Vantagem Adquirida & Ativa
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={[
                          styles.inventoryEquipBtn,
                          isEquipped && styles.inventoryEquipBtnActive,
                        ]}
                        onPress={() => handleToggleEquipItem(item)}
                        disabled={isBusy}
                        activeOpacity={0.8}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color="#f8fafc" />
                        ) : (
                          <Text
                            style={[
                              styles.inventoryEquipBtnText,
                              isEquipped && styles.inventoryEquipBtnTextActive,
                            ]}
                          >
                            {isEquipped
                              ? item.category === "title"
                                ? "✓ Título em Uso (Toque p/ Remover)"
                                : "✓ No Avatar (Toque p/ Remover)"
                              : item.category === "title"
                              ? "👑 Equipar Título"
                              : "🥇 Usar no Avatar"}
                          </Text>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
      )}

      {/* Poopcoin Wallet Card */}
      <PoopcoinWalletCard
        user={user}
        onOpenTransfer={() => setTransferModalVisible(true)}
        onViewLedger={onNavigateToPoopcoins}
      />

      <InviteFriendsCard />

      {/* App Info & Logout */}
      <View style={styles.footerSection}>
        <Text style={styles.versionText}>PrivadIn Mobile {getAppDisplayVersion()} • Expo EAS</Text>

        <TouchableOpacity
          style={styles.checkForUpdatesButton}
          onPress={handleCheckUpdates}
          disabled={checkingUpdate}
          activeOpacity={0.7}
        >
          {checkingUpdate ? (
            <ActivityIndicator size="small" color="#38bdf8" />
          ) : (
            <Text style={styles.checkForUpdatesButtonText}>🔄 Buscar Atualizações</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.manageAccountButton}
          onPress={() => setActiveSection("security")}
          activeOpacity={0.7}
        >
          <Text style={styles.manageAccountButtonText}>
            🛡️ Segurança, Privacidade & Exclusão de Conta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <Text style={styles.logoutText}>Encerrar Sessão</Text>
        </TouchableOpacity>
      </View>

      {/* Public Profile Modal Preview */}
      <UserProfileModal
        visible={publicProfileModalVisible}
        userId={user.uid}
        currentUserId={user.uid}
        onClose={() => setPublicProfileModalVisible(false)}
      />

      {/* Transfer Modal */}
      <TransferPoopcoinsModal
        visible={transferModalVisible}
        currentUser={user}
        onClose={() => setTransferModalVisible(false)}
        onSuccess={onRefreshUser}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={changePasswordModalVisible}
        onClose={() => setChangePasswordModalVisible(false)}
        userEmail={user.email}
        themeColor={userThemeColor}
      />

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE CONTA */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!isDeletingAccount) setDeleteModalVisible(false); }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={[styles.modalContainer, { borderColor: "rgba(239, 68, 68, 0.4)" }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: "#ef4444" }]}>
                  ⚠️ Excluir Conta Definitivamente
                </Text>
                <Text style={styles.modalSubtitle}>
                  Esta ação é permanente e irreversível.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => !isDeletingAccount && setDeleteModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Text style={styles.modalCloseBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <View style={styles.deleteWarningBox}>
                <Text style={styles.deleteWarningText}>
                  Todos os seguintes dados serão excluídos permanentemente:
                </Text>
                <Text style={styles.deleteWarningBullet}>• Seu perfil ({user.name || user.email})</Text>
                <Text style={styles.deleteWarningBullet}>• Todos os registros de sessões e pontos</Text>
                <Text style={styles.deleteWarningBullet}>• Postagens e reações no Cuiter</Text>
                <Text style={styles.deleteWarningBullet}>• Participação e vínculos em grupos/ligas</Text>
                <Text style={styles.deleteWarningBullet}>• Login no Firebase Authentication</Text>
              </View>

              {/* Password confirmation */}
              <Text style={[styles.inputLabel, { marginTop: 12 }]}>
                Confirme sua senha de acesso:
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="Sua senha atual"
                placeholderTextColor="#64748b"
                secureTextEntry
                value={deletePassword}
                onChangeText={setDeletePassword}
              />

              {/* Confirmation text input */}
              <Text style={[styles.inputLabel, { marginTop: 14 }]}>
                Para confirmar, digite <Text style={{ color: "#ef4444", fontWeight: "900" }}>EXCLUIR</Text> abaixo:
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    borderColor:
                      deleteConfirmText.trim().toUpperCase() === "EXCLUIR" ? "#ef4444" : "#334155",
                  },
                ]}
                placeholder="Digite EXCLUIR"
                placeholderTextColor="#64748b"
                value={deleteConfirmText}
                onChangeText={setDeleteConfirmText}
                autoCapitalize="characters"
              />
            </ScrollView>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeleteModalVisible(false)}
                disabled={isDeletingAccount}
              >
                <Text style={styles.modalCancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalConfirmDeleteBtn,
                  (deleteConfirmText.trim().toUpperCase() !== "EXCLUIR" || isDeletingAccount) && {
                    opacity: 0.5,
                  },
                ]}
                onPress={handleDeleteAccount}
                disabled={
                  deleteConfirmText.trim().toUpperCase() !== "EXCLUIR" || isDeletingAccount
                }
              >
                {isDeletingAccount ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalConfirmDeleteBtnText}>Excluir Tudo</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: "#020617",
    flexGrow: 1,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 6,
  },
  userName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#f8fafc",
    marginTop: 10,
  },
  userEmail: {
    fontSize: 13,
    color: "#94a3b8",
    marginTop: 2,
  },
  profileTitleBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 8,
  },
  profileTitleText: {
    fontSize: 12,
    fontWeight: "800",
  },
  publicProfileButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 12,
  },
  publicProfileButtonText: {
    fontSize: 12,
    fontWeight: "800",
  },
  sectionTabsScroll: {
    marginBottom: 16,
  },
  sectionTabs: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: "#1e293b",
    gap: 4,
  },
  sectionTabButton: {
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  sectionTabButtonActive: {
    backgroundColor: "#1e293b",
  },
  sectionTabText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 13,
    color: "#94a3b8",
    marginBottom: 16,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#cbd5e1",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "600",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  avatarPresetItem: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarPresetSelected: {
    borderWidth: 2,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  customAvatarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1e293b",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#334155",
  },
  customAvatarHint: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  customAvatarInput: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#475569",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    color: "#f8fafc",
    fontSize: 16,
    width: 60,
    textAlign: "center",
  },
  themePaletteRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
    marginTop: 4,
  },
  themeColorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  themeColorSelected: {
    borderWidth: 3,
    borderColor: "#ffffff",
    transform: [{ scale: 1.1 }],
  },
  themeCheckmark: {
    color: "#020617",
    fontSize: 16,
    fontWeight: "900",
  },
  presetsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  presetChipSelected: {
    borderWidth: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  presetChipText: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "700",
  },
  timeInputsRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeInputCol: {
    flex: 1,
  },
  timeTextInput: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  timezoneList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  timezoneChip: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  timezoneChipSelected: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  timezoneChipText: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  scheduleSummaryBox: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    borderRadius: 12,
    padding: 12,
    marginVertical: 14,
    borderWidth: 1,
    borderColor: "#334155",
    alignItems: "center",
    justifyContent: "space-around",
  },
  summaryItem: {
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 10,
    color: "#94a3b8",
    fontWeight: "700",
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: "900",
    color: "#f8fafc",
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#334155",
  },
  financialModeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  financialModeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingVertical: 12,
  },
  financialModeBtnActive: {
    borderWidth: 1.5,
  },
  financialModeBtnText: {
    color: "#94a3b8",
    fontSize: 13,
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  currencyPrefix: {
    backgroundColor: "#1e293b",
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
    borderRightWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: "center",
  },
  currencyText: {
    color: "#94a3b8",
    fontWeight: "700",
    fontSize: 16,
  },
  salaryInput: {
    flex: 1,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "700",
  },
  earningsSimulationCard: {
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  earningsSimTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 2,
  },
  earningsSimSubtitle: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 10,
    lineHeight: 15,
  },
  earningsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  earningsGridItem: {
    width: "48%",
    backgroundColor: "#0f172a",
    borderRadius: 10,
    padding: 10,
  },
  earningsGridLabel: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "700",
  },
  earningsGridValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#f8fafc",
    marginTop: 2,
  },
  earningsSimNote: {
    fontSize: 10,
    color: "#64748b",
    marginTop: 8,
    fontStyle: "italic",
  },
  saveButton: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  saveButtonText: {
    color: "#020617",
    fontWeight: "800",
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridItem: {
    width: "47%",
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  gridValue: {
    fontSize: 18,
    fontWeight: "800",
    color: "#f8fafc",
  },
  gridLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
    fontWeight: "600",
  },
  analyticsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1e293b",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
  },
  footerSection: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  versionText: {
    color: "#64748b",
    fontSize: 12,
    marginBottom: 12,
  },
  checkForUpdatesButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(56, 189, 248, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 14,
    minWidth: 190,
    gap: 8,
  },
  checkForUpdatesButtonText: {
    color: "#38bdf8",
    fontSize: 13,
    fontWeight: "700",
  },
  logoutButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    backgroundColor: "rgba(239, 68, 68, 0.08)",
  },
  logoutText: {
    color: "#f87171",
    fontWeight: "700",
    fontSize: 14,
  },
  adminAccessCard: {
    width: "100%",
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: "#eab308",
    shadowColor: "#eab308",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  adminAccessHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  adminBadgePill: {
    backgroundColor: "#eab30822",
    borderWidth: 1,
    borderColor: "#eab308",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  adminBadgePillText: {
    color: "#eab308",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  adminAccessArrow: {
    color: "#eab308",
    fontSize: 12,
    fontWeight: "bold",
  },
  adminAccessTitle: {
    color: "#f8fafc",
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 4,
  },
  adminAccessDesc: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 16,
  },

  // Security & Compliance Section Styles
  complianceBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 10,
  },
  complianceBadgeText: {
    color: "#34d399",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  accountInfoBox: {
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    gap: 8,
  },
  accountInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  accountInfoLabel: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  accountInfoValue: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "800",
    maxWidth: "60%",
  },
  partialDeletionCard: {
    backgroundColor: "#1e293b",
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
    borderLeftWidth: 3,
    borderLeftColor: "#38bdf8",
  },
  partialDeletionTitle: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 4,
  },
  partialDeletionText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 10,
  },
  partialActionBtn: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  partialActionBtnText: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "800",
  },
  policyLinkButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },
  policyLinkTitle: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "800",
  },
  policyLinkSubtitle: {
    color: "#64748b",
    fontSize: 11,
    marginTop: 2,
  },
  policyLinkArrow: {
    color: "#eab308",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
  },
  dpoContactBox: {
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  dpoContactTitle: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
  },
  dpoContactText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 16,
  },
  dangerZoneCard: {
    backgroundColor: "rgba(239, 68, 68, 0.06)",
    borderWidth: 1.5,
    borderColor: "rgba(239, 68, 68, 0.4)",
    borderRadius: 16,
    padding: 16,
    marginTop: 20,
  },
  dangerZoneHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  dangerZoneTitle: {
    color: "#f87171",
    fontSize: 14,
    fontWeight: "900",
  },
  dangerZoneText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 14,
  },
  deleteAccountButton: {
    backgroundColor: "#dc2626",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#dc2626",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  deleteAccountButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
  },
  manageAccountButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    marginBottom: 12,
  },
  manageAccountButtonText: {
    color: "#38bdf8",
    fontWeight: "700",
    fontSize: 12,
  },

  // Modal Styles for Account Deletion
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContainer: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#0b1329",
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "900",
  },
  modalSubtitle: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
  },
  modalCloseBtnText: {
    color: "#94a3b8",
    fontSize: 16,
    fontWeight: "bold",
  },
  deleteWarningBox: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  deleteWarningText: {
    color: "#f87171",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 6,
  },
  deleteWarningBullet: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 18,
  },
  modalActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    alignItems: "center",
  },
  modalCancelBtnText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
  modalConfirmDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#dc2626",
    alignItems: "center",
  },
  modalConfirmDeleteBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
  },
  copyIdPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  copyIdPillText: {
    fontSize: 11,
    color: "#cbd5e1",
    fontWeight: "700",
  },
  preferencesDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: 18,
  },
  subSectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 4,
  },
  prefButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 6,
  },
  prefButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
  },
  prefButtonActive: {
    borderWidth: 1.5,
  },
  prefButtonText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  inputSubHint: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 10,
    lineHeight: 16,
  },
  changePasswordCard: {
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginTop: 12,
  },
  changePasswordHeader: {
    marginBottom: 12,
  },
  changePasswordTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 4,
  },
  changePasswordDesc: {
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 16,
  },
  changePasswordButton: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  changePasswordButtonText: {
    color: "#020617",
    fontSize: 13,
    fontWeight: "900",
  },
  envBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignSelf: "center",
  },
  envBadgeDev: {
    backgroundColor: "rgba(251, 191, 36, 0.08)",
    borderColor: "rgba(251, 191, 36, 0.35)",
  },
  envBadgeProd: {
    backgroundColor: "rgba(74, 222, 128, 0.08)",
    borderColor: "rgba(74, 222, 128, 0.35)",
  },
  envBadgeDot: {
    fontSize: 16,
  },
  envBadgeLabel: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  envBadgeDb: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "500",
    marginTop: 1,
  },
  // Photo picker styles
  photoPickerRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  photoPickBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  photoPickIcon: {
    fontSize: 28,
  },
  photoPickLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "700",
  },
  photoPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 10,
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
  },
  photoPreviewActions: {
    flex: 1,
    gap: 8,
  },
  photoActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(30, 41, 59, 0.8)",
    borderWidth: 1,
  },
  photoActionIcon: {
    fontSize: 14,
  },
  photoActionText: {
    fontSize: 12,
    fontWeight: "700",
  },
  avatarPhotoSeparator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 10,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  separatorText: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "600",
  },
  uploadOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(2, 6, 23, 0.75)",
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    zIndex: 10,
  },
  uploadOverlayText: {
    fontSize: 13,
    fontWeight: "700",
  },
  // Inventory styles
  inventoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  inventoryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inventoryCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  inventoryCountBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  inventoryShopLink: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "#1e293b",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  inventoryShopLinkText: {
    fontSize: 12,
    fontWeight: "800",
  },
  inventoryFiltersScroll: {
    marginBottom: 14,
  },
  inventoryFilterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#1e293b",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  inventoryFilterPillActive: {
    borderWidth: 1,
  },
  inventoryFilterPillText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  inventoryEmptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: "#0f172a",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e293b",
    borderStyle: "dashed",
  },
  inventoryEmptyEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  inventoryEmptyTitle: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4,
  },
  inventoryEmptyDesc: {
    color: "#94a3b8",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 17,
    marginBottom: 16,
    maxWidth: 300,
  },
  inventoryExploreBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  inventoryExploreBtnText: {
    color: "#020617",
    fontSize: 13,
    fontWeight: "900",
  },
  inventoryItemsList: {
    gap: 10,
  },
  inventoryItemCard: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 14,
  },
  inventoryItemTop: {
    flexDirection: "row",
    gap: 12,
  },
  inventoryItemIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  inventoryItemIcon: {
    fontSize: 22,
  },
  inventoryItemMeta: {
    flex: 1,
  },
  inventoryItemHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  inventoryItemName: {
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "800",
    flex: 1,
  },
  inventoryRarityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    marginLeft: 6,
  },
  inventoryRarityBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  inventoryItemCategoryLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 2,
  },
  inventoryItemDescription: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  inventoryPerkBox: {
    backgroundColor: "rgba(234, 179, 8, 0.1)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
    alignSelf: "flex-start",
  },
  inventoryPerkText: {
    color: "#facc15",
    fontSize: 11,
    fontWeight: "700",
  },
  inventoryItemActions: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    alignItems: "flex-end",
  },
  inventoryPerkActiveBadge: {
    backgroundColor: "rgba(234, 179, 8, 0.12)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.3)",
  },
  inventoryPerkActiveText: {
    color: "#eab308",
    fontSize: 11,
    fontWeight: "800",
  },
  inventoryEquipBtn: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  inventoryEquipBtnActive: {
    backgroundColor: "rgba(34, 197, 94, 0.15)",
    borderColor: "#22c55e",
  },
  inventoryEquipBtnText: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "700",
  },
  inventoryEquipBtnTextActive: {
    color: "#4ade80",
    fontWeight: "900",
  },
  // Champion Hero Card Styles
  championHeroCard: {
    width: "100%",
    backgroundColor: "rgba(234, 179, 8, 0.12)",
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: "rgba(234, 179, 8, 0.45)",
  },
  championHeroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  championHeroBadge: {
    backgroundColor: "#eab308",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  championHeroBadgeText: {
    color: "#0f172a",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  championHeroCountPill: {
    backgroundColor: "rgba(234, 179, 8, 0.22)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.4)",
  },
  championHeroCountText: {
    color: "#facc15",
    fontSize: 11,
    fontWeight: "800",
  },
  championHeroTitle: {
    color: "#fef08a",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 21,
    marginBottom: 10,
  },
  championHeroTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  championHeroTagPill: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.35)",
  },
  championHeroTagPillText: {
    color: "#fde047",
    fontSize: 11,
    fontWeight: "800",
  },
  championAspirantCard: {
    width: "100%",
    backgroundColor: "rgba(30, 41, 59, 0.6)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "rgba(100, 116, 139, 0.3)",
  },
  championAspirantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  championAspirantText: {
    color: "#94a3b8",
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
});
