import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  GripVertical,
  HeartHandshake,
  ListChecks,
  Lock,
  Rocket,
  Scale,
  Search,
  TrendingUp,
  Users
} from 'lucide-react';
import logoBranco from '../../img/logo_aclf_horizontal_branca.png';

const VERDE = '#1b4324';
const LIMA = '#87AA43';
const NOME_FERRAMENTA = 'SGIntegra';

// ---------- Peças reutilizáveis das ilustrações ----------

/** Janela de app translúcida */
const Janela: React.FC<{ titulo: string; className?: string; children: React.ReactNode }> = ({ titulo, className = '', children }) => (
  <div className={`rounded-2xl bg-white/[0.08] border border-white/15 shadow-2xl shadow-black/30 backdrop-blur-sm overflow-hidden ${className}`}>
    <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/10">
      <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
      <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
      <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
      <span className="ml-2 text-[11px] font-semibold text-white/60">{titulo}</span>
    </div>
    <div className="p-4">{children}</div>
  </div>
);

/** Barra de "texto" falso */
const Linha: React.FC<{ w: string; className?: string }> = ({ w, className = '' }) => (
  <div className={`h-2 rounded-full bg-white/20 ${className}`} style={{ width: w }} />
);

/** Selo branco flutuante */
const Selo: React.FC<{ icon: React.ElementType; texto: string; className: string; delay?: string }> = ({ icon: Icon, texto, className, delay = '0s' }) => (
  <div
    className={`absolute flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-[#1b4324] shadow-xl text-xs font-bold animate-flutuar motion-reduce:animate-none ${className}`}
    style={{ animationDelay: delay }}
  >
    <Icon className="w-4 h-4" />
    {texto}
  </div>
);

// ---------- Cenas ----------

/** 1. Painel de indicadores */
const CenaIndicadores: React.FC = () => {
  const barras = [45, 70, 55, 85, 60, 95, 75];
  return (
    <div className="relative w-full max-w-md">
      <Janela titulo="Dashboard SGI">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            ['RACs abertas', '12'],
            ['Eficácia', '87%'],
            ['No prazo', '94%']
          ].map(([rotulo, valor]) => (
            <div key={rotulo} className="rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5">
              <p className="text-[10px] text-white/55 font-semibold">{rotulo}</p>
              <p className="text-lg font-bold">{valor}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
          <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3 flex items-end gap-2 h-32">
            {barras.map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-md origin-bottom animate-crescer motion-reduce:animate-none"
                style={{ height: `${h}%`, background: i === 5 ? LIMA : 'rgba(255,255,255,0.35)', animationDelay: `${i * 70}ms` }}
              />
            ))}
          </div>
          <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3 flex items-center justify-center">
            <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
              <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="5" />
              <circle cx="18" cy="18" r="14" fill="none" stroke={LIMA} strokeWidth="5" strokeDasharray="62 88" strokeLinecap="round" />
              <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="5" strokeDasharray="16 88" strokeDashoffset="-64" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </Janela>
      <Selo icon={TrendingUp} texto="Atualizado hoje" className="-right-4 -top-5" />
    </div>
  );
};

/** 2. Abertura de RAC (formulário) */
const CenaRac: React.FC = () => (
  <div className="relative w-full max-w-sm">
    <Janela titulo="Nova RAC">
      <div className="space-y-3">
        <div>
          <p className="text-[10px] text-white/55 font-semibold mb-1">Origem</p>
          <div className="rounded-lg bg-white/[0.07] border border-white/10 px-3 py-2"><Linha w="45%" /></div>
        </div>
        <div>
          <p className="text-[10px] text-white/55 font-semibold mb-1">Descrição do problema</p>
          <div className="rounded-lg bg-white/[0.07] border border-[#87AA43]/60 px-3 py-2 flex items-center gap-1">
            <Linha w="70%" />
            <span className="w-0.5 h-3.5 bg-white animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
        <div>
          <p className="text-[10px] text-white/55 font-semibold mb-1">Nº da RAC</p>
          <div className="rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 flex items-center justify-between">
            <Linha w="30%" className="bg-white/10" />
            <Lock className="w-3.5 h-3.5 text-white/40" />
          </div>
        </div>
        <div className="rounded-lg py-2 text-center text-xs font-bold text-[#0b1f10]" style={{ background: LIMA }}>
          Registrar RAC
        </div>
      </div>
    </Janela>
    <Selo icon={Search} texto="Análise de causa raiz" className="-right-6 -top-5" />
    <div
      className="absolute -left-6 -bottom-6 w-12 h-12 rounded-2xl bg-white text-[#1b4324] shadow-xl flex items-center justify-center animate-flutuar motion-reduce:animate-none"
      style={{ animationDelay: '1.2s' }}
    >
      <AlertTriangle className="w-5 h-5" />
    </div>
  </div>
);

/** 3. Gestão de Mudanças (kanban) */
const CenaMudancas: React.FC = () => {
  const colunas = [
    { titulo: 'Em aprovação', cards: 2 },
    { titulo: 'Em execução', cards: 3, destaque: 1 },
    { titulo: 'Concluídas', cards: 1 }
  ];
  return (
    <div className="relative w-full max-w-md">
      <Janela titulo="Gestão de Mudanças">
        <div className="grid grid-cols-3 gap-2.5">
          {colunas.map(col => (
            <div key={col.titulo} className="rounded-xl bg-white/[0.07] border border-white/10 p-2 space-y-2 min-h-[150px]">
              <p className="text-[10px] text-white/55 font-semibold px-0.5">{col.titulo}</p>
              {Array.from({ length: col.cards }).map((_, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-2 space-y-1.5 animate-surgir motion-reduce:animate-none ${
                    col.destaque === i ? 'bg-white shadow-lg rotate-2' : 'bg-white/[0.10] border border-white/10'
                  }`}
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span className={`h-1.5 w-8 rounded-full ${col.destaque === i ? 'bg-[#87AA43]' : 'bg-white/30'}`} />
                    {col.destaque === i && <GripVertical className="w-3 h-3 text-[#1b4324]/50" />}
                  </div>
                  <div className={`h-1.5 rounded-full ${col.destaque === i ? 'bg-[#1b4324]/25' : 'bg-white/20'}`} style={{ width: '85%' }} />
                  <div className={`h-1.5 rounded-full ${col.destaque === i ? 'bg-[#1b4324]/15' : 'bg-white/15'}`} style={{ width: '55%' }} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Janela>
      <Selo icon={GripVertical} texto="Arraste entre etapas" className="-left-5 -bottom-6" delay="0.8s" />
    </div>
  );
};

/** 4. Planos de Ação */
const CenaPlanos: React.FC = () => {
  const itens = [
    { feito: true, prazo: 'Concluída' },
    { feito: true, prazo: 'Concluída' },
    { feito: false, prazo: 'Vence em 3 dias' },
    { feito: false, prazo: 'Atrasada', atraso: true }
  ];
  return (
    <div className="relative w-full max-w-md">
      <Janela titulo="Planos de Ação">
        <div className="space-y-2">
          {itens.map((it, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5 animate-surgir motion-reduce:animate-none"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${it.feito ? '' : 'border border-white/30'}`}
                style={it.feito ? { background: LIMA } : undefined}
              >
                {it.feito && <CheckCircle2 className="w-3.5 h-3.5 text-[#0b1f10]" />}
              </span>
              <div className="flex-1 space-y-1.5">
                <Linha w={`${[80, 65, 72, 58][i]}%`} />
                <Linha w="35%" className="bg-white/10" />
              </div>
              <span className={`text-[10px] font-semibold ${it.atraso ? 'text-[#f2643f]' : 'text-white/55'}`}>{it.prazo}</span>
            </div>
          ))}
        </div>
      </Janela>
      <Selo icon={CalendarClock} texto="Prazos sob controle" className="-right-4 -top-5" />
      <div
        className="absolute -left-6 -bottom-7 w-12 h-12 rounded-2xl text-[#0b1f10] shadow-xl flex items-center justify-center animate-flutuar motion-reduce:animate-none"
        style={{ background: LIMA, animationDelay: '1.5s' }}
      >
        <ListChecks className="w-5 h-5" />
      </div>
    </div>
  );
};

/** 5. Valores da ACLF (grade de ícones) */
const CenaValores: React.FC = () => {
  const valores = [
    { icon: Scale, rotulo: 'Ética' },
    { icon: Eye, rotulo: 'Visão de dono' },
    { icon: HeartHandshake, rotulo: 'Cliente' },
    { icon: Users, rotulo: 'Juntos' },
    { icon: Rocket, rotulo: 'Empreender' }
  ];
  return (
    <div className="relative w-full max-w-sm">
      <div className="flex flex-wrap justify-center gap-4">
        {valores.map(({ icon: Icon, rotulo }, i) => {
          const centro = i === 1;
          return (
            <div
              key={rotulo}
              className={`w-24 h-24 rounded-3xl flex flex-col items-center justify-center gap-1.5 animate-surgir motion-reduce:animate-none ${
                centro ? 'bg-white text-[#1b4324] shadow-2xl scale-110' : 'bg-white/[0.08] border border-white/15 text-white'
              }`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <Icon className="w-7 h-7" />
              <span className={`text-[10px] font-bold ${centro ? '' : 'text-white/70'}`}>{rotulo}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const SLIDES = [
  { titulo: 'Indicadores do SGI', texto: 'Acompanhe RACs, eficácia e prazos em um painel atualizado.', Cena: CenaIndicadores },
  { titulo: 'Relatório de Ação Corretiva', texto: 'Registre o problema, a causa raiz e o plano de ação de cada RAC.', Cena: CenaRac },
  { titulo: 'Gestão de Mudanças', texto: 'Formulário FORM.92 e acompanhamento de cada mudança em kanban.', Cena: CenaMudancas },
  { titulo: 'Planos de Ação', texto: 'Todas as ações do seu setor, com responsável, prazo e status.', Cena: CenaPlanos },
  { titulo: 'Nossos valores', texto: 'Ética e transparência, visão de dono, foco no cliente, união e empreendedorismo.', Cena: CenaValores }
];

/** Painel verde com o carrossel ilustrado (só no computador) */
export default function LoginShowcase() {
  const [ativo, setAtivo] = useState(0);

  // Troca a cada 5 s; navegar manualmente reinicia a contagem
  useEffect(() => {
    const t = setTimeout(() => setAtivo(s => (s + 1) % SLIDES.length), 5000);
    return () => clearTimeout(t);
  }, [ativo]);
  const irPara = (i: number) => setAtivo((i + SLIDES.length) % SLIDES.length);

  const { titulo, texto, Cena } = SLIDES[ativo];

  return (
    <div
      className="relative hidden lg:block lg:w-[46%] shrink-0 overflow-hidden rounded-2xl text-white select-none"
      style={{
        background: `linear-gradient(150deg, #12301a 0%, ${VERDE} 55%, #2a5a35 100%)`,
        minHeight: 'min(590px, calc(100dvh - 3.5rem))'
      }}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.10]"
          style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#87AA43]/25 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 w-80 h-80 rounded-full bg-emerald-300/10 blur-3xl" />
      </div>

      <img src={logoBranco} alt="Grupo ACLF" className="absolute left-8 top-7 h-6 w-auto opacity-90 z-10" />

      <div
        key={`cena-${ativo}`}
        className="absolute inset-x-8 top-14 bottom-40 flex items-center justify-center animate-surgir motion-reduce:animate-none"
        aria-hidden="true"
      >
        <Cena />
      </div>

      <div className="absolute inset-x-0 bottom-0 px-9 pb-8 pt-16 bg-gradient-to-t from-[#0b1f10]/90 via-[#0b1f10]/50 to-transparent">
        <div key={`legenda-${ativo}`} className="animate-subir motion-reduce:animate-none">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#a7c4ad]">{NOME_FERRAMENTA}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">{titulo}</h2>
          <p className="mt-1 text-sm text-slate-200/90">{texto}</p>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center">
            {SLIDES.map((s, i) => (
              <button
                key={s.titulo}
                type="button"
                onClick={() => irPara(i)}
                aria-label={`Ver ${s.titulo}`}
                aria-current={i === ativo}
                className="group py-2 px-[3px] cursor-pointer focus:outline-none"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-500 ${
                    i === ativo ? 'w-7 bg-white' : 'w-1.5 bg-white/35 group-hover:bg-white/70'
                  }`}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => irPara(ativo - 1)}
              aria-label="Anterior"
              className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => irPara(ativo + 1)}
              aria-label="Próximo"
              className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

