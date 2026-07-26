import React from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import useStories from '../hooks/useStories';
import { useDarkMode } from '../contexts/DarkModeContext';
import StoryCard from '../components/StoryCard';
import interactionService from '../services/interactionService';

function Favorites() {
  const { stories } = useStories();
  const { isDarkMode } = useDarkMode();
  const navigate = useNavigate();

  const favoriteIds = interactionService.getFavorites();
  const favoriteStories = stories.filter(story => favoriteIds.includes(story.id));

  const containerVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const childVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <main className="min-h-screen bg-[#080b1c] p-4 text-slate-100 sm:p-8"><div className="mx-auto max-w-6xl">
      <p className="text-center text-xs font-bold tracking-[.2em] text-pink-300">SUA BIBLIOTECA</p><h1 className="mt-2 text-center text-3xl font-black sm:text-4xl">Histórias favoritas</h1>
      {favoriteStories.length === 0 ? (
        <div className="mt-8 border border-dashed border-white/15 py-14 text-center">
          <Heart className="mx-auto mb-3 text-pink-300"/><p className="text-lg mb-4">Você ainda não favoritou nenhuma história.</p>
          <button
            onClick={() => navigate('/home')}
            className="px-6 py-2 bg-cosmic-purple text-white rounded-lg hover:bg-cosmic-electric transition-colors"
          >
            Explorar Histórias
          </button>
        </div>
      ) : (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {favoriteStories.map((story) => (
            <motion.div
              key={`favorite-${story.id}`}
              variants={childVariants}
            >
              <StoryCard
                title={story.title}
                description={story.description}
                image={story.image}
                storyId={story.id}
                onClick={() => navigate(`/story/${story.id}`)}
              />
            </motion.div>
          ))}
        </motion.div>
      )}</div>
    </main>
  );
}

export default Favorites;
