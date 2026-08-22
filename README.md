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
