import { useMemo, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import StoryCard from "../components/StoryCard";
import useStories from "../hooks/useStories";

export default function Category() {
  const { category } = useParams<{ category: string }>(); const { stories, loading } = useStories(); const navigate = useNavigate(); const [visible, setVisible] = useState(12); const label = decodeURIComponent(category || "");
  const matches = useMemo(() => stories.filter(story => story.genres.some(genre => genre.toLowerCase() === label.toLowerCase())), [stories, label]);
  return <main className="min-h-screen bg-universo-fundo px-4 py-12 text-slate-100 sm:px-8"><div className="mx-auto max-w-6xl"><p className="text-xs font-bold tracking-[.22em] text-teal-300">CATEGORIA</p><h1 className="mt-2 text-4xl font-black">{label || "Explorar histórias"}</h1><p className="mt-3 text-slate-400">Obras que compartilham este universo temático.</p>{loading ? <div className="grid h-60 place-items-center"><Loader2 className="animate-spin text-teal-300"/></div> : matches.length ? <><div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{matches.slice(0, visible).map(story => <StoryCard key={story.id} title={story.title} description={story.description} image={story.image} origin={story.origin} onClick={() => navigate(`/story/${story.id}`)}/>)}</div>{matches.length > visible && <button onClick={() => setVisible(value => value + 12)} className="mx-auto mt-9 block rounded-xl border border-white/15 px-5 py-3 text-sm font-bold hover:border-teal-300/50">Carregar mais</button>}</> : <div className="mt-8 border border-dashed border-white/15 py-14 text-center text-slate-400"><BookOpen className="mx-auto mb-3"/>Ainda não há obras em {label}.<Link to="/home" className="mt-3 block text-teal-200">Voltar à descoberta</Link></div>}</div></main>;
}
