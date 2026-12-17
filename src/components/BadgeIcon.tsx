import { useState } from "react";
import type { Badge } from "../gamification";

// Arte própria do badge com fallback para o emoji do catálogo
// (se a imagem faltar/falhar, a conquista nunca fica invisível).
export default function BadgeIcon({ badge, size = 40 }: { badge: Badge; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!badge.image || failed) return <span style={{ fontSize: size * 0.7 }} aria-hidden>{badge.icon}</span>;
  return <img src={badge.image} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
}
