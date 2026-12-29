import React, { useEffect, useState } from "react";
import { BookOpen, Eye, EyeOff, Feather, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

type AccountRole = "author" | "reader";

type Mode = "login" | "register" | "forgot" | "reset";

export default function Login() {
  const { user, login, register, requestPasswordReset, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";
  const initialMode: Mode = searchParams.get("mode") === "reset" && resetToken
    ? "reset"
    : searchParams.get("mode") === "register" ? "register" : "login";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [role, setRole] = useState<AccountRole>(searchParams.get("role") === "author" ? "author" : "reader");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackOk, setFeedbackOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: Mode) => { setMode(next); setFeedback(""); setFeedbackOk(false); };

  useEffect(() => {
    if (user) navigate(`/profile/${user.role}/${user.id}`);
  }, [navigate, user]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(""); setFeedbackOk(false);
    const fail = (message: string) => setFeedback(message);

    if (mode !== "reset" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      return fail("Informe um e-mail válido.");
    }
    if (mode === "register" && name.trim().length < 3) {
      return fail("Escolha um nome de exibição com pelo menos 3 caracteres.");
    }
    if (mode !== "forgot" && password.length < 8) {
      return fail("A senha precisa ter pelo menos 8 caracteres.");
    }
    if ((mode === "register" || mode === "reset") && password !== confirmPassword) {
      return fail("As senhas não coincidem. Confira e tente de novo.");
    }
    if (mode === "register" && !acceptedTerms) {
      return fail("Para criar a conta, aceite os Termos e a Política de Privacidade.");
    }
    if (mode === "register" && !ageConfirmed) {
      return fail("Para criar a conta, confirme que você tem 13 anos ou mais.");
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const result = await login(email.trim(), password);
        if (!result.success) fail(result.message || "E-mail ou senha não conferem.");
        return;
      }
      if (mode === "register") {
        const result = await register(name.trim(), email.trim(), password, role, ageConfirmed);
        if (!result.success) fail(result.message || "Não foi possível criar sua conta.");
        return;
      }
      if (mode === "forgot") {
        const result = await requestPasswordReset(email.trim());
        setFeedbackOk(result.success);
        setFeedback(result.message || "Se este e-mail tiver uma conta, tentamos enviar o link de recuperação. Se não chegar em alguns minutos, fale pelo formulário de contato.");
        return;
      }
      const result = await resetPassword(resetToken, password);
      if (result.success) {
        setFeedbackOk(true);
        setFeedback(result.message || "Senha redefinida. Agora é só entrar.");
        setPassword(""); setConfirmPassword("");
        setTimeout(() => switchMode("login"), 1600);
      } else {
        fail(result.message || "Não foi possível redefinir a senha.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isAuthor = role === "author";

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-universo-fundo text-slate-100">

      <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden px-[10%] py-20 lg:flex"><span className="uh-ideograma right-4 top-8 text-[15rem]" aria-hidden="true">書</span>
          <div className="relative">
            <p className="uh-eyebrow flex items-center gap-4 text-slate-400"><span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true"/>
              Universo de Histórias
            </p>
            <h1 className="mt-10 max-w-lg text-6xl font-black">
              Toda história merece um <span className="uh-mito">lugar.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-300">
              Descubra mundos, acompanhe artesãos e publique o próximo capítulo da sua jornada.
            </p>
          </div>
          <div className="relative grid grid-cols-2 gap-4 text-sm">
            <div className="border-t border-white/20 pt-5"><BookOpen className="mb-3 text-[#e8422e]" /><strong className="block">Leitores</strong><span className="mt-1 block text-slate-400">Encontre sua próxima leitura.</span></div>
            <div className="border-t border-white/20 pt-5"><Feather className="mb-3 text-[#e8422e]" /><strong className="block">Artesãos</strong><span className="mt-1 block text-slate-400">Tire o selo das suas histórias e capítulos.</span></div>
          </div>
        </section>

        <section className="uh-faixa-papel flex items-center justify-center px-[7%] py-16 sm:py-20">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 lg:hidden"><span className="uh-selo h-11 w-11 text-lg font-black" aria-hidden="true">史</span><span className="font-bold">Universo de Histórias</span></div>
            <div className="mb-10 flex border-b border-[#12140f]/25 text-sm font-semibold">
              {(["login", "register"] as const).map((item) => <button key={item} type="button" onClick={() => switchMode(item)} className={`flex-1 px-4 py-3 transition ${mode === item ? "border-b-2 border-[#e8422e] text-[#12140f]" : "text-slate-500 hover:text-[#12140f]"}`}>{item === "login" ? "Entrar" : "Criar conta"}</button>)}
            </div>
            <div className="mb-7">
              <p className="text-sm font-medium text-teal-300">{mode === "login" ? "Que bom ter você de volta" : mode === "register" ? "Comece seu pavilhão" : mode === "forgot" ? "Recuperar acesso" : "Nova senha"}</p>
              <h2 className="mt-2 text-3xl font-bold">{mode === "login" ? "Acesse sua biblioteca" : mode === "register" ? "Crie seu perfil" : mode === "forgot" ? "Esqueci minha senha" : "Defina uma nova senha"}</h2>
              <p className="mt-2 text-[#575b45]">{mode === "login" ? "Use os dados da sua conta para continuar." : mode === "register" ? "Leitores e autores usam o mesmo acesso seguro." : mode === "forgot" ? "Informe seu e-mail e tentamos enviar um link para redefinir a senha. O envio ainda está em implantação: se o link não chegar, fale pelo formulário de contato que a gente ajuda a recuperar o acesso." : "Escolha uma senha com pelo menos 8 caracteres."}</p>
            </div>

            {mode === "register" && <div className="mb-6 grid grid-cols-2 gap-3"><button type="button" onClick={() => setRole("reader")} className={`rounded-2xl border p-4 text-left transition ${!isAuthor ? "border-teal-300 bg-teal-300/10" : "border-[#12140f]/20 bg-[#12140f]/[.04] hover:border-white/25"}`}><Eye className="mb-2 text-teal-300" size={20}/><strong className="block">Leitor</strong><span className="text-xs text-[#575b45]">Explorar e acompanhar.</span></button><button type="button" onClick={() => setRole("author")} className={`rounded-2xl border p-4 text-left transition ${isAuthor ? "border-orange-300 bg-orange-300/10" : "border-[#12140f]/20 bg-[#12140f]/[.04] hover:border-white/25"}`}><Feather className="mb-2 text-orange-300" size={20}/><strong className="block">Autor</strong><span className="text-xs text-[#575b45]">Criar e publicar.</span></button></div>}

            <form onSubmit={submit} className="space-y-4">
              {mode === "register" && <label className="block text-sm font-medium text-[#3a3c33]">Nome de exibição<div className="relative mt-2"><UserRound className="absolute left-4 top-3.5 text-slate-500" size={18}/><input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={50} className="w-full rounded-xl border border-[#12140f]/20 bg-slate-900/70 py-3 pl-11 pr-12 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20" placeholder="Como as pessoas vão conhecer você?" required /></div></label>}
              {mode !== "reset" && <label className="block text-sm font-medium text-[#3a3c33]">E-mail<div className="relative mt-2"><Mail className="absolute left-4 top-3.5 text-slate-500" size={18}/><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="w-full rounded-xl border border-[#12140f]/20 bg-slate-900/70 py-3 pl-11 pr-12 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20" placeholder="voce@exemplo.com" required /></div></label>}
              {mode !== "forgot" && <label className="block text-sm font-medium text-[#3a3c33]">{mode === "reset" ? "Nova senha" : "Senha"}<div className="relative mt-2"><LockKeyhole className="absolute left-4 top-3.5 text-slate-500" size={18}/><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} className="w-full rounded-xl border border-[#12140f]/20 bg-slate-900/70 py-3 pl-11 pr-12 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20" placeholder="Mínimo de 8 caracteres" required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} className="absolute right-3 top-3 rounded-lg p-0.5 text-[#575b45] hover:text-white">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>}
              {(mode === "register" || mode === "reset") && <label className="block text-sm font-medium text-[#3a3c33]">Confirmar senha<div className="relative mt-2"><LockKeyhole className="absolute left-4 top-3.5 text-slate-500" size={18}/><input type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} className="w-full rounded-xl border border-[#12140f]/20 bg-slate-900/70 py-3 pl-11 pr-12 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20" placeholder="Repita a senha" required /></div></label>}
              {mode === "login" && <div className="text-right"><button type="button" onClick={() => switchMode("forgot")} className="text-sm font-semibold text-teal-300 hover:text-teal-200">Esqueci minha senha</button></div>}
              {mode === "register" && <label className="flex items-start gap-3 text-sm text-[#575b45]"><input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-1 h-4 w-4 accent-amber-600" /><span>Li e aceito os <Link to="/termos" target="_blank" className="font-semibold text-teal-300 hover:text-teal-200">Termos de uso</Link>, as <Link to="/regras" target="_blank" className="font-semibold text-teal-300 hover:text-teal-200">Regras de publicação</Link> e a <Link to="/privacidade" target="_blank" className="font-semibold text-teal-300 hover:text-teal-200">Política de Privacidade</Link>.</span></label>}
              {mode === "register" && <label className="flex items-start gap-3 text-sm text-[#575b45]"><input type="checkbox" checked={ageConfirmed} onChange={(event) => setAgeConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-amber-600" /><span>Confirmo que tenho <strong>13 anos ou mais</strong>. Não pedimos nem guardamos sua data de nascimento.</span></label>}
              {feedback && <p role="alert" className={`rounded-xl border px-4 py-3 text-sm ${feedbackOk ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" : "border-rose-400/30 bg-rose-400/10 text-rose-100"}`}>{feedback}</p>}
              <button disabled={submitting} className="w-full rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 px-4 py-3.5 font-bold text-white shadow-lg shadow-amber-950/50 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Aguarde..." : mode === "login" ? "Entrar no Universo" : mode === "register" ? `Criar conta de ${isAuthor ? "autor" : "leitor"}` : mode === "forgot" ? "Enviar link de recuperação" : "Redefinir senha"}</button>
            </form>
            <p className="mt-6 text-center text-sm text-[#575b45]">{mode === "login" ? <>Ainda não faz parte? <button type="button" onClick={() => switchMode("register")} className="font-semibold text-teal-300 hover:text-teal-200">Crie sua conta</button></> : mode === "register" ? <>Já tem uma conta? <button type="button" onClick={() => switchMode("login")} className="font-semibold text-teal-300 hover:text-teal-200">Entrar</button></> : <button type="button" onClick={() => switchMode("login")} className="font-semibold text-teal-300 hover:text-teal-200">Voltar para entrar</button>}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
