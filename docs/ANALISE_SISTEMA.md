# Análise do sistema – Plataforma RAC / SGI

Análise feita em 24/11/2026 sobre o estado do código gerado no Google AI Studio.

**Resumo:** o sistema roda só no navegador, sem servidor e sem banco de dados. Cadastrar, editar, filtrar e calcular indicadores funciona de verdade, mas tudo fica gravado no `localStorage` do navegador, e o envio de e-mail é só simulação (nenhum e-mail sai).

## Visão geral

- React + Vite. O `package.json` lista `express` e `@google/genai`, mas nenhum dos dois é usado no código. Não há servidor nem chamada de rede.
- Todos os dados ficam no `localStorage` (`sgi_rac_list`, `sgi_usuarios_list`, `sgi_obras_list`, `sgi_perfis_list`, `sgi_modules_records`, `sgi_email_config`). Na prática:
  - cada navegador tem sua própria "base": o que um usuário cadastra, os outros não veem;
  - limpar os dados do navegador apaga tudo;
  - as fotos em base64 enchem rápido o limite de cerca de 5 MB.
- Na primeira carga entram dados fictícios (`src/data/mockData.ts`, `src/data/mockAuthData.ts`, `src/data/mockSgiModules.ts`).

## Funciona de verdade (dentro do navegador)

| Funcionalidade | Observação |
|---|---|
| RAC: criar, editar, excluir, visualizar (`RACForm.tsx`, `App.tsx`) | 5 Porquês, plano de ação, eficácia e impactos. |
| Anexar imagem ao RAC | Vira base64 dentro do registro. |
| Imprimir / PDF | `window.print()` do navegador. |
| Lista de RACs com busca e filtros (`RACList.tsx`) | Feita no navegador. |
| Dashboard de RAC (`Dashboard.tsx`) | Calculado a partir dos RACs reais. |
| Módulos SGI: MOC, Riscos, Oportunidades, Indicadores, Ações, Fluxo (`SgiHub.tsx`) | Cadastro, quadro de etapas e mini-dashboard. |
| Manutenção: obras, usuários e perfis (`Maintenance.tsx`) | Salvo no localStorage. |
| Perfis e permissões, filtro por obra | Só na interface. |
| Configuração de e-mail | Salva layout e mostra pré-visualização, não envia. |
| "Redefinir Padrões" | Volta aos dados fictícios. |

## Só simulação

| Funcionalidade | O que realmente acontece |
|---|---|
| Teste de SMTP (`EmailConfigTab.tsx`) | Animação com logs fixos; mostra sucesso mesmo com senha errada. |
| Botão "Enviar E-mail" no RAC (`RACForm.tsx`) | Espera 1,2 s e diz "enviado". Nada é enviado. |
| Aviso "E-mail Corporativo Disparado" (`App.tsx`) | O "250 OK" é texto fixo. |
| Login (`Login.tsx`) | Senha em texto puro; usuários iniciais com senha `123`; botões de login rápido sem senha; qualquer pessoa vira admin pelas ferramentas do navegador. |
| Textos "Multi-Tenant / ISO 27001" (`SgiHub.tsx`) | Só texto na tela. |
| "Esqueci minha senha" | Abre um `alert`. |
| Mapeamento / Fluxo de Processos | Sem modelagem de fluxo; os 6 submódulos usam o mesmo formulário genérico. |
| Senha SMTP | Texto puro no localStorage, não usada. |

## Bugs encontrados

- Número de controle do RAC é sorteado (100–999 + ano): pode repetir e não segue sequência.
- Data de emissão fixa em `2025-01-02` em todo RAC novo.
- RAC novo cancelado continua na lista até recarregar a página (inserido no estado antes de salvar).
- O responsável é identificado pelo nome digitado (busca por trecho), podendo notificar a pessoa errada.

## O que falta para produção

1. Backend e banco de dados (Supabase/Postgres) para dados compartilhados entre usuários.
2. Autenticação real (de preferência login Microsoft, já que o e-mail é Office 365) e permissões checadas no servidor.
3. Envio de e-mail pelo servidor (Microsoft Graph ou SMTP), com a senha fora do navegador.
4. Armazenamento de arquivos para as fotos, em vez de base64.
5. Numeração sequencial do RAC gerada pelo servidor e histórico de alterações (auditoria ISO).
