/**
 * Avisos e confirmações da própria plataforma (substituem alert() e confirm() do navegador).
 *
 *   await avisar('Descrição do problema é obrigatória.');
 *   if (await confirmar('Excluir esta RAC?', { perigo: true, botao: 'Excluir' })) { ... }
 *
 * As janelas aparecem uma de cada vez, na ordem em que foram pedidas (ver DialogoHost).
 */

export type TipoAviso = 'info' | 'sucesso' | 'erro' | 'atencao';

export interface Dialogo {
  id: number;
  modo: 'aviso' | 'confirmacao';
  titulo: string;
  mensagem: string;
  tipo: TipoAviso;
  /** Texto do botão principal (OK / Confirmar / Excluir...) */
  botao: string;
  /** Texto do botão de cancelar (só na confirmação) */
  cancelar: string;
  /** Ação destrutiva: botão principal em vermelho */
  perigo: boolean;
  responder: (ok: boolean) => void;
}

type Ouvinte = (fila: Dialogo[]) => void;

let fila: Dialogo[] = [];
let proximoId = 1;
const ouvintes = new Set<Ouvinte>();

const publicar = () => ouvintes.forEach(o => o(fila));

/** Usado pelo DialogoHost para acompanhar a fila */
export function assinarDialogos(o: Ouvinte): () => void {
  ouvintes.add(o);
  o(fila);
  return () => {
    ouvintes.delete(o);
  };
}

function abrir(d: Omit<Dialogo, 'id' | 'responder'>): Promise<boolean> {
  return new Promise(resolve => {
    const id = proximoId++;
    fila = [
      ...fila,
      {
        ...d,
        id,
        responder: ok => {
          fila = fila.filter(x => x.id !== id);
          publicar();
          resolve(ok);
        }
      }
    ];
    publicar();
  });
}

const TITULO_PADRAO: Record<TipoAviso, string> = {
  info: 'Aviso',
  sucesso: 'Tudo certo',
  erro: 'Algo deu errado',
  atencao: 'Atenção'
};

/** Aviso com um botão (OK). A promessa termina quando a pessoa fecha a janela. */
export function avisar(
  mensagem: string,
  opcoes: { titulo?: string; tipo?: TipoAviso; botao?: string } = {}
): Promise<void> {
  const tipo = opcoes.tipo || 'info';
  return abrir({
    modo: 'aviso',
    titulo: opcoes.titulo || TITULO_PADRAO[tipo],
    mensagem,
    tipo,
    botao: opcoes.botao || 'OK',
    cancelar: '',
    perigo: false
  }).then(() => undefined);
}

/** Pergunta com Confirmar/Cancelar. Resolve true se a pessoa confirmar. */
export function confirmar(
  mensagem: string,
  opcoes: { titulo?: string; botao?: string; cancelar?: string; perigo?: boolean; tipo?: TipoAviso } = {}
): Promise<boolean> {
  const perigo = !!opcoes.perigo;
  return abrir({
    modo: 'confirmacao',
    titulo: opcoes.titulo || (perigo ? 'Confirmar exclusão' : 'Confirmar'),
    mensagem,
    tipo: opcoes.tipo || (perigo ? 'erro' : 'atencao'),
    botao: opcoes.botao || (perigo ? 'Excluir' : 'Confirmar'),
    cancelar: opcoes.cancelar || 'Cancelar',
    perigo
  });
}

/** Mostra um erro inesperado (exceção ou mensagem) */
export const avisarErro = (e: unknown, padrao = 'Ocorreu um erro inesperado.') =>
  avisar(e instanceof Error ? e.message : typeof e === 'string' ? e : padrao, { tipo: 'erro' });
