// Folha com os QR codes das mesas para imprimir, recortar e colar (MESA-02).
import { escapar } from "./impressao";
import { svgDoQr } from "./qr";

export type MesaNaFolha = { nome: string; link: string };

/** Página A4 com seis etiquetas por folha; cada uma traz o nome da mesa e o QR com o código dela. */
export function htmlDaFolhaDeQr(nomeDaLoja: string, mesas: MesaNaFolha[], demonstracao: boolean): string {
  const etiquetas = mesas
    .map(
      (mesa) => `
    <section class="etiqueta">
      <p class="loja">${escapar(nomeDaLoja)}</p>
      <h1>${escapar(mesa.nome)}</h1>
      <div class="qr">${svgDoQr(mesa.link, `QR code da ${mesa.nome}`)}</div>
      <p class="instrucao">Aponte a câmera do celular para ver o cardápio, pedir e chamar o garçom.</p>
      ${demonstracao ? `<p class="aviso">Projeto demonstrativo · loja fictícia</p>` : ""}
    </section>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>QR codes das mesas · ${escapar(nomeDaLoja)}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #000; font: 14px/1.35 Arial, sans-serif; }
  .folha { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6mm; }
  .etiqueta {
    height: 88mm; padding: 5mm; border: 1px dashed #777; border-radius: 4mm;
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    break-inside: avoid; page-break-inside: avoid;
  }
  .loja { margin: 0; font-size: 12px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; }
  h1 { margin: 1mm 0 2mm; font-size: 26px; }
  .qr { width: 48mm; height: 48mm; }
  .qr svg { display: block; width: 100%; height: 100%; }
  .instrucao { margin: 3mm 0 0; max-width: 70mm; font-size: 12px; }
  .aviso { margin: 1.5mm 0 0; font-size: 10px; color: #444; }
</style>
</head>
<body>
  <main class="folha">${etiquetas}</main>
</body>
</html>`;
}
