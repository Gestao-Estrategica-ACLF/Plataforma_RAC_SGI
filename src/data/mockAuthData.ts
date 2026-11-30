import { Obra, Perfil, Usuario } from '../types';

export const INITIAL_OBRAS: Obra[] = [
  { id: 'obra-bb', name: 'Belém Boulevard', code: 'OBR-BB', location: 'Belém - PA' },
  { id: 'obra-bvb', name: 'Boa Vista Boulevard', code: 'OBR-BVB', location: 'Boa Vista - RR' },
  { id: 'obra-usina', name: 'Usina ACLF Concreto', code: 'OBR-USN', location: 'Distrito Industrial' },
  { id: 'obra-rj', name: 'Residencial Jardins', code: 'OBR-RJ', location: 'Ananindeua - PA' }
];

export const INITIAL_PERFIS: Perfil[] = [
  {
    id: 'perfil-sgi',
    name: 'SGI (Administrador)',
    canViewAllObras: true,
    canCreateRac: true,
    canEditRac: true,
    canDeleteRac: true,
    canVerifyEfficacy: true,
    canAccessMaintenance: true,
    isSgiAdmin: true
  },
  {
    id: 'perfil-coord',
    name: 'Coordenador de Obra',
    canViewAllObras: false,
    canCreateRac: true,
    canEditRac: true,
    canDeleteRac: false,
    canVerifyEfficacy: false,
    canAccessMaintenance: false
  },
  {
    id: 'perfil-analista',
    name: 'Analista de Qualidade Local',
    canViewAllObras: false,
    canCreateRac: true,
    canEditRac: true,
    canDeleteRac: false,
    canVerifyEfficacy: false,
    canAccessMaintenance: false
  },
  {
    id: 'perfil-leitor',
    name: 'Leitor (Apenas Visualização)',
    canViewAllObras: false,
    canCreateRac: false,
    canEditRac: false,
    canDeleteRac: false,
    canVerifyEfficacy: false,
    canAccessMaintenance: false
  }
];

export const INITIAL_USUARIOS: Usuario[] = [
  {
    id: 'usr-jessica',
    username: 'sgi',
    name: 'Jéssica SGI',
    email: 'jessica.sgi@aclf.com.br',
    perfilId: 'perfil-sgi',
    obraId: 'all',
    password: '123'
  },
  {
    id: 'usr-jackson',
    username: 'jackson',
    name: 'Jackson (Coord. Belém)',
    email: 'jackson.belem@aclf.com.br',
    perfilId: 'perfil-coord',
    obraId: 'obra-bb',
    password: '123'
  },
  {
    id: 'usr-kamilla',
    username: 'kamilla',
    name: 'Kamilla (Qual. Boa Vista)',
    email: 'kamilla.boavista@aclf.com.br',
    perfilId: 'perfil-analista',
    obraId: 'obra-bvb',
    password: '123'
  },
  {
    id: 'usr-laura',
    username: 'laura',
    name: 'Laura (Usina ACLF)',
    email: 'laura.usina@aclf.com.br',
    perfilId: 'perfil-coord',
    obraId: 'obra-usina',
    password: '123'
  }
];
