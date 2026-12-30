const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export const API_ENDPOINTS = {
  // Auth
  REGISTER: `${API_BASE_URL}/api/auth/register`,
  LOGIN: `${API_BASE_URL}/api/auth/login`,
  VERIFY: `${API_BASE_URL}/api/auth/verify`,
  FORGOT_PASSWORD: `${API_BASE_URL}/api/auth/forgot-password`,
  RESET_PASSWORD: `${API_BASE_URL}/api/auth/reset-password`,

  // Users
  USERS: `${API_BASE_URL}/api/users`,
  USER_BY_ID: (id: string) => `${API_BASE_URL}/api/users/${id}`,
  USER_BY_USERNAME: (username: string) => `${API_BASE_URL}/api/users/by-username/${encodeURIComponent(username)}`,
  MY_DASHBOARD: `${API_BASE_URL}/api/users/me/dashboard`,
  PROFILE: `${API_BASE_URL}/api/users/profile`,
  UPDATE_PROFILE: `${API_BASE_URL}/api/users/profile`,
  MY_FAVORITES: `${API_BASE_URL}/api/users/me/favorites`,
  MY_RECENT_READS: `${API_BASE_URL}/api/users/me/recent-reads`,
  MY_EXPORT: (format: "json" | "md") => `${API_BASE_URL}/api/users/me/export?format=${format}`,
  FOLLOW_USER: (id: string) => `${API_BASE_URL}/api/users/${id}/follow`,

  // Stories
  STORIES: `${API_BASE_URL}/api/stories`,
  STORY_BY_ID: (id: string) => `${API_BASE_URL}/api/stories/${id}`,
  FAVORITE_STORY: (id: string) => `${API_BASE_URL}/api/stories/${id}/favorite`,

  // Denúncias e moderação
  REPORTS: `${API_BASE_URL}/api/reports`,
  // Contato interno (formulário que grava e avisa a moderação)
  CONTACT: `${API_BASE_URL}/api/contact`,
  LIKE_STORY: (id: string) => `${API_BASE_URL}/api/stories/${id}/like`,
  // Retenção sem conta: aviso por e-mail, selo e enquete de capítulo
  SUBSCRIBE_EMAIL: (id: string) => `${API_BASE_URL}/api/stories/${id}/subscribe-email`,
  CHAPTER_INTERACTION: (id: string, chapterId: number) => `${API_BASE_URL}/api/stories/${id}/chapters/${chapterId}/interaction`,
  CHAPTER_REACTION: (id: string, chapterId: number) => `${API_BASE_URL}/api/stories/${id}/chapters/${chapterId}/reaction`,
  CHAPTER_POLL: (id: string, chapterId: number) => `${API_BASE_URL}/api/stories/${id}/chapters/${chapterId}/poll`,
  // Estatísticas e funil (admin/editorial)
  STATS: `${API_BASE_URL}/api/stats`,
  // Notifications (aviso de capítulo novo para quem favoritou)
  NOTIFICATIONS: `${API_BASE_URL}/api/notifications`,
  NOTIFICATION_READ: (id: string) => `${API_BASE_URL}/api/notifications/${id}/read`,
  NOTIFICATIONS_READ_ALL: `${API_BASE_URL}/api/notifications/read-all`,
  // Health
  HEALTH: `${API_BASE_URL}/api/health`,
};

export default API_BASE_URL;
