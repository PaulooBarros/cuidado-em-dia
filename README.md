# Cuidado em dia

Ajuda quem cuida de um idoso que não lê a acompanhar os remédios dele.

A família cadastra os remédios. A pessoa vê **um remédio por vez**, com imagem, cor e voz, e toca no verde quando tomou. Os registros viram um resumo para a consulta.

## Como rodar

Precisa de Node 22, pnpm 10 e Docker.

```bash
pnpm install
pnpm preparar   # sobe o Supabase local, cria as tabelas e o .env.local
pnpm dev
```

Abra http://localhost:3000 e toque em **Ver painel de exemplo**. Sem o Supabase, o app também abre, mas só com os dados do aparelho.

Para testar os avisos, deixe `pnpm avisos` rodando em outro terminal. A leitura da receita precisa de uma chave da API da Anthropic em `ANTHROPIC_API_KEY`.

| Comando | O que faz |
| --- | --- |
| `pnpm test` | Regras de doses e textos falados |
| `pnpm test:e2e` | Fluxos em celular e computador, com verificação de acessibilidade (usa o Chrome instalado) |
| `pnpm lint` e `pnpm typecheck` | Estilo e tipos |

## Decisões de produto

- **"Não marcada" em vez de "não tomou".** O app só sabe o que foi registrado. Confundir os dois pode levar a uma dose repetida.
- **A tela da pessoa não oferece dose muito atrasada.** Ela aparece de 60 minutos antes até 120 depois do horário. Passado o prazo, a decisão fica com a família. Esses valores são uma hipótese e precisam de validação com um profissional de saúde.
- **A voz da família tem prioridade.** Quem cuida grava a explicação. Sem gravação, o app usa a voz do aparelho e avisa quando não há voz em português.
- **Mudar um horário não reescreve o passado.** Cada remédio guarda desde quando cada horário vale.
- **Conta só quando faz falta.** O app funciona sem cadastro, com os dados no aparelho. Conectar a família é uma escolha, com consentimento.
- **O celular da pessoa não pede e-mail nem senha.** A família aponta a câmera para um código. Esse celular só vê os remédios e só marca doses: o diário e as perguntas não chegam a ele.
- **O aviso não mostra o nome do remédio.** Ele aparece com a tela bloqueada. E diz "não foi marcada", para ninguém dar outra dose sem perguntar.
- **A IA lê a receita, a pessoa decide.** O que não está claro fica em branco, com o motivo ao lado. Nada é salvo sem conferir.

## Design

- **Cor:** base neutra. Pêssego, coral e ameixa indicam manhã, tarde e noite, sempre com ícone e texto junto.
- **Fonte:** Atkinson Hyperlegible Next, criada pelo Braille Institute para baixa visão.
- **Toque:** botões da tela da pessoa têm pelo menos 64 px. No painel, as ações têm pelo menos 44 px.
- **Acessibilidade:** os testes rodam o axe com regras WCAG 2.2 AA. Ferramenta automática não encontra tudo: falta testar com leitor de tela e com pessoas.

Os tokens estão em [`globals.css`](src/app/globals.css) e as regras de doses em [`doses.ts`](src/lib/doses.ts).

## Como a família fica conectada

1. Cada mudança é gravada primeiro no aparelho (IndexedDB), junto com uma fila de envio, na mesma transação.
2. A fila vai para [`/api/sync`](src/app/api/sync/route.ts), que valida os dados e confere o papel da pessoa no banco a cada pedido.
3. O servidor avisa os outros aparelhos pelo Supabase Realtime. O aviso não leva dados de saúde, só diz que algo mudou.
4. Sem internet, a fila espera. O id da marcação vem do remédio e do horário, então dois aparelhos marcando a mesma dose não criam duas.
5. Se dois aparelhos mudam o mesmo item, vale a alteração mais recente.

| Papel | Pode |
| --- | --- |
| Responsável | Tudo, inclusive convidar e remover pessoas |
| Cuidador | Marcar doses, editar remédios, anotar |
| Só acompanha | Ver |
| Celular da pessoa | Ver os remédios e marcar as próprias doses |

As regras estão em [`protocolo.ts`](src/lib/protocolo.ts) e a sincronização em [`sincronia.ts`](src/server/sincronia.ts).

## O que ficou de fora

- **Confirmação de e-mail e recuperação de senha.** Precisam de um serviço de envio.
- **Medir a leitura da receita.** Os testes simulam a resposta da IA. Falta avaliar com receitas reais, sem dados pessoais.
- **Alarme para a pessoa.** Um navegador não garante o aviso na hora. O aviso à família é um apoio e também pode falhar ou atrasar.
- **Pesquisa com usuários.** Ainda não foi feita. As decisões acima são hipóteses.

## Tecnologias

Next.js, React, TypeScript, Tailwind CSS, Radix UI, React Hook Form, Zod, Dexie (IndexedDB), Better Auth, Supabase (Postgres e Realtime), Web Push, API da Anthropic, Vitest e Playwright.

Feito com apoio do Claude Code. Todos os dados de exemplo são fictícios.
