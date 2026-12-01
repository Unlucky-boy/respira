/**
 * Ensō do projeto arquitetural, usado como indicador de progresso: o traço
 * fecha o círculo conforme o estudante responde. Sem progresso, desenha-se em
 * loop (carregando). O pequeno vão final lembra o ensō aberto do deck.
 */
interface Props {
  progresso?: number;
  tamanho?: number;
  rotulo: string;
}

const RAIO = 40;
const COMPRIMENTO = 2 * Math.PI * RAIO * 0.94;

export function Enso({ progresso, tamanho = 120, rotulo }: Props) {
  const desenhando = progresso === undefined;
  const deslocamento = desenhando ? 0 : COMPRIMENTO * (1 - Math.min(1, Math.max(0, progresso)));
  const decorativo = rotulo === '';
  const papelDeProgresso = decorativo
    ? { 'aria-hidden': true }
    : desenhando
      ? { role: 'img' as const, 'aria-label': rotulo }
      : {
          role: 'progressbar' as const,
          'aria-label': rotulo,
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': Math.round((progresso ?? 0) * 100),
        };
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 100 100"
      className={desenhando ? 'enso enso-desenhando' : 'enso'}
      style={{ ['--comprimento' as string]: COMPRIMENTO }}
      {...papelDeProgresso}
    >
      <circle className="enso-trilho" cx="50" cy="50" r={RAIO} fill="none" strokeWidth="1.5" />
      <circle
        className="enso-traco"
        cx="50"
        cy="50"
        r={RAIO}
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${COMPRIMENTO} ${2 * Math.PI * RAIO}`}
        strokeDashoffset={deslocamento}
        transform="rotate(-80 50 50)"
      />
    </svg>
  );
}
