import { Escala } from './escala';

/**
 * Passo 4 do C4 nível 3: item de risco com valor >= limiar marca crise.
 * Item e limiar vêm da escala (configuráveis), por padrão item 9 do PHQ-9 >= 1.
 */
export class CrisePolicy {
  indicaRisco(escala: Escala, itens: number[]): boolean {
    if (escala.itemRisco === null || escala.limiarRisco === null) return false;
    const valor = itens[escala.itemRisco - 1];
    return valor !== undefined && valor >= escala.limiarRisco;
  }
}
