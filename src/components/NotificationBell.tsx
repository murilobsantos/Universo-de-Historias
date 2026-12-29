import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { API_ENDPOINTS } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

type NotificationItem = {
  _id: string;
  type: string;
  storyId: string | null;
  storyTitle: string;
  chapterId: number | null;
  authorName?: string;
  chapterTitle: string;
  title?: string;
  body?: string;
  link?: string;
  readAt: string | null;
  createdAt: string;
};

// Sino de avisos: capítulo novo (história favoritada ou autor seguido),
// obra nova de autor seguido, boas-vindas do cadastro e avisos do
// sistema (atualização/manutenção). Busca ao montar
// e ao abrir o painel (sem polling); some para deslogado e em erro de
// rede o header continua de pé, só sem selo.
export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await fetch(API_ENDPOINTS.NOTIFICATIONS, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data.notifications)) setItems(data.notifications);
      if (typeof data.unreadCount === "number") setUnread(data.unreadCount);
    } catch {
      /* aviso é opcional: silêncio em erro de rede */
    }
  }, []);

  useEffect(() => {
    if (user) void load();
    else { setItems([]); setUnread(0); setOpen(false); }
  }, [user, load]);

  // Fecha ao clicar fora ou apertar Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void load();
  };

  const openItem = async (item: NotificationItem) => {
    setOpen(false);
    if (!item.readAt) {
      setItems((current) => current.map((entry) =>
        entry._id === item._id ? { ...entry, readAt: new Date().toISOString() } : entry));
      setUnread((current) => Math.max(0, current - 1));
      const token = localStorage.getItem("token");
      if (token) {
        fetch(API_ENDPOINTS.NOTIFICATION_READ(item._id), {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => { /* marcar lida não pode travar a leitura */ });
      }
    }
    if (item.type === "welcome" || item.type === "system") {
      navigate(item.link && item.link.startsWith("/") ? item.link : "/home");
    } else {
      navigate(item.type === "new_story" || !item.chapterId
        ? `/story/${item.storyId}`
        : `/story/${item.storyId}/chapter/${item.chapterId}`);
    }
  };

  const markAllRead = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setItems((current) => current.map((entry) => ({ ...entry, readAt: entry.readAt || new Date().toISOString() })));
    setUnread(0);
    try {
      await fetch(API_ENDPOINTS.NOTIFICATIONS_READ_ALL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      void load();
    }
  };

  return (
    <div ref={rootRef} className="relative ml-auto shrink-0 md:ml-0">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `Avisos, ${unread} não lidos` : "Avisos"}
        aria-expanded={open}
        className="relative grid h-11 w-11 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-slate-100"
      >
        <Bell size={19} className={unread > 0 ? "uh-sino-balanco" : undefined} />
        {unread > 0 && (
          <span className="uh-sino-selo absolute right-1 top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#e8422e] px-1 text-[11px] font-black leading-none text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="uh-painel-entra absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] border border-white/15 bg-[#171913] shadow-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <p className="uh-eyebrow text-slate-300">Avisos</p>
            {unread > 0 && (
              <button type="button" onClick={() => void markAllRead()} className="text-xs font-bold text-slate-300 underline decoration-[#e8422e] decoration-2 underline-offset-4 hover:text-slate-100">
                Marcar todas como lidas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm leading-6 text-slate-400">
              Nenhum aviso ainda. Favorite uma história ou siga um autor e avisamos aqui quando sair capítulo ou obra nova.
            </p>
          ) : (
            <ul className="max-h-[min(24rem,70vh)] divide-y divide-white/10 overflow-y-auto">
              {items.map((item) => (
                <li key={item._id}>
                  <button
                    type="button"
                    onClick={() => void openItem(item)}
                    className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-white/5"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.readAt ? "bg-white/15" : "bg-[#e8422e]"}`}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm leading-5 text-slate-200">
                        {item.type === "welcome" || item.type === "system" ? (
                          <strong className="font-bold text-slate-100">{item.title || "Aviso do Universo"}</strong>
                        ) : item.type === "new_story" ? (
                          <>Obra nova{item.authorName ? <> de <strong className="font-bold text-slate-100">{item.authorName}</strong></> : ""}</>
                        ) : (
                          <>Capítulo novo em <strong className="font-bold text-slate-100">{item.storyTitle}</strong></>
                        )}
                      </span>
                      <span className={`mt-0.5 block text-sm text-slate-400 ${item.type === "welcome" || item.type === "system" ? "leading-5" : "truncate"}`}>
                        {item.type === "welcome" || item.type === "system"
                          ? item.body
                          : item.type === "new_story" ? item.storyTitle : (item.chapterTitle || `Capítulo ${item.chapterId}`)}
                      </span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
