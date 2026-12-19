// Aviso sonoro do painel (PAIN-02). O navegador só libera o som depois de um clique,
// por isso o contexto de áudio nasce no botão "Ativar som de novos pedidos".
let contexto: AudioContext | null = null;

type Nota = { frequencia: number; inicio: number; duracao: number };

function tocar(notas: Nota[], volume = 0.18) {
  if (!contexto || contexto.state !== "running") return;
  const agora = contexto.currentTime;
  for (const nota of notas) {
    const oscilador = contexto.createOscillator();
    const ganho = contexto.createGain();
    oscilador.type = "triangle";
    oscilador.frequency.value = nota.frequencia;
    // Ataque e queda curtos, para soar como um sino e não como um apito.
    ganho.gain.setValueAtTime(0.0001, agora + nota.inicio);
    ganho.gain.exponentialRampToValueAtTime(volume, agora + nota.inicio + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + nota.inicio + nota.duracao);
    oscilador.connect(ganho).connect(contexto.destination);
    oscilador.start(agora + nota.inicio);
    oscilador.stop(agora + nota.inicio + nota.duracao + 0.05);
  }
}

/** Liga o som; precisa ser chamado dentro de um clique. Devolve false se o navegador não tiver áudio. */
export async function ativarSom(): Promise<boolean> {
  const Contexto =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Contexto) return false;
  contexto ??= new Contexto();
  if (contexto.state === "suspended") await contexto.resume();
  tocar([{ frequencia: 880, inicio: 0, duracao: 0.25 }], 0.12);
  return contexto.state === "running";
}

export function desativarSom() {
  void contexto?.suspend();
}

/** Pedido novo: duas notas subindo, como a campainha de balcão. */
export function somDePedido() {
  tocar([
    { frequencia: 784, inicio: 0, duracao: 0.35 },
    { frequencia: 1175, inicio: 0.16, duracao: 0.6 },
  ]);
}

/** Chamado da mesa: três toques iguais e curtos. */
export function somDeChamado() {
  tocar([
    { frequencia: 988, inicio: 0, duracao: 0.18 },
    { frequencia: 988, inicio: 0.22, duracao: 0.18 },
    { frequencia: 988, inicio: 0.44, duracao: 0.3 },
  ]);
}
