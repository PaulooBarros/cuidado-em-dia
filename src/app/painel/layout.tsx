import type { Metadata } from "next";
import { Painel } from "@/components/dados-painel";
export const metadata: Metadata = { title: "Painel da família" };
export default function LayoutPainel({ children }: { children: React.ReactNode }) { return <Painel>{children}</Painel>; }
