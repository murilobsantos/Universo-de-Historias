import React from 'react';
import { motion } from 'framer-motion';
import OriginBadge from './OriginBadge';

interface StoryCardProps {
  title: string;
  description: string;
  image: string;
  storyId?: string | number;
  origin?: string | null;
  onClick: () => void;
}

const StoryCard: React.FC<StoryCardProps> = ({ title, description, image, storyId, origin, onClick }) => {
  return (
    <motion.div
      className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 text-left shadow-lg shadow-black/20 transition-colors hover:border-teal-300/40"
      onClick={onClick}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5, boxShadow: "0 20px 42px rgba(0, 0, 0, 0.38)" }}
      transition={{ duration: 0.3 }}
    >
      <div className="relative">
        <motion.img
          src={image || 'https://picsum.photos/seed/default/800/600'}
          onError={(event) => { event.currentTarget.src = 'https://picsum.photos/seed/default/800/600'; }}
          alt={title}
          className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
          transition={{ duration: 0.45 }}
        />
        <OriginBadge origin={origin} className="absolute left-3 top-3 bg-[#2a1a12]/85 backdrop-blur" />
      </div>
      <div className="p-5">
        <motion.h3 className="mb-2 line-clamp-1 text-lg font-bold text-slate-100">
          {title}
        </motion.h3>
        <motion.p className="line-clamp-2 text-sm leading-6 text-slate-400">
          {description}
        </motion.p>
      </div>
    </motion.div>
  );
};

export default StoryCard;
