# Crew College

POC em **Next.js** para demonstrar uma plataforma de trilhas de aprendizado personalizadas por agentes **CrewAI**. Interface inspirada no design da CrewAI, pensada para usuários não técnicos.

## O que faz

1. Usuário informa **o que quer aprender** e **o que já sabe** (opcional).
2. Frontend dispara a crew via API (`/kickoff`) e acompanha o status até concluir.
3. Resultado é exibido em cards amigáveis: módulos, recursos, desafios, perfil, pontos e conquistas.
4. Ao clicar em **Abrir recurso**, o progresso e a pontuação são atualizados.

## Stack

- Next.js 16 · React 19 · TypeScript · Tailwind CSS 4

## Rodar localmente

```bash
npm install
cp .env.example .env.local
npm run dev
```

Acesse `http://localhost:3000`.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha os valores. As duas variáveis são **obrigatórias**: sem elas, as rotas `/api/crew` respondem `503`.

| Variável | Uso | Como obter |
| --- | --- | --- |
| `CREWAI_API_URL` | URL base do backend que executa a crew (sem barra no final). O Next.js chama `{URL}/inputs`, `{URL}/kickoff` e `{URL}/status/{id}`. | No [CrewAI AMP](https://app.crewai.com) (ou no endpoint do seu deploy), abra a crew publicada e copie a **API URL** / base do webhook. Ex.: `https://sua-crew.crewai.com`. |
| `CREWAI_API_KEY` | Bearer token enviado só pelo servidor (`Authorization: Bearer …`). Não aparece no frontend. | No mesmo painel, gere ou copie o **user bearer token** (ou a API key da crew) com permissão para kickoff e consulta de status. |

Exemplo de `.env.local`:

```env
CREWAI_API_URL=https://sua-crew.crewai.com
CREWAI_API_KEY=seu-user-bearer-token
```

Payload enviado à crew:

```json
{
  "tipo_entrada": "texto_livre",
  "valor_entrada": "Quero aprender sobre CrewAI",
  "conhecimento_previo": "Estou começando do zero"
}
```

O token fica apenas no servidor (rotas `/api/crew` e `/api/crew/status/[id]`).

## Deploy (Vercel)

Importe o repositório e configure `CREWAI_API_URL` e `CREWAI_API_KEY` em **Environment Variables**.

## Estrutura

```
src/app/
├── page.tsx              # UI principal e fluxo do usuário
├── api/crew/route.ts     # Proxy → POST /kickoff
└── api/crew/status/[id]/ # Proxy → GET /status/{id}
```
