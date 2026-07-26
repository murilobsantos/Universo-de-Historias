import React from 'react';
import { SearchX } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useDarkMode } from '../contexts/DarkModeContext';
import useStories from '../hooks/useStories';
import StoryCard from '../components/StoryCard';

function SearchResults() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { stories } = useStories();
  const navigate = useNavigate();
  const { isDarkMode } = useDarkMode();

  const filteredStories = stories.filter(story =>
    story.title.toLowerCase().includes(query.toLowerCase()) ||
    story.author.toLowerCase().includes(query.toLowerCase()) ||
    story.genres.some(genre => genre.toLowerCase().includes(query.toLowerCase()))
  );

  if (!query) {
    return (
      <div className={`min-h-screen p-4 ${isDarkMode ? 'bg-cosmic-dark text-white' : 'bg-backgroundLight text-black'}`}>
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-4">Busca</h1>
          <p className="text-lg">Digite algo para buscar histórias.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080b1c] p-4 text-slate-100 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold tracking-[.2em] text-cyan-300">DESCOBERTA</p><h1 className="mt-2 text-3xl font-black">Resultados para “{query}”</h1><p className="mt-2 text-slate-400">{filteredStories.length} histórias encontradas</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredStories.length > 0 ? (
            filteredStories.map(story => (
              <StoryCard
                key={story.id}
                title={story.title}
                description={story.description}
                image={story.image}
                onClick={() => navigate(`/story/${story.id}`)}
              />
            ))
          ) : (
            <div className="col-span-full border border-dashed border-white/15 py-14 text-center text-slate-400"><SearchX className="mx-auto mb-3"/>Nenhuma história encontrada para “{query}”.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SearchResults;
