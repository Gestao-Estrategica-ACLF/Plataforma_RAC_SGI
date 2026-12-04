import React, { useRef, useState } from 'react';
import { Camera, CheckCircle, Info, KeyRound, Lock, Mail, Trash2, UserCog } from 'lucide-react';
import PageHeader from './PageHeader';
import { Usuario } from '../types';

interface UserSettingsProps {
  currentUser: Usuario;
  profileName: string;
  obraName: string;
  onBack: () => void;
  onSaveProfile: (dados: { nome: string; avatar: string | null }) => Promise<void>;
  onSendPasswordReset: () => Promise<void>;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b4324]/15 focus:border-[#1b4324] disabled:bg-slate-50 disabled:text-slate-500 transition-colors';
const card = 'bg-white border border-slate-200/80 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-[#1b4324] hover:bg-[#245a30] disabled:opacity-60 disabled:cursor-wait text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer transition-colors';

export const initialsOf = (name: string) =>
  name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase())
    .join('');

/** Foto redonda do usuário, ou as iniciais quando não houver foto */
export function Avatar({ user, size = 32, className = '' }: { user: Pick<Usuario, 'name' | 'avatar'>; size?: number; className?: string }) {
  return user.avatar ? (
    <img src={user.avatar} alt="" style={{ width: size, height: size }} className={`rounded-full object-cover shrink-0 ${className}`} />
  ) : (
    <span
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}
      className={`rounded-full bg-[#1b4324] text-white font-black flex items-center justify-center shrink-0 ${className}`}
    >
      {initialsOf(user.name)}
    </span>
  );
}

/** Recorta a foto em quadrado e reduz para 256px (fica leve para guardar no banco) */
async function resizePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const Notice = ({ type, text }: { type: 'ok' | 'erro'; text: string }) => (
  <div
    className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 border ${
      type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
    }`}
  >
    {type === 'ok' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <Info className="h-4 w-4 shrink-0" />}
    <span>{text}</span>
  </div>
);

const Label = ({ children }: { children: React.ReactNode }) => (
  <span className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">{children}</span>
);

export default function UserSettings({ currentUser, profileName, obraName, onBack, onSaveProfile, onSendPasswordReset }: UserSettingsProps) {
  // ---------- Perfil ----------
  const [nome, setNome] = useState(currentUser.name);
  const [avatar, setAvatar] = useState<string | null>(currentUser.avatar || null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const profileChanged = nome.trim() !== currentUser.name || avatar !== (currentUser.avatar || null);

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileMsg({ type: 'erro', text: 'Escolha um arquivo de imagem (JPG, PNG...).' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setProfileMsg({ type: 'erro', text: 'A imagem é muito grande. Use uma foto de até 15 MB.' });
      return;
    }
    try {
      setAvatar(await resizePhoto(file));
      setProfileMsg(null);
    } catch {
      setProfileMsg({ type: 'erro', text: 'Não foi possível ler essa imagem. Tente outra.' });
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) {
      setProfileMsg({ type: 'erro', text: 'Informe seu nome.' });
      return;
    }
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await onSaveProfile({ nome: nome.trim(), avatar });
      setProfileMsg({ type: 'ok', text: 'Dados salvos.' });
    } catch (err) {
      setProfileMsg({ type: 'erro', text: err instanceof Error ? err.message : 'Não foi possível salvar.' });
    } finally {
      setSavingProfile(false);
    }
  };

  // ---------- Senha ----------
  const [sendingReset, setSendingReset] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null);

  const sendReset = async () => {
    setSendingReset(true);
    setPwMsg(null);
    try {
      await onSendPasswordReset();
      setPwMsg({ type: 'ok', text: `Enviamos um link para ${currentUser.email}. Abra o e-mail e clique no botão para criar a nova senha.` });
    } catch (err) {
      setPwMsg({ type: 'erro', text: err instanceof Error ? err.message : 'Não foi possível enviar o e-mail.' });
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" id="user-settings">
      <PageHeader icon={UserCog} title="Configurações" caption="Minha conta" onBack={onBack} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ---------- Dados pessoais ---------- */}
        <form onSubmit={saveProfile} className={`${card} p-6 space-y-5 lg:col-span-2`}>
          <div>
            <h2 className="text-base font-bold text-slate-900">Dados pessoais</h2>
            <p className="text-xs text-slate-500">Seu nome e sua foto aparecem no menu lateral. O nome também aparece nos registros que você criar.</p>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar user={{ name: nome || currentUser.name, avatar: avatar || undefined }} size={84} className="ring-4 ring-slate-100" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-slate-200 shadow flex items-center justify-center text-slate-600 hover:text-[#1b4324] cursor-pointer"
                aria-label="Trocar foto"
                title="Trocar foto"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-sm font-semibold px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#1b4324]/40 hover:text-[#1b4324] cursor-pointer transition-colors"
                >
                  {avatar ? 'Trocar foto' : 'Colocar foto'}
                </button>
                {avatar && (
                  <button
                    type="button"
                    onClick={() => setAvatar(null)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" /> Remover
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">JPG ou PNG. A foto é recortada em quadrado.</p>
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
          </div>

          <label className="block sm:max-w-md">
            <Label>Nome</Label>
            <input className={inputCls} value={nome} onChange={e => setNome(e.target.value)} maxLength={120} autoComplete="name" />
          </label>

          {profileMsg && <Notice {...profileMsg} />}

          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile || !profileChanged} className={`${btnPrimary} disabled:cursor-not-allowed`}>
              {savingProfile ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>

        {/* ---------- Acesso (somente leitura) ---------- */}
        <div className={`${card} p-6 space-y-4 h-fit`}>
          <div>
            <h2 className="text-base font-bold text-slate-900">Acesso</h2>
            <p className="text-xs text-slate-500">Definido pela equipe de SGI.</p>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> E-mail</dt>
              <dd className="font-semibold text-slate-900 break-all">{currentUser.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Setor</dt>
              <dd className="font-semibold text-slate-900">{currentUser.setor || 'Não informado'}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Perfil</dt>
              <dd className="font-semibold text-slate-900">{profileName}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Obras</dt>
              <dd className="font-semibold text-slate-900">{obraName}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-slate-400 leading-relaxed flex gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0 mt-px" />
            Para trocar o e-mail, o setor, o perfil ou as obras, fale com a equipe de SGI.
          </p>
        </div>

        {/* ---------- Senha ---------- */}
        <section className={`${card} p-6 space-y-5 lg:col-span-2`}>
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#1b4324]/[0.07] text-[#1b4324] flex items-center justify-center shrink-0">
              <KeyRound className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Trocar senha</h2>
              <p className="text-xs text-slate-500">
                Enviaremos um link para o seu e-mail. Pelo link você cria a nova senha, que também vale para as outras ferramentas da Gestão Estratégica que usam esta conta.
              </p>
            </div>
          </div>
          {pwMsg && <Notice {...pwMsg} />}
          <div className="flex justify-end">
            <button type="button" onClick={sendReset} disabled={sendingReset} className={`${btnPrimary} inline-flex items-center gap-2`}>
              <Mail className="h-4 w-4" />
              {sendingReset ? 'Enviando...' : 'Enviar e-mail para trocar a senha'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
