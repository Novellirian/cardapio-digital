import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Bricolage_Grotesque, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Identidade visual (DT-21): letreiro condensado, texto grotesco e serifa itálica de acento.
const fonteTitulo = Big_Shoulders({
  variable: "--fonte-titulo",
  subsets: ["latin"],
  // Pesos fixos: o arquivo variável (com tamanho óptico) pesava quase 60 KB.
  weight: ["700", "800"],
  // O Next não tem as métricas desta fonte para gerar o substituto ajustado.
  adjustFontFallback: false,
  fallback: ["Arial Narrow", "sans-serif-condensed", "sans-serif"],
});

const fonteTexto = Bricolage_Grotesque({
  variable: "--fonte-texto",
  subsets: ["latin"],
});

const fonteSerifa = Instrument_Serif({
  variable: "--fonte-serifa",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  // Só aparece em detalhes ("&", palavras de destaque): não precisa entrar no carregamento inicial.
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Brasa & Fumaça Burger · Projeto demonstrativo",
    template: "%s · Brasa & Fumaça Burger",
  },
  description:
    "Cardápio digital com pedidos na mesa: o cliente lê o QR code, escolhe e pede pelo celular. Projeto demonstrativo com loja fictícia.",
};

export const viewport: Viewport = {
  themeColor: "#15110e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${fonteTitulo.variable} ${fonteTexto.variable} ${fonteSerifa.variable} antialiased`}
    >
      <body>
        <a
          href="#conteudo"
          className="fixed top-3 left-3 z-[70] -translate-y-24 rounded-full bg-creme px-4 py-2 font-semibold text-carvao focus-visible:translate-y-0"
        >
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
