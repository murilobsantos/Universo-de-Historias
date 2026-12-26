import { Link } from "react-router-dom";

export default function Support() {
  return (
    <main className="min-h-screen overflow-hidden bg-universo-fundo text-slate-100">
      <section className="relative px-[7%] pb-20 pt-28">
        <span className="uh-ideograma right-[2%] top-8 text-[14rem] sm:text-[20rem]" aria-hidden="true">支</span>
        <div className="relative max-w-3xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Apoiar — a fase da comunidade
          </p>
          <h1 className="mt-6 text-5xl font-black leading-[0.95] sm:text-7xl">
            O apoio vai <span className="uh-mito">direto pro autor.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
            Sem assinatura, sem pacote pago, sem corte da plataforma. Quem
            escreve pode deixar a própria chave Pix no pavilhão: aí aparece o
            botão “Apoiar o autor” nas histórias e no fim dos capítulos, e o
            leitor apoia direto pelo banco dele. O Universo não recebe, não
            repassa e não cobra taxa — o apoio vai 100% pro autor. A leitura
            continua gratuita para todo mundo, e as moedas do site seguem
            internas, ganhas lendo e publicando.
          </p>
        </div>
      </section>
      <section className="uh-faixa-papel relative overflow-hidden px-[7%] py-24">
        <span className="uh-ideograma right-[2%] top-6 text-[12rem]" aria-hidden="true">読</span>
        <p className="uh-eyebrow relative flex items-center gap-4 text-slate-400">
          <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
          Como apoiar hoje
        </p>
        <div className="relative mt-12 grid gap-12 md:grid-cols-3">
          {[
            ["01", "Leia e comente", "Comentário à margem do capítulo é o salário emocional do artesão — e o sinal que faz a história continuar."],
            ["02", "Publique", "Uma história aberta vale mais que qualquer apoio nesta fase: arquivo vivo atrai leitor, leitor atrai artesão. E quem publica pode receber apoio direto via Pix, sem a plataforma ficar com nada."],
            ["03", "Divulgue e relate", "Compartilhe uma obra que amou e avise quando algo quebrar. Os dois gestos constroem a plataforma."],
          ].map(([n, titulo, texto]) => (
            <article key={n} className="border-t border-[#12140f]/25 pt-6">
              <span className="uh-numeral text-2xl text-[#e8422e]">{n}</span>
              <h2 className="mt-3 text-3xl font-black">{titulo}</h2>
              <p className="mt-3 leading-7 text-slate-400">{texto}</p>
            </article>
          ))}
        </div>
        <div className="relative mt-14 flex flex-wrap items-center gap-6">
          <Link to="/home" className="uh-enso" aria-label="Explorar o arquivo"><span aria-hidden="true">↗</span></Link>
          <Link to="/contact" className="font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4">
            Enviar uma sugestão ↗
          </Link>
        </div>
      </section>
    </main>
  );
}
