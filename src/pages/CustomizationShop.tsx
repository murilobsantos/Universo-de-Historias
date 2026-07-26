import { Check, Lock, Palette, Shield, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

const items = [
  { id: "theme:cosmic", type: "Tema", name: "Cosmos profundo", description: "A paleta-base da sua vitrine.", icon: <Palette/>, gradient: "from-violet-700 to-cyan-600", owned: true },
  { id: "frame:aurora", type: "Moldura", name: "Aurora", description: "Uma moldura sutil para o avatar.", icon: <Shield/>, gradient: "from-cyan-500 to-emerald-500", owned: true },
  { id: "showcase:library", type: "Vitrine", name: "Biblioteca", description: "Destaque suas leituras ou obras.", icon: <Sparkles/>, gradient: "from-fuchsia-600 to-violet-700", owned: true },
  { id: "theme:nebula", type: "Tema", name: "Nebulosa", description: "Disponível em eventos futuros.", icon: <Palette/>, gradient: "from-pink-600 to-indigo-700", owned: false },
];

export default function CustomizationShop() {
  const { user } = useAuth(); const [equipped, setEquipped] = useState<string[]>([]); const [message, setMessage] = useState("");
  const equip = async (itemId: string) => { const token = localStorage.getItem("token"); if (!token) return; setMessage(""); const response = await fetch(`${API_ENDPOINTS.PROFILE}/customization/equip`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ itemId }) }); if (response.ok) { setEquipped((current) => [...current.filter((value) => value.split(':')[0] !== itemId.split(':')[0]), itemId]); setMessage("Item equipado na sua vitrine."); } else setMessage("Não foi possível equipar este item."); };
  if (!user) return <main className="grid min-h-screen place-items-center bg-[#080b1c] text-slate-100"><Link to="/login" className="rounded-xl bg-violet-500 px-5 py-3 font-bold">Entre para personalizar</Link></main>;
  return <main className="min-h-screen bg-[#080b1c] px-4 py-12 text-slate-100 sm:px-8"><div className="mx-auto max-w-6xl"><p className="text-sm font-bold text-cyan-300">INVENTÁRIO</p><h1 className="mt-2 text-4xl font-black">Oficina da Vitrine</h1><p className="mt-3 max-w-2xl leading-7 text-slate-400">Itens cosméticos para expressar sua identidade. Nesta fase não há pagamentos: o catálogo só mostra itens possuídos ou bloqueados de forma honesta.</p>{message && <p className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-100">{message}</p>}<div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70"><div className={`h-28 bg-gradient-to-br ${item.gradient} p-4`}>{item.icon}</div><div className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-cyan-300">{item.type}</p><h2 className="mt-2 font-bold">{item.name}</h2><p className="mt-2 min-h-10 text-sm leading-5 text-slate-400">{item.description}</p>{item.owned ? <button onClick={() => equip(item.id)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-bold hover:bg-violet-500">{equipped.includes(item.id) ? <><Check size={16}/>Equipado</> : "Equipar"}</button> : <div className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-500"><Lock size={15}/>Indisponível</div>}</div></article>)}</div></div></main>;
}
