"use client";

import { useEffect } from "react";
import { TelaDeAviso } from "@/components/cardapio/estados";
import { Button } from "@/components/ui/button";

export default function ErroPedidos({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <TelaDeAviso
      titulo="Não foi possível abrir os pedidos da mesa"
      acao={
        <Button size="lg" onClick={() => retry()}>
          Tentar de novo
        </Button>
      }
    >
      <p>Confira a internet do celular e tente de novo. Se continuar, peça ajuda à equipe.</p>
    </TelaDeAviso>
  );
}
