import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, SearchX } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import useStories from '../hooks/useStories';
import StoryCard from '../components/StoryCard';

type Sort = 'recentes' | 'populares' | 'titulo';
type OriginFilter = '' | 'human' | 'ai';

function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { stories, loading, error, refreshStories } = useStories();
  const navigate = useNavigate();
  const [term, setTerm] = useState(query);
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState<Sort>('recentes');
  const [origin, setOrigin] = useState<OriginFilter>('');

  useEffect(() => { setTerm(query); }, [query]);

  const genres = useMemo(
    () => Array.from(new Set(stories.flatMap((story) => story.genres))).sort(),
    [stories],
  );

  const filteredStories = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = stories.filter((story) =>
      (!needle ||
        story.title.toLowerCase().includes(needle) ||
        story.author.toLowerCase().includes(needle) ||
        story.genres.some((g) => g.toLowerCase().includes(needle)) ||
        story.tags.some((tag) => tag.toLowerCase().includes(needle))) &&
      (!genre || story.genres.includes(genre)) &&
      // Separação humano × IA: obra sem campo é humana.
      (!origin || (origin === 'ai' ? story.origin === 'ai' : story.origin !== 'ai')),
    );
    return [...matches].sort((a, b) =>
      sort === 'populares' ? b.popularity - a.popularity
        : sort === 'titulo' ? a.title.localeCompare(b.title, 'pt-BR')
        : new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [stories, query, genre, sort, origin]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSearchParams(term.trim() ? { q: term.trim() } : {});
  };

  const selectClass = 'rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-teal-300/60';

  return (
    <div className="min-h-screen bg-universo-fundo p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold tracking-[.2em] text-teal-300">DESCOBERTA</p>
        <h1 className="mt-2 text-3xl font-black">{query ? `Resultados para “${query}”` : 'Buscar histórias'}</h1>

        <form onSubmit={submit} className="mt-6 flex flex-wrap gap-3">
          <div className="flex min-w-56 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2.5 focus-within:border-teal-300/60">
            <Search size={16} className="shrink-0 text-slate-500" />
            <input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Título, autor, gênero ou tag"
              aria-label="Termo de busca"
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
            />
          </div>
          <select value={genre} onChange={(event) => setGenre(event.target.value)} aria-label="Filtrar por gênero" className={selectClass}>
            <option value="">Todos os gêneros</option>
            {genres.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={origin} onChange={(event) => setOrigin(event.target.value as OriginFilter)} aria-label="Filtrar por origem" className={selectClass}>
            <option value="">Humanos e IA</option>
            <option value="human">Só autores humanos</option>
            <option value="ai">Só Histórias de IA</option>
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Ordenar resultados" className={selectClass}>
            <option value="recentes">Mais recentes</option>
            <option value="populares">Mais lidas</option>
            <option value="titulo">Título (A–Z)</option>
          </select>
          <button className="rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold hover:bg-amber-500">Buscar</button>
        </form>

        {loading ? (
          <div className="grid place-items-center gap-3 py-20 text-slate-400">
            <Loader2 className="animate-spin" /><p className="text-sm">Carregando histórias...</p>
          </div>
        ) : error ? (
          <div className="mt-8 rounded-3xl border border-rose-400/25 bg-rose-400/5 px-6 py-14 text-center">
            <h2 className="text-lg font-bold">A busca não carregou</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{error instanceof Error ? error.message : 'Tente novamente em alguns minutos.'}</p>
            <button onClick={refreshStories} className="mt-5 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold hover:bg-amber-500">Tentar de novo</button>
          </div>
        ) : (
          <>
            <p className="mt-6 text-slate-400">{filteredStories.length} {filteredStories.length === 1 ? 'história encontrada' : 'histórias encontradas'}</p>
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredStories.length > 0 ? filteredStories.map((story, i) => (
                <StoryCard
                  key={story.id}
                  indice={i}
                  genero={story.genres?.[0]}
                  title={story.title}
                  description={story.description}
                  image={story.image}
                  storyId={story.id}
                  origin={story.origin} ageRating={story.ageRating}
                  onClick={() => navigate(`/story/${story.id}`)}
                />
              )) : (
                <div className="col-span-full rounded-3xl border border-dashed border-white/15 py-14 text-center text-slate-400">
                  <SearchX className="mx-auto mb-3" />
                  {query || genre || origin ? 'Nenhuma história encontrada com esses critérios.' : 'Digite algo para buscar histórias.'}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default SearchResults;
