// Catálogo compartilhado com o backend (fonte única: shared/gamification.json).
// As regras de concessão vivem no servidor; aqui só apresentação.
import catalogJson from "../shared/gamification.json";

export type Badge = { id: string; name: string; description: string; icon: string; image?: string; rule: string };
export type Gamification = {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  progressPercent: number;
  badges: string[];
  selectedBadges: string[];
};

export const badgeCatalog = catalogJson.badges as Badge[];
export const maxSelectedBadges = catalogJson.maxSelectedBadges;
export const rewards = catalogJson.rewards;
export const badgeById = (id: string) => badgeCatalog.find((badge) => badge.id === id);
