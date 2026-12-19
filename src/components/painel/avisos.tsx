"use client";

import { useEffect } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Aviso = { texto: string; tipo: "ok" | "atencao" | "erro"; id: number };

const ICONE = { ok: CircleCheck, atencao: Info, erro: CircleAlert };

/** Aviso no rodapé, que some sozinho depois de alguns segundos (ou fica, se for erro). */
export function Avisos({ aviso, onFechar }: { aviso: Aviso | null; onFechar: () => void }) {
  useEffect(() => {
    if (!aviso || aviso.tipo === "erro") return;
    const tempo = window.setTimeout(onFechar, 7000);
    return () => window.clearTimeout(tempo);
  }, [aviso, onFechar]);

  const Icone = aviso ? ICONE[aviso.tipo] : null;

  return (
    <div
      role={aviso?.tipo === "erro" ? "alert" : "status"}
      className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
    >
      {aviso && Icone ? (
        <p
          key={aviso.id}
          className={cn(
            "pointer-events-auto flex max-w-xl items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl motion-safe:animate-[subir_0.4s_var(--ease-brasa)_both]",
            aviso.tipo === "erro" && "border-destructive/50 bg-[#2a1512] text-creme",
            aviso.tipo === "atencao" && "border-ambar/50 bg-[#2a2012] text-creme",
            aviso.tipo === "ok" && "border-border bg-carvao-3 text-creme",
          )}
        >
          <Icone
            aria-hidden
            className={cn(
              "mt-0.5 size-5 shrink-0",
              aviso.tipo === "erro" ? "text-destructive" : aviso.tipo === "atencao" ? "text-ambar" : "text-aberto",
            )}
          />
          <span className="text-pretty">{aviso.texto}</span>
          <button
            type="button"
            onClick={onFechar}
            className="-my-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-full text-fumaca hover:bg-creme/10 hover:text-creme"
          >
            <X aria-hidden className="size-4" />
            <span className="sr-only">Fechar aviso</span>
          </button>
        </p>
      ) : null}
    </div>
  );
}
