import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { Toaster } from "sonner";
import { RegistrarSw } from "@/components/registrar-sw";
import { Sincronizador } from "@/components/sincronizador";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({ variable: "--font-atkinson", subsets: ["latin"], adjustFontFallback: false });

export const metadata: Metadata = {
  title: { default: "Cuidado em dia", template: "%s | Cuidado em dia" },
  description: "Remédios com foto, cor e voz para quem não lê. Registros organizados para a família e para a consulta.",
};
export const viewport: Viewport = { themeColor: "#faf7f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={atkinson.variable}>
      <body>
        {children}
        <Sincronizador />
        <RegistrarSw />
        <Toaster position="top-center" toastOptions={{ duration: 7000, style: { fontFamily: "inherit", fontSize: "1rem" } }} />
      </body>
    </html>
  );
}
