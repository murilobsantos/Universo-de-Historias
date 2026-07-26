import React, { useEffect, useState } from "react";
import { BookOpen, Eye, Feather, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

type AccountRole = "author" | "reader";

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<AccountRole>("reader");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate(`/profile/${user.role}/${user.id}`);
  }, [navigate, user]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback("");

    if (mode === "register" && name.trim().length < 3) {
      setFeedback("Escolha um nome de pelo menos 3 caracteres.");
      return;
    }
    if (password.length < 8) {
      setFeedback("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const success = await login(email.trim(), password);
        if (!success) setFeedback("E-mail ou senha não conferem.");
        return;
      }

      const result = await register(name.trim(), email.trim(), password, role);
      if (!result.success) setFeedback(result.message || "Não foi possível criar sua conta.");
    } catch {
      setFeedback("Não foi possível falar com o Universo agora. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const isAuthor = role === "author";

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#080b1c] px-4 py-8 text-slate-100 sm:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_15%,rgba(139,92,246,.26),transparent_28%),radial-gradient(circle_at_80%_75%,rgba(34,211,238,.16),transparent_30%),linear-gradient(135deg,#080b1c,#11173a_55%,#080b1c)]" />
      <div className="absolute left-[12%] top-20 -z-10 h-56 w-56 rounded-full bg-fuchsia-500/15 blur-3xl" />
      <div className="absolute bottom-8 right-[8%] -z-10 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/45 shadow-2xl shadow-black/40 backdrop-blur-xl lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 p-12 lg:flex">
          <div className="absolute inset-0 bg-[linear-gradient(150deg,rgba(124,58,237,.22),transparent_45%,rgba(34,211,238,.12))]" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-4 py-2 text-sm text-violet-100">
              <Sparkles size={16} /> Universo de Histórias
            </div>
            <h1 className="mt-8 max-w-md text-5xl font-black leading-[1.05] tracking-tight">
              Toda história merece um <span className="text-cyan-300">lugar no universo.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-300">
              Descubra mundos, acompanhe autores e publique o próximo capítulo da sua jornada.
            </p>
          </div>
          <div className="relative grid grid-cols-2 gap-4 text-sm">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><BookOpen className="mb-3 text-cyan-300" /><strong className="block">Leitores</strong><span className="mt-1 block text-slate-400">Encontre sua próxima leitura.</span></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><Feather className="mb-3 text-fuchsia-300" /><strong className="block">Autores</strong><span className="mt-1 block text-slate-400">Publique histórias e capítulos.</span></div>
          </div>
        </section>

        <section className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-violet-500"><Sparkles size={21} /></span><span className="font-bold">Universo de Histórias</span></div>
            <div className="mb-8 flex rounded-xl bg-white/5 p-1 text-sm font-semibold">
              {(["login", "register"] as const).map((item) => <button key={item} type="button" onClick={() => { setMode(item); setFeedback(""); }} className={`flex-1 rounded-lg px-4 py-2.5 transition ${mode === item ? "bg-white text-slate-950 shadow" : "text-slate-400 hover:text-white"}`}>{item === "login" ? "Entrar" : "Criar conta"}</button>)}
            </div>
            <div className="mb-7">
              <p className="text-sm font-medium text-cyan-300">{mode === "login" ? "Que bom ter você de volta" : "Comece sua constelação"}</p>
              <h2 className="mt-2 text-3xl font-bold">{mode === "login" ? "Acesse sua biblioteca" : "Crie seu perfil"}</h2>
              <p className="mt-2 text-slate-400">{mode === "login" ? "Use os dados da sua conta para continuar." : "Leitores e autores usam o mesmo acesso seguro."}</p>
            </div>

            {mode === "register" && <div className="mb-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => setRole("reader")} className={`rounded-2xl border p-4 text-left transition ${!isAuthor ? "border-cyan-300 bg-cyan-300/10" : "border-white/10 bg-white/5 hover:border-white/25"}`}><Eye className="mb-2 text-cyan-300" size={20}/><strong className="block">Leitor</strong><span className="text-xs text-slate-400">Explorar e acompanhar.</span></button><button type="button" onClick={() => setRole("author")} className={`rounded-2xl border p-4 text-left transition ${isAuthor ? "border-fuchsia-300 bg-fuchsia-300/10" : "border-white/10 bg-white/5 hover:border-white/25"}`}><Feather className="mb-2 text-fuchsia-300" size={20}/><strong className="block">Autor</strong><span className="text-xs text-slate-400">Criar e publicar.</span></button></div>}

            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && <label className="block text-sm font-medium text-slate-300">Nome de exibição<div className="relative mt-2"><UserRound className="absolute left-4 top-3.5 text-slate-500" size={18}/><input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-3 pl-11 pr-4 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20" placeholder="Como as pessoas vão conhecer você?" required /></div></label>}
              <label className="block text-sm font-medium text-slate-300">E-mail<div className="relative mt-2"><Mail className="absolute left-4 top-3.5 text-slate-500" size={18}/><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-3 pl-11 pr-4 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20" placeholder="voce@exemplo.com" required /></div></label>
              <label className="block text-sm font-medium text-slate-300">Senha<div className="relative mt-2"><LockKeyhole className="absolute left-4 top-3.5 text-slate-500" size={18}/><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-3 pl-11 pr-4 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20" placeholder="Mínimo de 8 caracteres" required /></div></label>
              {feedback && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{feedback}</p>}
              <button disabled={submitting} className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-3.5 font-bold text-white shadow-lg shadow-violet-950/50 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Aguarde..." : mode === "login" ? "Entrar no Universo" : `Criar conta de ${isAuthor ? "autor" : "leitor"}`}</button>
            </form>
            <p className="mt-6 text-center text-sm text-slate-400">{mode === "login" ? "Ainda não faz parte? " : "Já tem uma conta? "}<button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setFeedback(""); }} className="font-semibold text-cyan-300 hover:text-cyan-200">{mode === "login" ? "Crie sua conta" : "Entrar"}</button></p>
          </div>
        </section>
      </div>
    </main>
  );
}
