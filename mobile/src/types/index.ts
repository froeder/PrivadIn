export interface WorkSchedule {
  horarioInicioExpediente?: string;
  horarioFimExpediente?: string;
  horarioInicioAlmoco?: string;
  horarioFimAlmoco?: string;
  timezone?: string;
}

export interface AppUser {
  uid: string;
  name: string;
  nickname?: string;
  email: string;
  avatar?: string;
  bio?: string;
  role?: "player" | "admin";
  isActive?: boolean;
  totalPoints?: number;
  weeklyPoints?: number;
  currentDailyStreak?: number;
  currentWeeklyStreak?: number;
  bestStreak?: number;
  salary?: number;
  hourlyRate?: number;
  poopcoinBalance?: number;
  /** Parte do saldo vinda de convite: só pode ser gasta no Cuiter/Loja */
  poopcoinLockedBalance?: number;
  bathroomDurationMinutes?: number;
  termsAccepted?: boolean;
  acceptedTermsVersion?: number;
  ownedGroupId?: string | null;
  workSchedule?: WorkSchedule;
  equippedTitle?: string;
  equippedBadge?: string;
  themeColor?: string;
  unlockedItems?: string[];
  wonEditions?: number[];
  createdAt?: any;
  firstLogAt?: any;
  lastLogAt?: any;
  cooldownUntil?: any;
}

export interface BonusTimeRange {
  start: string; // HH:MM
  end: string; // HH:MM
  points: number;
}

export interface PoopLocation {
  latitude: number;
  longitude: number;
  accuracy: number | null;
}

export interface AppSettings {
  cooldownMinutes: number;
  pointsPerLog?: number;
  poopcoinsPerLog?: number;
  cuiterPostCost?: number;
  edition?: number;
  overallRankingVisible?: boolean;
  termsOfUseText?: string;
  termsOfUseVersion?: number;
  competitionAnnouncement?: string;
  bonusTimeRanges?: BonusTimeRange[];
  poopcoinsPerLogUpdatedAt?: any;
}

export interface PoopLog {
  id?: string;
  userId: string;
  userName: string;
  durationSeconds: number;
  earnedAmount?: number;
  points?: number;
  poopcoinsEarned?: number;
  poopcoinTransactionHash?: string | null;
  createdAt: any;
  note?: string;
  isWeeklyActive?: boolean;
  competitionEdition?: number;
  location?: PoopLocation | null;
}

export interface RankingGroup {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  memberIds: string[];
  memberCount: number;
  edition: number;
  createdAt: any;
  updatedAt?: any;
  deletedAt?: any;
  deletedBy?: string | null;
}

export interface EditionCompetitor {
  uid: string;
  name: string;
  nickname?: string;
  avatar?: string;
  themeColor?: string;
  points: number;
  rank: number;
  isWinner: boolean;
}

export interface EditionRecord {
  id: string;
  edition: number;
  romanEdition: string;
  title: string;
  endedAt: any;
  resetByUid?: string;
  resetByName?: string;
  totalCompetitors: number;
  totalPoints: number;
  maxPoints: number;
  winnerUids: string[];
  winnerNames: string[];
  winners: Array<{
    uid: string;
    name: string;
    nickname?: string;
    avatar?: string;
    themeColor?: string;
    points: number;
  }>;
  competitors: EditionCompetitor[];
  createdAt: any;
  isHistoricalFallback?: boolean;
}


export type PoopcoinTransactionType =
  | "mint_log"
  | "legacy_mint"
  | "transfer"
  | "cuiter_spend"
  | "admin_adjustment"
  | "reversal"
  | "referral_bonus";

export type PoopcoinTransactionStatus = "active" | "reversed";

export interface PoopcoinTransactionEntry {
  userId: string;
  delta: number;
}

export interface PoopcoinTransaction {
  id: string;
  hash: string;
  previousHash: string;
  sequence: number;
  createdAt: any;
  type: PoopcoinTransactionType;
  entries: PoopcoinTransactionEntry[];
  affectedUserIds: string[];
  lockedAmount?: number;
  fromUserId?: string | null;
  toUserId?: string | null;
  amount: number;
  createdBy: string;
  createdByRole?: string;
  status: PoopcoinTransactionStatus;
  reversesTransactionHash?: string | null;
  reversedByTransactionHash?: string | null;
  linkedLogId?: string | null;
  linkedPostId?: string | null;
  reason?: string | null;
  nonce: string;
}

export interface PoopcoinSupplySummary {
  totalSupply: number;
  mintedSupply: number;
  burnedSupply: number;
  circulatingSupply: number;
  availableSupply: number;
  supplyMigratedAt?: any | null;
}

export type TabType =
  | "timer"
  | "cuiter"
  | "ranking"
  | "poopcoins"
  | "groups"
  | "profile"
  | "analytics"
  | "admin";

export type AdminAuditAction =
  | "adjust_points"
  | "remove_log"
  | "reset_weekly"
  | "update_cooldown"
  | "update_points_per_log"
  | "update_terms_of_use"
  | "deactivate_user"
  | "reactivate_user"
  | "promote_admin"
  | "demote_admin"
  | "update_competition_announcement"
  | "update_poopcoin_rules"
  | "adjust_poopcoins"
  | "reverse_poopcoin_transaction"
  | "migrate_poopcoins"
  | "recalculate_poopcoin_supply"
  | "delete_group"
  | "create_shop_item"
  | "update_shop_item"
  | "delete_shop_item";

export type RegistrationAttemptStatus =
  | "code_requested"
  | "invalid_code"
  | "account_created"
  | "failed";

export interface RegistrationAttempt {
  id: string;
  email: string;
  status: RegistrationAttemptStatus;
  createdAt: any;
  approvalCodeProvided?: string;
  groupCodeProvided?: string;
  requestId?: string;
  message?: string;
}

export type RegistrationRequestStatus = "pending" | "used";

export interface RegistrationRequest {
  id: string;
  email: string;
  name: string;
  approvalCode: string;
  status: RegistrationRequestStatus;
  createdAt: any;
  usedAt?: any;
  claimedBy?: string;
}

export interface AdminAuditLog {
  id: string;
  action: AdminAuditAction;
  adminId: string;
  adminName?: string;
  targetUserId?: string | null;
  targetUserName?: string | null;
  delta?: number | null;
  points?: number | null;
  removedLogId?: string | null;
  cooldownMinutes?: number | null;
  pointsPerLog?: number | null;
  poopcoinsPerLog?: number | null;
  cuiterPostCost?: number | null;
  edition?: number | null;
  poopcoins?: number | null;
  poopcoinTransactionHash?: string | null;
  createdAt: any;
}

export type CuiterReactionType = "like" | "poop" | "laugh";

export interface CuiterPost {
  id: string;
  userId: string;
  userName: string;
  userNickname?: string;
  userBadge?: string;
  userTitle?: string;
  message: string;
  createdAt: any;
  poopcoinTransactionHash?: string;
  reactions?: Record<string, CuiterReactionType>;
  commentsCount?: number;
}

export interface CuiterComment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userNickname?: string;
  userBadge?: string;
  userTitle?: string;
  message: string;
  createdAt: any;
  replyToCommentId?: string | null;
  replyToUserName?: string | null;
}

export type ShopItemCategory = "title" | "badge" | "perk";
export type ShopItemRarity = "comum" | "raro" | "epico" | "lendario";

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category: ShopItemCategory;
  rarity: ShopItemRarity;
  price: number;
  basePrice?: number;
  initialStock?: number;
  currentStock?: number;
  priceMultiplier?: number;
  icon: string;
  perkEffect?: string;
  active?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export type AppTheme = "light" | "dark" | "system";

export interface RankedUser extends AppUser {
  rank: number;
  weeklyRank: number;
}



