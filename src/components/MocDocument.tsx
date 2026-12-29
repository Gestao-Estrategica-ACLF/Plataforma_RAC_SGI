/**
 * Visualização do FORM.92 (Gestão de Mudanças) no formato do documento oficial.
 * Só leitura: para preencher, a pessoa abre o formulário digital (MocForm).
 * Segue a mesma estrutura do PDF gerado em lib/mocPdf.ts.
 */
import React from 'react';
import { MocFormData } from '../data/mockSgiModules';
import { ORIGENS } from './MocForm';
import logoImg from '../../img/logo_aclf_horizontal_cor.png';

const fmt = (v?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v || '';
};

const cell = 'border border-slate-400';

/** Faixa cinza de título de seção */
const Bar = ({ children, big }: { children: React.ReactNode; big?: boolean }) => (
  <div className={`${cell} border-t-0 bg-[#e7e6e6] px-2 py-1 font-bold text-slate-900 ${big ? 'text-[13px]' : 'text-xs'}`}>{children}</div>
);

/** Título + orientação do documento oficial + texto preenchido */
const Block = ({ title, hint, value, minH = 'min-h-[72px]' }: { title: string; hint: string; value: string; minH?: string }) => (
  <div className={`${cell} border-t-0`}>
    <div className="px-2 pt-1.5 text-xs font-bold text-slate-900">{title}</div>
    <div className="px-2 pb-1.5 text-[11px] italic text-slate-500 border-b border-slate-300">{hint}</div>
    <div className={`px-2 py-2 text-[13px] text-slate-800 whitespace-pre-wrap break-words ${minH}`}>
      {value?.trim() ? value : <span className="text-slate-300">—</span>}
    </div>
  </div>
);

/** Caixa de marcar do documento */
const Box = ({ on }: { on: boolean }) => (
  <span
    className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
      on ? 'border-[color:var(--brand-fg)] bg-[color:var(--brand)] text-white' : 'border-slate-500 bg-white'
    } text-[10px] font-black leading-none`}
    aria-label={on ? 'marcado' : 'não marcado'}
  >
    {on ? '✕' : ''}
  </span>
);

const Check: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => (
  <div className={`flex items-start gap-2 px-2 py-1.5 text-xs ${on ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
    <span className="mt-px">
      <Box on={on} />
    </span>
    <span className="min-w-0">{children}</span>
  </div>
);

const Row = ({ label, value, labelW = 'w-[34%]' }: { label: string; value: string; labelW?: string }) => (
  <div className="flex border-b border-slate-400 last:border-b-0 text-xs">
    <div className={`${labelW} shrink-0 border-r border-slate-400 bg-slate-50/60 px-2 py-1.5 font-bold text-slate-800`}>{label}</div>
    <div className="flex-1 min-w-0 px-2 py-1.5 text-slate-900 break-words">{value || <span className="text-slate-300">—</span>}</div>
  </div>
);

export default function MocDocument({ data }: { data: MocFormData }) {
  const acoes = data.cronograma.filter(c => c.acao || c.responsavel || c.prazo);
  const vazias = Math.max(0, 5 - acoes.length);
  const just = (v: string) => (data.liberacaoRecursos === v && data.liberacaoJustificativa ? ` ${data.liberacaoJustificativa}` : '');

  return (
    <div className="tema-claro bg-white border border-slate-300 rounded shadow-lg p-4 sm:p-8 space-y-5 print:shadow-none print:border-none print:p-0" id="moc-document">
      {/* Cabeçalho do documento */}
      <div className="border border-slate-400 text-slate-800">
        <div className="grid grid-cols-12">
          <div className="col-span-12 sm:col-span-4 border-b sm:border-b-0 sm:border-r border-slate-400 p-3 flex items-center justify-center">
            <img src={logoImg} alt="Grupo ACLF" className="h-[64px] w-auto object-contain max-w-full" />
          </div>
          <div className="col-span-7 sm:col-span-5 border-r border-slate-400 flex flex-col">
            <div className="flex-1 border-b border-slate-400 flex items-center justify-center p-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500 text-center">
              Sistema de Gestão da Qualidade
            </div>
            <div className="flex-1 flex items-center justify-center p-2 text-base font-extrabold tracking-tight text-[#546fa0] text-center">
              GESTÃO DE MUDANÇAS
            </div>
          </div>
          <div className="col-span-5 sm:col-span-3 text-[10px] font-mono text-slate-700 divide-y divide-slate-400">
            {[
              ['IDENTIFICAÇÃO', 'FORM.92'],
              ['VERSÃO', '07'],
              ['DATA', '18/12/2025']
            ].map(([k, v]) => (
              <div key={k} className="px-2.5 py-1.5">
                <span className="font-bold text-slate-500">{k}:</span> <span className="font-bold text-slate-900">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-400 px-2 py-1 text-center font-serif text-[11px] text-slate-700">
          Sistema de Gestão da Qualidade (x) &nbsp;&nbsp; Sistema de Gestão Ambiental (x) &nbsp;&nbsp; Sistema de Gestão de Segurança e Saúde
          Ocupacional (x)
        </div>
      </div>

      {/* Identificação */}
      <div className="border border-slate-400">
        <Row label="Mudança - Título:" value={data.titulo} />
        <Row label="Solicitado por:" value={data.solicitadoPor} />
        <Row label="Setor do solicitante:" value={data.setor} />
        <Row label="Data da solicitação:" value={fmt(data.dataSolicitacao)} />
        <Row label="Nº de Controle (Preenchido por SGI):" value={data.numeroControle} />
      </div>

      {/* 1. Planejamento */}
      <div>
        <div className={`${cell} bg-[#e7e6e6] px-2 py-1 text-[13px] font-bold text-slate-900`}>1. Planejamento da Mudança</div>
        <Bar>1.1. Informações básicas sobre o propósito da mudança e suas consequências.</Bar>
        <div className={`${cell} border-t-0 px-2 py-1 text-xs font-bold text-slate-900`}>A) Descrição da Solicitação da Mudança.</div>
        <Block
          title="Mudança Solicitada e sua justificativa:"
          hint="(Descreva a solicitação de forma completa e detalhada, inclusive ressaltando o ganho esperado pós-implantação da mudança)"
          value={data.mudancaSolicitada}
        />
        <Block title="Situação Atual:" hint="(Descreva a situação atual do que será mudado e/ou não existe na empresa)" value={data.situacaoAtual} />
        <div className={`${cell} border-t-0`}>
          <div className="px-2 pt-1.5 text-xs font-bold text-slate-900">B) Origem da Necessidade da Mudança.</div>
          <div className="px-2 pb-1.5 text-[11px] italic text-slate-500 border-b border-slate-300">(Pode selecionar mais de uma opção)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2">
            {ORIGENS.map(([, full]) => {
              const on = data.origens.includes(full);
              return (
                <Check key={full} on={on}>
                  {full === 'Outra' ? `Outra: ${on ? data.origemOutra : ''}` : `${full};`}
                </Check>
              );
            })}
          </div>
        </div>
        <Bar>1.2. Integridade do Sistema de Gestão Integrado.</Bar>
        <Block
          title="C) Avaliação de Riscos e Impactos."
          hint="(Avalie os impactos, sejam negativos ou positivos, que essa mudança trará. Inclusive para as partes interessadas. Monitorar estes impactos no mapeamento de processo correspondente)"
          value={data.riscosImpactos}
        />
        <div className={`${cell} border-t-0`}>
          <div className="px-2 py-1.5 text-xs font-bold text-slate-900 border-b border-slate-300">D) Indicar se a mudança requer atualização do SGI:</div>
          <Check on={data.atualizacaoSgi === 'Documentos'}>
            Documentos. Especifique: {data.atualizacaoSgi === 'Documentos' ? data.documentosEspecificar : ''}
          </Check>
          <Check on={data.atualizacaoSgi === 'Não se aplica'}>Não se aplica</Check>
        </div>
        <Bar>1.3. Disponibilidade de recursos</Bar>
        <Block
          title="E) Viabilidade Técnica"
          hint="Descreva as condições técnicas (conhecimento e/ou treinamentos) necessárias para implantação da mudança, e analise se é necessário prover novas capacitações."
          value={data.viabilidadeTecnica}
        />
        <Block
          title="F) Recursos"
          hint="Descreva todos os custos necessários para a implantação da mudança. Exemplo: compra de equipamentos, contratação de mão-de-obra, treinamentos, aquisição de software etc."
          value={data.recursos}
        />
      </div>

      {/* 2. Cronograma */}
      <div>
        <div className={`${cell} bg-[#e7e6e6] px-2 py-1 text-[13px] font-bold text-slate-900`}>2. Cronograma da Mudança</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-xs">
            <thead>
              <tr>
                {['Ação', 'Responsável', 'Prazo', 'Status'].map(h => (
                  <th key={h} className={`${cell} border-t-0 px-2 py-1.5 font-bold text-slate-900 text-center`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {acoes.map((c, i) => (
                <tr key={i}>
                  <td className={`${cell} px-2 py-1.5 text-slate-900 w-[40%]`}>{c.acao}</td>
                  <td className={`${cell} px-2 py-1.5 text-slate-800`}>{c.responsavel}</td>
                  <td className={`${cell} px-2 py-1.5 text-slate-800 text-center whitespace-nowrap`}>{fmt(c.prazo)}</td>
                  <td className={`${cell} px-2 py-1.5 text-slate-800 text-center`}>{c.status}</td>
                </tr>
              ))}
              {Array.from({ length: vazias }, (_, i) => (
                <tr key={`v${i}`}>
                  {[0, 1, 2, 3].map(k => (
                    <td key={k} className={`${cell} px-2 py-1.5 h-7`} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Análise */}
      <div>
        <div className={`${cell} bg-[#e7e6e6] px-2 py-1 text-[13px] font-bold text-slate-900`}>3. Análise da Solicitação de Mudança</div>
        <Bar>3.1. Identificação do Avaliador</Bar>
        <div className={`${cell} border-t-0`}>
          <Row label="Avaliado por:" value={data.avaliadoPor} labelW="w-[24%]" />
          <Row label="Função:" value={data.avaliadorFuncao} labelW="w-[24%]" />
          <Row label="Data da Análise:" value={fmt(data.dataAnalise)} labelW="w-[24%]" />
        </div>
        <Bar>3.2. Grau de Prioridade da Mudança</Bar>
        <div className={`${cell} border-t-0 grid grid-cols-2 sm:grid-cols-4`}>
          {(['Emergencial', 'Alta', 'Média', 'Baixa'] as const).map(p => (
            <Check key={p} on={data.prioridade === p}>
              {p}
            </Check>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[2fr_3fr]">
          <div className={`${cell} border-t-0`}>
            <div className="bg-[#e7e6e6] px-2 py-1 text-xs font-bold text-slate-900 border-b border-slate-400">3.3. Parecer da Solicitação</div>
            <Check on={data.parecer === 'Aprovada'}>Aprovada</Check>
            <Check on={data.parecer === 'Aprovada parcialmente'}>Aprovada parcialmente (Enviada para revisão)</Check>
            <Check on={data.parecer === 'Rejeitada'}>Rejeitada</Check>
          </div>
          <div className={`${cell} border-t-0 sm:border-l-0`}>
            <div className="bg-[#e7e6e6] px-2 py-1 text-xs font-bold text-slate-900 border-b border-slate-400">3.4. Liberação de Recursos</div>
            <Check on={data.liberacaoRecursos === 'Liberados'}>Liberados</Check>
            <Check on={data.liberacaoRecursos === 'Liberados parcialmente'}>
              Liberados parcialmente. Justificativa:{just('Liberados parcialmente')}
            </Check>
            <Check on={data.liberacaoRecursos === 'Não liberados'}>Não liberados. Justificativa:{just('Não liberados')}</Check>
            <Check on={data.liberacaoRecursos === 'Não aplicável'}>Não aplicável</Check>
          </div>
        </div>
      </div>

      {/* 4. Validação final */}
      <div>
        <div className={`${cell} bg-[#e7e6e6] px-2 py-1 text-[13px] font-bold text-slate-900`}>4. Validação Final</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-xs">
            <thead>
              <tr>
                {['Nome/Função', 'Título', 'Assinatura', 'Data'].map(h => (
                  <th key={h} className={`${cell} border-t-0 px-2 py-1.5 font-bold text-slate-900 text-center`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                [data.solicitanteNome, 'Solicitante da Mudança', data.solicitanteAssinatura, data.solicitanteData],
                [data.aprovadorNome || data.aprovadorEmail, 'Aprovador da Mudança', data.aprovadorAssinatura, data.aprovadorData]
              ].map(([nome, titulo, assinatura, dataAss]) => (
                <tr key={titulo}>
                  <td className={`${cell} px-2 py-2 text-slate-800`}>{nome}</td>
                  <td className={`${cell} px-2 py-2 text-slate-800 text-center`}>{titulo}</td>
                  <td className={`${cell} px-2 py-2 text-center font-serif italic text-base text-[color:var(--brand-fg)]`}>{assinatura}</td>
                  <td className={`${cell} px-2 py-2 text-slate-800 text-center whitespace-nowrap`}>{fmt(dataAss) || '/      /'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Eficácia */}
      <div>
        <div className={`${cell} bg-[#e7e6e6] px-2 py-1 text-[13px] font-bold text-slate-900`}>5. Eficácia da Mudança Implementada</div>
        <div className={`${cell} border-t-0 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-300`}>
          {(
            [
              ['5.1 A Mudança atingiu o objetivo proposto?', ['Sim', 'Parcialmente', 'Não'], data.eficaciaObjetivo],
              ['5.2 A Mudança foi comunicada?', ['Sim, para todos os envolvidos', 'Parcialmente', 'Não'], data.eficaciaComunicada],
              ['5.3 A mudança foi implantada de acordo com o cronograma aprovado?', ['Sim', 'Não'], data.eficaciaCronograma]
            ] as const
          ).map(([q, opts, val]) => (
            <div key={q} className="py-1">
              <div className="px-2 pt-1 pb-0.5 text-xs font-bold text-slate-900">{q}</div>
              {opts.map(o => (
                <Check key={o} on={val === o}>
                  {o}
                </Check>
              ))}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-10 px-4 pt-10 pb-2 text-center text-xs">
          <div>
            <div className="font-serif italic text-base text-[color:var(--brand-fg)] min-h-[24px]">{data.avaliadorEficacia}</div>
            <div className="border-t border-slate-700 pt-1 font-bold text-slate-800">Avaliador da Eficácia (SGI)</div>
          </div>
          <div>
            <div className="text-sm text-slate-800 min-h-[24px]">{fmt(data.dataEficacia)}</div>
            <div className="border-t border-slate-700 pt-1 font-bold text-slate-800">Data</div>
          </div>
        </div>
      </div>
    </div>
  );
}
