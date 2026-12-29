import { useEffect, useRef, useState } from "react";
import { ChevronDown, Heart, LogOut, Menu, Search, Sparkles, UserRound, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NotificationBell from "./NotificationBell";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!accountOpen) return;
    const onClick = (event: MouseEvent) => { if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setAccountOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [accountOpen]);
  const [query, setQuery] = useState("");
  const profilePath = user ? `/profile/${user.role}/${user.id}` : "/login";
  const search = (event: React.FormEvent) => { event.preventDefault(); if (query.trim()) { navigate(`/search?q=${encodeURIComponent(query.trim())}`); setOpen(false); } };
  const close = () => setOpen(false);
  // Página atual marcada com fio vermelhão (sem pílula); "Fundadores"
  // mora no rodapé, não no menu principal.
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "uh-nav-link uh-nav-ativo text-slate-100"
      : "uh-nav-link hover:text-slate-100";
  const links = <><NavLink onClick={close} to="/welcome" className={linkClass}>Início</NavLink><NavLink onClick={close} to="/home" className={linkClass}>Arquivo</NavLink>{user?.role === "author" && <NavLink onClick={close} to="/nova" className={linkClass}>Escrever</NavLink>}</>;

  return <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#12140f] text-slate-100"><div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6"><Link to="/welcome" className="flex shrink-0 items-center gap-2 font-black tracking-tight"><span className="uh-selo h-8 w-8 text-sm font-black" aria-hidden="true">史</span><span className="hidden sm:inline">Universo de Histórias</span></Link><nav className="uh-eyebrow hidden items-center gap-7 text-slate-300 lg:flex">{links}</nav><form onSubmit={search} className="ml-auto hidden max-w-xs flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-slate-400 focus-within:border-teal-300/50 md:flex"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar no arquivo" className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"/></form><NotificationBell/>{user ? <div ref={accountRef} className="relative hidden sm:block"><button onClick={() => setAccountOpen(!accountOpen)} aria-haspopup="menu" aria-expanded={accountOpen} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-bold hover:bg-white/15"><UserRound size={16}/><span className="max-w-24 truncate">{user.name}</span><ChevronDown size={14} className={accountOpen ? "rotate-180 transition" : "transition"}/></button>{accountOpen && <div role="menu" className="uh-painel-entra absolute right-0 top-full z-50 mt-2 w-52 border border-white/10 bg-[#171913] py-2 text-sm font-semibold text-slate-200 shadow-xl"><Link role="menuitem" onClick={() => setAccountOpen(false)} to={profilePath} className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 hover:text-slate-100"><UserRound size={15}/>Meu pavilhão</Link><Link role="menuitem" onClick={() => setAccountOpen(false)} to="/favorites" className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 hover:text-slate-100"><Heart size={15}/>Favoritos</Link><Link role="menuitem" onClick={() => setAccountOpen(false)} to="/customization" className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 hover:text-slate-100"><Sparkles size={15}/>Loja de pontos</Link><button role="menuitem" onClick={() => { setAccountOpen(false); logout(); navigate('/login'); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-rose-300 hover:bg-rose-500/10"><LogOut size={15}/>Sair</button></div>}</div> : <Link to="/login" className="hidden rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold hover:bg-amber-500 sm:block">Entrar</Link>}<button onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-white/10 lg:hidden" aria-label="Menu">{open ? <X/> : <Menu/>}</button></div>{open && <div className="uh-painel-entra border-t border-white/10 bg-[#171913] px-5 py-5 lg:hidden"><nav className="flex flex-col gap-4 text-sm font-semibold text-slate-200">{links}<form onSubmit={search} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar histórias" className="w-full bg-transparent outline-none"/></form>{user ? <><Link onClick={close} to={profilePath}>Meu pavilhão</Link><Link onClick={close} to="/favorites">Favoritos</Link><Link onClick={close} to="/customization">Loja de pontos</Link><button onClick={() => { logout(); navigate('/login'); close(); }} className="text-left text-rose-300">Sair</button></> : <Link onClick={close} to="/login">Entrar</Link>}</nav></div>}</header>;
}
