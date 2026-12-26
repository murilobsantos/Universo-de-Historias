export interface Rating {
  average: number;
  count: number;
}

export interface Comment {
  id: number;
  author: string;
  text: string;
  date: string;
}

export interface Chapter {
  id: number;
  title: string;
  content: string;
  authorQuestion?: string;
  publishAt?: string | null;
  reads?: number;
}

export interface Story {
  id: string | number;
  title: string;
  description: string;
  image: string;
  author: string;
  date: string;
  chapters: Chapter[];
  genres: string[];
  tags: string[];
  ratings: Rating;
  comments: Comment[];
  popularity: number;
  // 'ai' exibe o selo "História de IA"; ausente/'human' é autor humano.
  origin?: 'human' | 'ai';
  // Classificação etária indicativa; ausente = 'Livre'.
  ageRating?: 'Livre' | '12' | '14' | '16' | '18';
  hidden?: boolean;
}

export interface Author {
  id: number;
  name: string;
  email: string;
  password: string;
  bio: string;
  avatarUrl?: string;
  storiesCount: number;
  followersCount: number;
  theme?: string;
  badges?: string[];
  background?: string;
}
