import { useState } from "react";
import { Link } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";

// Contato real: formulário interno que grava a mensagem e avisa a
// moderação no sino. Enquanto não há domínio/caixa de e-mail da casa,
// nenhum endereço morto é divulgado aqui.
export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("duvida");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setFeedback("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.CONTACT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), category, message: message.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.message || "Não foi possível enviar agora. Tente de novo em alguns minutos.");
      setSent(true);
      setFeedback(data.message || "Mensagem registrada.");
      setMessage("");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Não foi possível enviar agora.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-20 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">信</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Contato — a carta
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            Escreva para o <span className="uh-mito">arquivo.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
            A mensagem fica registrada aqui dentro e a moderação é avisada na
            hora. Respondemos pelo e-mail que você informar — somos um projeto
            pequeno, então pode levar alguns dias.
          </p>
          <form onSubmit={submit} className="mt-10 max-w-xl space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-bold">
                Seu nome <span className="font-normal text-slate-400">(opcional)</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" className="mt-2 w-full border border-white/25 bg-white/5 px-4 py-3 font-normal text-slate-100 outline-none focus:border-[#e8422e]" placeholder="Como podemos te chamar" />
              </label>
              <label className="block text-sm font-bold">
                Seu e-mail
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="email" className="mt-2 w-full border border-white/25 bg-white/5 px-4 py-3 font-normal text-slate-100 outline-none focus:border-[#e8422e]" placeholder="voce@exemplo.com" />
              </label>
            </div>
            <label className="block text-sm font-bold">
              Assunto
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-2 w-full border border-white/25 bg-[#171913] px-4 py-3 font-normal text-slate-100 outline-none focus:border-[#e8422e]">
                <option value="duvida">Dúvida</option>
                <option value="problema">Problema no site</option>
                <option value="direitos-privacidade">Direitos e privacidade</option>
                <option value="outro">Outro assunto</option>
              </select>
            </label>
            <label className="block text-sm font-bold">
              Mensagem
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} maxLength={4000} rows={6} className="mt-2 w-full border border-white/25 bg-white/5 px-4 py-3 font-normal leading-7 text-slate-100 outline-none focus:border-[#e8422e]" placeholder="Conte com contexto: a página, o que esperava acontecer e o que aconteceu." />
            </label>
            <button type="submit" disabled={sending} className="bg-[#e8422e] px-6 py-3.5 font-bold text-white transition hover:bg-[#c93420] disabled:cursor-not-allowed disabled:opacity-60">
              {sending ? "Enviando…" : "Enviar mensagem"}
            </button>
            {feedback && (
              <p role="status" className={`border-l-2 px-4 py-2 text-sm leading-6 ${sent ? "border-[#e8422e] text-slate-200" : "border-rose-400 text-rose-200"}`}>
                {feedback}
              </p>
            )}
          </form>
        </div>
      </section>
      <section className="uh-faixa-papel px-[7%] py-20">
        <div className="grid gap-12 md:grid-cols-2">
          <article className="border-t border-[#12140f]/25 pt-6">
            <span className="uh-numeral text-2xl text-[#e8422e]">01</span>
            <h2 className="mt-3 text-3xl font-black">Relate com contexto</h2>
            <p className="mt-3 leading-7 text-slate-400">
              Diga a página, o que esperava acontecer e o que aconteceu.
              Relato com contexto é conserto rápido. Perdeu o acesso à conta e
              o link de recuperação não chegou? Escreva por aqui também.
            </p>
          </article>
          <article className="border-t border-[#12140f]/25 pt-6">
            <span className="uh-numeral text-2xl text-[#e8422e]">02</span>
            <h2 className="mt-3 text-3xl font-black">Direitos e privacidade</h2>
            <p className="mt-3 leading-7 text-slate-400">
              Pedidos de remoção de conteúdo, direitos autorais e exclusão de
              dados também vão por este formulário, no assunto “Direitos e
              privacidade”. Veja os{" "}
              <Link to="/termos" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
                termos
              </Link>{" "}
              e a{" "}
              <Link to="/privacidade" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
                privacidade
              </Link>
              .
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
