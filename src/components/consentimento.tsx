import type { ReactNode } from "react";
export function Consentimento({ marcado, aoMudar, children }: { marcado: boolean; aoMudar: (v: boolean) => void; children: ReactNode }) {
  return <label className="flex items-start gap-3 rounded-controle border border-campo bg-white p-4"><input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-tinta" /><span>{children}</span></label>;
}
