# Cuidado em dia

Ajuda quem cuida de um idoso que não lê a acompanhar os remédios dele.

A família cadastra os remédios. A pessoa vê **um remédio por vez**, com imagem, cor e voz, e toca no verde quando tomou. Os registros viram um resumo para a consulta.

## Como rodar

Precisa de Node 22 e pnpm 10.

```bash
pnpm install
pnpm dev
```

Abra http://localhost:3000 e toque em **Ver painel de exemplo**.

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
- **Dados só no aparelho.** São informações de saúde: não há conta, servidor nem rastreamento.

## Design

- **Cor:** base neutra. Pêssego, coral e ameixa indicam manhã, tarde e noite, sempre com ícone e texto junto.
- **Fonte:** Atkinson Hyperlegible Next, criada pelo Braille Institute para baixa visão.
- **Toque:** botões da tela da pessoa têm pelo menos 64 px. No painel, as ações têm pelo menos 44 px.
- **Acessibilidade:** os testes rodam o axe com regras WCAG 2.2 AA. Ferramenta automática não encontra tudo: falta testar com leitor de tela e com pessoas.

Os tokens estão em [`globals.css`](src/app/globals.css) e as regras de doses em [`doses.ts`](src/lib/doses.ts).

## O que ficou de fora

- **Acompanhar de outro celular.** Exige conta, servidor e consentimento.
- **Alarme.** Um navegador não garante o aviso na hora, e um alarme que falha é pior do que nenhum.
- **Pesquisa com usuários.** Ainda não foi feita. As decisões acima são hipóteses.

## Tecnologias

Next.js, React, TypeScript, Tailwind CSS, Radix UI, React Hook Form, Zod, Dexie (IndexedDB), Vitest e Playwright.

Feito com apoio do Claude Code. Todos os dados de exemplo são fictícios.
