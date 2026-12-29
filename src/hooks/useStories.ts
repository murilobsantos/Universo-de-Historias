import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Story, Chapter, Author } from "../types/story";
import { API_ENDPOINTS } from "../services/api";

const fetchStories = async (): Promise<{ stories: Story[]; total: number }> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    // limit=50 (teto da API): sem isso a listagem parava em 12 e a
    // 13ª obra sumia da vitrine/busca em silêncio.
    response = await fetch(`${API_ENDPOINTS.STORIES}?limit=50`, { signal: controller.signal });
  } catch {
    throw new Error('A biblioteca demorou demais para responder. Confira sua conexão e tente de novo.');
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    throw new Error('Não foi possível carregar a biblioteca agora. Tente novamente em alguns minutos.');
  }
  const data = await response.json();

  // Map backend stories to frontend format
  const mappedStories: Story[] = data.stories.map((story: any) => ({
    id: story._id ? story._id.toString() : 'unknown',
    title: typeof story.title === 'string' ? story.title : 'Título não disponível',
    description: typeof story.description === 'string' ? story.description : 'Descrição não disponível',
    image: typeof story.image === 'string' ? story.image : "https://via.placeholder.com/400x200?text=Capa",
    author: typeof story.author?.username === 'string' ? story.author.username : 'Autor Desconhecido',
    date: typeof story.createdAt === 'string' ? story.createdAt : new Date().toISOString(),
    chapters: Array.isArray(story.chapters) ? story.chapters : [],
    genres: Array.isArray(story.genres) ? story.genres : [],
    tags: Array.isArray(story.tags) ? story.tags : [],
    ratings: typeof story.ratings === 'object' && story.ratings !== null ? story.ratings : { average: 0, count: 0 },
    comments: Array.isArray(story.comments) ? story.comments : [],
    // A listagem envia `popularity` (nao `views`): usar views zerava a ordenacao.
    popularity: typeof story.popularity === 'number' ? story.popularity : (typeof story.views === 'number' ? story.views : 0),
    origin: story.origin === 'ai' ? 'ai' : 'human',
    ageRating: ['12', '14', '16', '18'].includes(story.ageRating) ? story.ageRating : 'Livre',
    hidden: Boolean(story.hidden)
  }));

  const total = typeof data.pagination?.total === 'number' ? data.pagination.total : mappedStories.length;
  return { stories: mappedStories, total };
};

const useStories = () => {
  const queryClient = useQueryClient();

  const { data, isLoading: loading, error } = useQuery({
    queryKey: ['stories'],
    queryFn: fetchStories,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const stories = data?.stories ?? [];
  const totalStories = data?.total ?? stories.length;

  const addStory = (title: string, description: string, image: string, author: string, genres: string[], tags: string[], chapters: Chapter[]) => {
    // This is now handled by NewStory component directly via API
    // Invalidate and refetch stories after creation
    queryClient.invalidateQueries({ queryKey: ['stories'] });
  };

  // Outras histórias para continuar lendo: primeiro as de gênero/tag
  // em comum, completando com as mais populares — com catálogo pequeno,
  // "continue no Universo" nunca pode voltar vazio só por falta de match.
  const getRecommendations = (storyId: string | number, currentAuthor?: Author): Story[] => {
    const story = stories.find(s => s.id === storyId);
    const matchingGenres = story?.genres || [];
    const matchingTags = story?.tags || [];
    const others = stories.filter(s => s.id !== storyId);
    const matching = others
      .filter(s =>
        s.genres?.some(g => matchingGenres.includes(g)) ||
        s.tags?.some(t => matchingTags.includes(t))
      )
      .sort((a, b) => b.popularity - a.popularity);
    const rest = others
      .filter(s => !matching.includes(s))
      .sort((a, b) => b.popularity - a.popularity);

    return [...matching, ...rest].slice(0, 4);
  };

  const getTopStories = (): Story[] => {
    return [...stories]
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 4);
  };

  const refreshStories = () => {
    queryClient.invalidateQueries({ queryKey: ['stories'] });
  };

  return { stories, totalStories, loading, error, addStory, getRecommendations, getTopStories, refreshStories };
};

export default useStories;
