import { useCallback, useEffect, useState } from 'react';
import { Heart, HeartOff, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import StoryCard from '../components/StoryCard';
import { useAuth } from '../contexts/AuthContext';
import { API_ENDPOINTS } from '../services/api';

type FavoriteStory = {
  _id: string;
  title: string;
  description: string;
  image?: string;
  author?: { _id: string; username: string } | string;
  origin?: string;
  ageRating?: string;
};

const FALLBACK_COVER = 'https://via.placeholder.com/400x200?text=Capa';

function Favorites() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stories, setStories] = useState<FavoriteStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch(API_ENDPOINTS.MY_FAVORITES, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setStories(Array.isArray(data.stories) ? data.stories : []);
    } catch {
      setError('Não foi possível carregar seus favoritos. Tente novamente em alguns minutos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    void loadFavorites();
  }, [authLoading, user, loadFavorites]);

  // POST /stories/:id/favorite alterna: aqui ele sempre desfavorita.
  // Remoção otimista com restauração se a API recusar.
  const removeFavorite = async (story: FavoriteStory) => {
    const token = localStorage.getItem('token');
    if (!token || removingId) return;
    setRemovingId(story._id);
    setFeedback('');
    setStories(current => current.filter(item => item._id !== story._id));
    try {
      const response = await fetch(API_ENDPOINTS.FAVORITE_STORY(story._id), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json().catch(() => ({}));
      if (data.favorited) throw new Error();
      setFeedback(`“${story.title}” saiu dos seus favoritos.`);
    } catch {
      setStories(current =>
        current.some(item => item._id === story._id) ? current : [story, ...current],
      );
      setFeedback('Não foi possível remover o favorito. Tente de novo.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-universo-fundo p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-xs font-bold tracking-[.2em] text-orange-300">SUA BIBLIOTECA</p>
        <h1 className="mt-2 text-center text-3xl font-black sm:text-4xl">Histórias favoritas</h1>
        {feedback && <p className="mt-4 text-center text-sm text-teal-200">{feedback}</p>}

        {authLoading || loading ? (
          <div className="grid place-items-center gap-3 py-20 text-slate-400">
            <Loader2 className="animate-spin" />
            <p className="text-sm">Carregando seus favoritos...</p>
          </div>
        ) : !user ? (
          <div className="mt-8 border border-dashed border-white/15 py-14 text-center">
            <Heart className="mx-auto mb-3 text-orange-300" />
            <p className="mb-4 text-lg">Entre na sua conta para ver suas histórias favoritas.</p>
            <Link
              to="/login"
              className="inline-block rounded-lg bg-amber-600 px-6 py-2 font-bold text-white transition-colors hover:bg-amber-500"
            >
              Entrar
            </Link>
          </div>
        ) : error ? (
          <div className="mt-8 rounded-3xl border border-rose-400/25 bg-rose-400/5 px-6 py-14 text-center">
            <h2 className="text-lg font-bold">Os favoritos não carregaram</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">{error}</p>
            <button
              onClick={() => void loadFavorites()}
              className="mt-5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold hover:bg-amber-500"
            >
              Tentar de novo
            </button>
          </div>
        ) : stories.length === 0 ? (
          <div className="mt-8 border border-dashed border-white/15 py-14 text-center">
            <Heart className="mx-auto mb-3 text-orange-300" />
            <p className="mb-4 text-lg">Você ainda não favoritou nenhuma história.</p>
            <button
              onClick={() => navigate('/home')}
              className="rounded-lg bg-amber-600 px-6 py-2 font-bold text-white transition-colors hover:bg-amber-500"
            >
              Explorar histórias
            </button>
          </div>
        ) : (
          <motion.div
            className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8 md:grid-cols-3 lg:grid-cols-4"
            initial="hidden"
            animate="visible"
            variants={{ hidden: { opacity: 1 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } }}
          >
            {stories.map((story, i) => (
              <motion.div
                key={`favorite-${story._id}`}
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
              >
                <StoryCard
                  indice={i}
                  genero={(story as { genres?: string[] }).genres?.[0]}
                  title={story.title}
                  description={story.description}
                  image={story.image || FALLBACK_COVER}
                  storyId={story._id}
                  origin={story.origin} ageRating={story.ageRating}
                  onClick={() => navigate(`/story/${story._id}`)}
                />
                <button
                  onClick={() => void removeFavorite(story)}
                  disabled={removingId === story._id}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-bold text-slate-300 transition hover:border-orange-300/60 hover:text-orange-100 disabled:opacity-50"
                >
                  <HeartOff size={16} />
                  {removingId === story._id ? 'Removendo...' : 'Remover dos favoritos'}
                </button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </main>
  );
}

export default Favorites;
