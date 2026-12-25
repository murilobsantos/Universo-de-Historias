import React from 'react';
import OriginBadge from './OriginBadge';
import { AgeRatingBadge } from './AgeRating';

interface StoryCardProps {
  title: string;
  description: string;
  image: string;
  storyId?: string | number;
  origin?: string | null;
  ageRating?: string | null;
  /** Posição na lista: vira numeral serifado itálico na calha. */
  indice?: number;
  genero?: string | null;
  /** Gancho de desejo (plano de crescimento): substitui a sinopse no card. */
  gancho?: string | null;
  /** Tropes curtos exibidos sob o gancho. */
  tropes?: string[] | null;
  onClick: () => void;
}

/*
 * Card sem caixa (ver DESIGN.md): capa de canto reto deslocada, numeral
 * serifado na calha, fio fino embaixo. Capa em 2/3 (proporção das capas
 * 512x768) para o título impresso não ser cortado. Hover (só onde há
 * hover de verdade) ou foco acende: a capa escurece e o ideograma 開
 * (aberto/publicado) surge em vermelhão; no toque ele não aparece,
 * para não parecer erro de carregamento.
 */
const StoryCard: React.FC<StoryCardProps> = ({ title, description, image, origin, ageRating, indice, genero, gancho, tropes, onClick }) => {
  return (
    <article
      className="uh-card group relative cursor-pointer border-b border-white/15 pb-6 text-left"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={title}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
    >
      <div className="flex gap-4">
        {typeof indice === 'number' && (
          <span className="uh-numeral w-8 shrink-0 pt-1 text-2xl text-slate-500" aria-hidden="true">
            {String(indice + 1).padStart(2, '0')}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="relative -mr-2 overflow-hidden sm:-mr-4">
            <img
              src={image || 'https://picsum.photos/seed/default/512/768'}
              onError={(event) => { event.currentTarget.src = 'https://picsum.photos/seed/default/512/768'; }}
              alt={title}
              className="uh-card-capa aspect-[2/3] w-full object-cover"
              loading="lazy"
            />
            <span
              className="uh-card-ideograma pointer-events-none absolute bottom-2 right-3 text-5xl font-semibold leading-none text-[#e8422e]"
              aria-hidden="true"
            >
              開
            </span>
            <OriginBadge origin={origin} className="absolute left-0 top-3" />
            <AgeRatingBadge ageRating={ageRating} className="absolute right-0 top-3" />
          </div>
          {genero && <p className="uh-eyebrow mt-5 text-slate-500">{genero}</p>}
          <h3 className="mt-2 line-clamp-2 text-xl font-extrabold text-slate-100">
            {title}
          </h3>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-400">
            {gancho || description}
          </p>
          {tropes?.length ? (
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
              {tropes.join(" · ")}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
};

export default StoryCard;
