import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, RefreshCw } from "lucide-react";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type Stage = {
  key: string;
  label: string;
  visitors: number;
  pctOfPrevious: number | null;
  pctOfVisitors: number | null;
};

type OriginBucket = {
  origin: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referrerHost: string;
  visitors: number;
  openedStory: number;
  startedChapter: number;
  signedUp: number;
  returned: number;
  chapterRate: number | null;
  signupRate: number | null;
  returnRate: number | null;
};

type Stats = {
  pageviews: { last24h: number; last7d: number; last30d: number };
  byPath: { path: string; views: number }[];
  byDay: { day: string; views: number }[];
  users: number;
  stories: number;
  generatedAt: string;
  funnel: {
    windowDays: number;
    since: string | null;
    uniqueVisitors: number;
    stages: Stage[];
    chaptersRead: {
      total: number;
      readers: number;
      avgPerReader: number | null;
      avgPerVisitor: number | null;
      maxPerVisitor: number;
    };
    returnedVisitors: number;
    returnRate: number | null;
    byOrigin: OriginBucket[];
    legacyPageviews: number;
  };
};

const fmtPct = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : `${value.toLocaleString("pt-BR")}%`;

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "—";

// Painel do funil de leitura: só admin ou a conta editorial (o servidor
// decide em GET /api/stats; sem permissão, a API responde 403 e nada vaza).
export default function AdminAnalytics() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(API_ENDPOINTS.STATS, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? "Esta conta não tem permissão para ver as estatísticas. Entre com a conta de administração ou editorial."
            : data?.message || "Não foi possível carregar as estatísticas.",
        );
      }
      setStats(data as Stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar as estatísticas.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-universo-fundo text-slate-300">
        <Loader2 className="animate-spin" />
      </div>
    );
  }
  if (!user) {
    return (
      <main className="grid min-h-screen place-items-center bg-universo-fundo p-6 text-center text-slate-100">
        <div>
          <span className="uh-selo mx-auto h-10 w-10 text-lg font-black" aria-hidden="true">史</span>
          <h1 className="mt-5 text-2xl font-black">Funil de leitura</h1>
          <p className="mt-2 text-slate-400">
            Entre com a conta de administração ou editorial para ver as estatísticas.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block border border-[#e8422e] px-5 py-3 text-sm font-bold text-slate-100 transition hover:bg-[#e8422e]"
          >
            Entrar
          </Link>
        </div>
      </main>
    );
  }

  const funnel = stats?.funnel;
  const maxDayViews = Math.max(1, ...(stats?.byDay.map((d) => d.views) || [1]));

  return (
    <main className="min-h-screen bg-universo-fundo text-slate-100">
      <section className="relative overflow-hidden px-[7%] pb-14 pt-14 sm:pt-20">
        <span className="uh-ideograma right-[2%] top-4 text-[12rem] sm:text-[16rem]" aria-hidden="true">史</span>
        <div className="relative max-w-5xl">
          <p className="uh-eyebrow flex items-center gap-4 text-slate-300">
            <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
            Administração — medição anônima do arquivo
          </p>
          <h1 className="mt-5 text-5xl font-black leading-[0.95] sm:text-6xl">
            Funil de <span className="uh-mito">leitura.</span>
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-slate-400">
            Quantos visitantes únicos chegam, abrem uma história, iniciam um capítulo,
            concluem cadastro e voltam em outro dia — últimos {funnel?.windowDays ?? 30} dias,
            sem IP, sem fingerprint, sem vincular medição a conta.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void load()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 border border-white/25 px-4 py-2 text-sm font-bold transition hover:border-[#e8422e] disabled:opacity-60"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              Atualizar
            </button>
            {stats && (
              <span className="text-xs text-slate-500">
                Gerado em {new Date(stats.generatedAt).toLocaleString("pt-BR")}
              </span>
            )}
            <Link
              to="/admin/denuncias"
              className="text-sm font-bold underline decoration-[#e8422e] decoration-2 underline-offset-4"
            >
              Fila de denúncias
            </Link>
          </div>

          {error && (
            <p role="alert" className="mt-6 border-l-2 border-[#e8422e] px-4 py-2 font-bold text-slate-100">
              {error}
            </p>
          )}
          {!stats && !error && (
            <p className="mt-10 inline-flex items-center gap-2 text-slate-400">
              <Loader2 size={16} className="animate-spin" /> Carregando o funil…
            </p>
          )}

          {stats && funnel && (
            <dl className="mt-12 grid grid-cols-2 border-t border-white/15 lg:grid-cols-4">
              {[
                ["Visitantes únicos (30d)", funnel.uniqueVisitors],
                ["Pageviews (7d / 30d)", `${stats.pageviews.last7d} / ${stats.pageviews.last30d}`],
                ["Contas cadastradas", stats.users],
                ["Histórias publicadas", stats.stories],
                ["Capítulos lidos (distintos)", funnel.chaptersRead.total],
                [
                  "Capítulos por leitor",
                  funnel.chaptersRead.avgPerReader === null
                    ? "—"
                    : funnel.chaptersRead.avgPerReader.toLocaleString("pt-BR"),
                ],
                ["Voltaram outro dia", `${funnel.returnedVisitors} (${fmtPct(funnel.returnRate)})`],
                ["Pageviews (24h)", stats.pageviews.last24h],
              ].map(([label, value]) => (
                <div key={String(label)} className="border-b border-r border-white/15 px-4 py-5 first:pl-0">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</dt>
                  <dd className="mt-2 text-3xl font-black">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {stats && funnel && (
        <section className="uh-faixa-papel px-[7%] py-16 sm:py-20">
          <div className="max-w-5xl">
            <p className="uh-eyebrow flex items-center gap-4">
              <span className="inline-block h-px w-10 bg-[#e8422e]" aria-hidden="true" />
              Etapa a etapa — visitantes únicos
            </p>
            <h2 className="mt-4 text-4xl font-black">Quem chega, quem fica.</h2>

            {funnel.uniqueVisitors === 0 ? (
              <p className="mt-8 border-t border-[#12140f]/25 pt-6 leading-7">
                Ainda nenhum visitante identificado na janela. O funil começa a contar
                a partir da primeira visita com a medição nova
                {funnel.since ? ` (desde ${fmtDate(funnel.since)})` : ""}.
              </p>
            ) : (
              <ol className="mt-10">
                {funnel.stages.map((stage, index) => (
                  <li key={stage.key} className="border-t border-[#12140f]/25 py-5">
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="uh-numeral text-xl text-[#e8422e]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-lg font-black">{stage.label}</span>
                      <span className="text-3xl font-black">{stage.visitors}</span>
                      <span className="text-sm">
                        {fmtPct(stage.pctOfVisitors)} dos visitantes
                        {stage.pctOfPrevious !== null && (
                          <>
                            {" · "}
                            <strong className="text-[#b02e1e]">
                              {fmtPct(stage.pctOfPrevious)} da etapa anterior
                            </strong>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="mt-3 h-[3px] w-full bg-[#12140f]/15" aria-hidden="true">
                      <div
                        className="h-full bg-[#12140f]"
                        style={{ width: `${Math.min(100, stage.pctOfVisitors ?? 0)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            )}

            <p className="mt-6 max-w-3xl text-sm leading-6">
              Leitura do funil: “abriram história” inclui quem chegou direto num capítulo;
              “capítulos lidos” conta capítulos distintos abertos por visitante
              (máximo de {funnel.chaptersRead.maxPerVisitor} por visitante na janela);
              “voltaram” é o mesmo navegador em dias diferentes (America/Sao_Paulo).
              Cadastro é o evento anônimo de conclusão — não diz qual conta foi criada,
              e nem todo cadastro passa antes por um capítulo, então essa etapa pode
              não ser subconjunto da anterior.
            </p>

            <h2 className="mt-16 text-4xl font-black">De onde vieram.</h2>
            <p className="mt-3 max-w-3xl leading-7">
              Origem da primeira chegada atribuível na janela: UTM do link tem prioridade
              sobre o site de referência; sem nenhum dos dois, “direto”. Use
              <code className="mx-1 bg-[#12140f]/10 px-1.5 py-0.5 text-sm">?utm_source=reddit&amp;utm_medium=post&amp;utm_campaign=relancamento</code>
              nos links de divulgação para separar cada canal.
            </p>
            {funnel.byOrigin.length === 0 ? (
              <p className="mt-6 border-t border-[#12140f]/25 pt-6">Sem origens registradas ainda.</p>
            ) : (
              <div className="mt-8 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-y border-[#12140f]/40 text-[11px] uppercase tracking-[0.16em]">
                      <th className="py-3 pr-4 font-bold">Origem</th>
                      <th className="py-3 pr-4 font-bold">Visitantes</th>
                      <th className="py-3 pr-4 font-bold">Iniciaram capítulo</th>
                      <th className="py-3 pr-4 font-bold">Cadastraram</th>
                      <th className="py-3 font-bold">Voltaram</th>
                    </tr>
                  </thead>
                  <tbody>
                    {funnel.byOrigin.map((bucket) => (
                      <tr
                        key={`${bucket.origin}-${bucket.utmMedium}-${bucket.utmCampaign}-${bucket.referrerHost}`}
                        className="border-b border-[#12140f]/20"
                      >
                        <td className="py-3 pr-4">
                          <strong className="font-black">{bucket.origin}</strong>
                          {(bucket.utmMedium || bucket.utmCampaign) && (
                            <span className="block text-xs">
                              {[bucket.utmMedium, bucket.utmCampaign].filter(Boolean).join(" · ")}
                            </span>
                          )}
                          {bucket.utmSource && bucket.referrerHost && (
                            <span className="block text-xs">via {bucket.referrerHost}</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-base font-black">{bucket.visitors}</td>
                        <td className="py-3 pr-4">
                          {bucket.startedChapter} ({fmtPct(bucket.chapterRate)})
                        </td>
                        <td className="py-3 pr-4">
                          {bucket.signedUp} ({fmtPct(bucket.signupRate)})
                        </td>
                        <td className="py-3">
                          {bucket.returned} ({fmtPct(bucket.returnRate)})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-16 grid gap-12 md:grid-cols-2">
              <div>
                <h2 className="text-3xl font-black">Pageviews por dia</h2>
                <p className="mt-2 text-sm">Últimos 14 dias (America/Sao_Paulo), incluindo visitas sem identificador.</p>
                {stats.byDay.length === 0 ? (
                  <p className="mt-6 border-t border-[#12140f]/25 pt-6">Sem pageviews no período.</p>
                ) : (
                  <ul className="mt-6">
                    {stats.byDay.map((day) => (
                      <li key={day.day} className="flex items-center gap-3 border-t border-[#12140f]/20 py-2 text-sm">
                        <span className="w-24 shrink-0 tabular-nums">
                          {day.day.split("-").reverse().join("/")}
                        </span>
                        <span className="h-[3px] flex-1 bg-[#12140f]/15" aria-hidden="true">
                          <span
                            className="block h-full bg-[#12140f]"
                            style={{ width: `${(day.views / maxDayViews) * 100}%` }}
                          />
                        </span>
                        <strong className="w-10 text-right tabular-nums">{day.views}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h2 className="text-3xl font-black">Páginas mais vistas</h2>
                <p className="mt-2 text-sm">Últimos 30 dias, telas de administração fora da contagem.</p>
                {stats.byPath.length === 0 ? (
                  <p className="mt-6 border-t border-[#12140f]/25 pt-6">Sem pageviews no período.</p>
                ) : (
                  <ol className="mt-6">
                    {stats.byPath.slice(0, 10).map((row) => (
                      <li
                        key={row.path}
                        className="flex items-baseline justify-between gap-4 border-t border-[#12140f]/20 py-2 text-sm"
                      >
                        <span className="break-all">{row.path}</span>
                        <strong className="tabular-nums">{row.views}</strong>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <p className="mt-16 border-t border-[#12140f]/25 pt-6 text-sm leading-6">
              <span className="uh-selo mr-3 inline-grid h-6 w-6 align-middle text-[11px] font-black" aria-hidden="true">史</span>
              Migração: o funil vale dos eventos com identificador anônimo em diante
              {funnel.since ? ` (primeiro em ${fmtDate(funnel.since)})` : ""}.
              {funnel.legacyPageviews > 0 &&
                ` Na janela há ${funnel.legacyPageviews} pageviews antigos sem identificador — eles contam nos totais acima, mas não têm como entrar no funil.`}{" "}
              Bots ficam fora do funil; limpar os dados do navegador gera um visitante novo,
              então “únicos” é aproximação honesta, não censo.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
