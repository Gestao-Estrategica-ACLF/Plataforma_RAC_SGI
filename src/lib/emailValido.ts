/** Um único endereço de e-mail (mesma regra usada pelo servidor nos lembretes) */
export const emailValido = (v?: string) => /^[^@\s,;<>"()]+@[^@\s,;<>"()]+\.[^@\s,;<>"()]+$/.test((v || '').trim());

/**
 * E-mail do responsável por uma ação: obrigatório enquanto ela está em aberto, pois é para ele que vão os lembretes.
 * Ação concluída ou cancelada pode ficar sem e-mail (documentos antigos), mas não com um e-mail inválido.
 */
export const emailDaAcaoOk = (email: string | undefined, status: string | undefined) =>
  emailValido(email) || (!(email || '').trim() && /^(conclu[ií]d|cancelad)/i.test((status || '').trim()));
