import { useState } from "react";
import { LogOut, Menu, Search, UserRound, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NotificationBell from "./NotificationBell";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const profilePath = user ? `/profile/${user.role}/${user.id}` : "/login";
  const search = (event: React.FormEvent) => { event.preventDefault(); if (query.trim()) { navigate(`/search?q=${encodeURIComponent(query.trim())}`); setOpen(false); } };
  const close = () => setOpen(false);
  // Página atual marcada com fio vermelhão (sem pílula); "Fundadores"
  // mora no rodapé, não no menu principal.
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "text-slate-100 underline decoration-[#e8422e] decoration-2 underline-offset-8"
      : "hover:text-slate-100";
  const links = <><NavLink onClick={close} to="/welcome" className={linkClass}>Início</NavLink><NavLink onClick={close} to="/home" className={linkClass}>Arquivo</NavLink>{user?.role === "author" && <NavLink onClick={close} to="/nova" className={linkClass}>Escrever</NavLink>}</>;

  return <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#12140f] text-slate-100"><div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6"><Link to="/welcome" className="flex shrink-0 items-center gap-2 font-black tracking-tight"><span className="uh-selo h-8 w-8 text-sm font-black" aria-hidden="true">史</span><span className="hidden sm:inline">Universo de Histórias</span></Link><nav className="uh-eyebrow hidden items-center gap-7 text-slate-300 lg:flex">{links}</nav><form onSubmit={search} className="ml-auto hidden max-w-xs flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-slate-400 focus-within:border-teal-300/50 md:flex"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar no arquivo" className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"/></form><NotificationBell/>{user ? <><Link to={profilePath} className="hidden items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-bold hover:bg-white/15 sm:flex"><UserRound size={16}/><span className="max-w-24 truncate">{user.name}</span></Link><button onClick={() => { logout(); navigate('/login'); }} className="hidden rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 sm:block" aria-label="Sair"><LogOut size={18}/></button></> : <Link to="/login" className="hidden rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold hover:bg-amber-500 sm:block">Entrar</Link>}<button onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-white/10 lg:hidden" aria-label="Menu">{open ? <X/> : <Menu/>}</button></div>{open && <div className="border-t border-white/10 bg-[#171913] px-5 py-5 lg:hidden"><nav className="flex flex-col gap-4 text-sm font-semibold text-slate-200">{links}<form onSubmit={search} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar histórias" className="w-full bg-transparent outline-none"/></form>{user ? <><Link onClick={close} to={profilePath}>Meu perfil</Link><button onClick={() => { logout(); navigate('/login'); close(); }} className="text-left text-rose-300">Sair</button></> : <Link onClick={close} to="/login">Entrar</Link>}</nav></div>}</header>;
}
