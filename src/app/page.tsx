"use client";

import {
  ArrowRight, Award, BookOpen, Check, Clock3,
  Flame, GraduationCap, Menu, Play, Search, Sparkles, Star, Trophy,
  Users, X, Zap,
} from "lucide-react";
import { FormEvent, useState } from "react";

type Screen = "home" | "loading" | "result";

type CrewData = {
  aluno?: {
    nivel?: string;
    objetivo?: string;
    estilo?: string;
    horas_semana?: number;
    conhecimento_previo?: string;
  };
  tema?: { nome_normalizado?: string; categoria?: string };
  trilha?: {
    nome?: string;
    descricao?: string;
    modulos?: Array<{
      nome?: string;
      objetivo?: string;
      recursos?: Array<{
        tipo?: string;
        titulo?: string;
        url_real?: string;
        url?: string;
        "plataforma/fonte"?: string;
        plataforma?: string;
        duracao_estimada?: string;
        idioma?: string;
      }>;
      desafio?: string;
      desafio_pratico?: string;
      pontos?: number;
    }>;
  };
  gamificacao?: {
    pontuacao?: Record<string, number>;
    conquistas?: Array<{
      nome?: string;
      emoji?: string;
      descricao?: string;
    }>;
    loja_temas?: Array<{
      nome?: string;
      emoji?: string;
      custo_pontos?: number;
    }>;
  };
  dicas_estudo?: string[];
};

type LearningModule = NonNullable<
  NonNullable<CrewData["trilha"]>["modulos"]
>[number];

const trails = [
  ["🐍", "Python do Zero", "De iniciante a desenvolvedor Python", "#b9f365", "8 módulos"],
  ["🌐", "Desenvolvimento Web", "HTML, CSS, React, Node.js e banco de dados", "#ffc75f", "10 módulos"],
  ["📊", "Ciência de Dados", "Python, estatística, ML e visualização", "#a8dcff", "8 módulos"],
  ["🤖", "Inteligência Artificial", "Machine Learning, Deep Learning e LLMs", "#d5b8ff", "9 módulos"],
  ["📱", "Desenvolvimento Mobile", "React Native, do zero ao deploy", "#ffadad", "7 módulos"],
  ["☁️", "Cloud & DevOps", "AWS, Docker, Kubernetes e CI/CD", "#a9ebdc", "7 módulos"],
  ["🎨", "UI/UX Design", "Figma, design systems e prototipação", "#ffb9df", "6 módulos"],
  ["🔒", "Cibersegurança", "Segurança, redes e ethical hacking", "#ffe07a", "8 módulos"],
];

const modules = [
  ["01", "Fundamentos e ambiente", "Prepare suas ferramentas e domine os conceitos essenciais para construir uma base sólida.", "1 semana", "4", "90"],
  ["02", "Construindo na prática", "Transforme conceitos em código com exercícios progressivos e feedback rápido.", "2 semanas", "6", "135"],
  ["03", "Projeto do mundo real", "Crie um projeto completo para consolidar o aprendizado e compor seu portfólio.", "2 semanas", "5", "150"],
  ["04", "Próximos passos", "Aprofunde os tópicos mais importantes e descubra como continuar evoluindo.", "1 semana", "4", "125"],
];

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [topic, setTopic] = useState("");
  const [priorKnowledge, setPriorKnowledge] = useState("");
  const [chosenTopic, setChosenTopic] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [apiError, setApiError] = useState("");
  const [crewStatus, setCrewStatus] = useState("Iniciando a Crew");
  const [crewResult, setCrewResult] = useState<unknown>(null);
  const [completedResources, setCompletedResources] = useState<Set<string>>(
    new Set(),
  );

  function startTrail(value: string, type: "selecao" | "texto_livre" = "selecao") {
    if (!value.trim()) return;
    const normalizedValue = value.trim();

    setChosenTopic(normalizedValue);
    setApiError("");
    setCompletedResources(new Set());
    window.scrollTo({ top: 0, behavior: "smooth" });
    void createPath(normalizedValue, type);
  }

  function submitTopic(event: FormEvent) {
    event.preventDefault();
    startTrail(topic, "texto_livre");
  }

  async function createPath(
    value: string,
    type: "selecao" | "texto_livre",
  ) {
    setApiError("");
    setCrewResult(null);
    setCrewStatus("Enviando dados para a CrewAI");
    setScreen("loading");

    try {
      const response = await fetch("/api/crew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo_entrada: type,
          valor_entrada: value,
          conhecimento_previo: priorKnowledge.trim() || "Não informado",
        }),
      });
      const kickoff = await response.json();
      if (!response.ok) {
        throw new Error(kickoff.message || kickoff.error || "API indisponível.");
      }
      if (!kickoff.kickoff_id) {
        throw new Error("A CrewAI não retornou um kickoff_id.");
      }

      await pollCrewStatus(kickoff.kickoff_id);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "API indisponível.");
      setScreen("result");
    }
  }

  async function pollCrewStatus(kickoffId: string) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const response = await fetch(
        `/api/crew/status/${encodeURIComponent(kickoffId)}`,
        { cache: "no-store" },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Falha ao consultar a CrewAI.");
      }

      const state = String(data.state || data.status || "").toUpperCase();
      setCrewStatus(data.status || data.state || "Processando sua trilha");

      if (["SUCCESS", "COMPLETED", "COMPLETE"].includes(state)) {
        setCrewResult(data.result ?? data);
        setScreen("result");
        return;
      }

      if (["FAILURE", "FAILED", "ERROR"].includes(state)) {
        throw new Error(data.error || data.message || "A execução da CrewAI falhou.");
      }

      await new Promise((resolve) => window.setTimeout(resolve, 5000));
    }

    throw new Error("A CrewAI demorou mais que o esperado para responder.");
  }

  function markResourceComplete(resourceId: string) {
    setCompletedResources((current) => {
      if (current.has(resourceId)) return current;
      const updated = new Set(current);
      updated.add(resourceId);
      return updated;
    });
  }

  if (screen === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-5 text-white">
        <div className="max-w-xl text-center">
          <div className="agent-loader mx-auto"><Sparkles size={30} /></div>
          <p className="mt-10 text-xs font-black uppercase tracking-[.2em] text-lime">Agentes trabalhando</p>
          <h1 className="mt-4 text-4xl font-black tracking-[-.05em] sm:text-6xl">Criando algo só seu.</h1>
          <p className="mt-5 text-lg text-white/55">Analisando seu perfil, pesquisando recursos gratuitos e montando sua trilha.</p>
          <p className="mt-4 text-sm font-medium text-lime">{crewStatus}</p>
          <div className="mt-10 flex justify-between text-[10px] font-bold text-white/40"><span className="text-lime">Perfil analisado</span><span>Curando conteúdo</span><span>Gamificando</span></div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="loading-bar h-full rounded-full bg-lime" /></div>
        </div>
      </main>
    );
  }

  if (screen === "result") {
    const data = parseCrewResult(crewResult);
    const learningPath = data?.trilha;
    const pathModules = learningPath?.modulos ?? [];
    const resourceCount = pathModules.reduce(
      (total, module) => total + (module.recursos?.length ?? 0),
      0,
    );
    const totalPoints =
      data?.gamificacao?.pontuacao?.total_maximo_possivel ??
      pathModules.reduce((total, module) => total + (module.pontos ?? 0), 0);
    const completedCount = Math.min(completedResources.size, resourceCount);
    const progressPercentage = resourceCount
      ? Math.round((completedCount / resourceCount) * 100)
      : 0;
    const pointsPerResource =
      data?.gamificacao?.pontuacao?.conclusao_recurso ?? 10;
    const earnedPoints = completedCount * pointsPerResource;
    const displayModules: LearningModule[] = pathModules.length
      ? pathModules
      : modules.map(([, title, objective, , resources, points]) => ({
          nome: title,
          objetivo: objective,
          recursos: Array.from({ length: Number(resources) }, () => ({})),
          pontos: Number(points),
        }));
    const displayTopic =
      data?.tema?.nome_normalizado || learningPath?.nome || chosenTopic;

    return (
      <main className="min-h-screen bg-cream">
        <header className="border-b border-black/10"><div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8"><Logo /><div className="flex items-center gap-3"><span className="hidden items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-black sm:flex"><Zap size={16} /> {earnedPoints} pts</span><span className="flex size-10 items-center justify-center rounded-full bg-ink font-black text-lime">R</span></div></div></header>
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
            <span className="eyebrow border-white/20 text-white">Sua nova trilha</span>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-8">
              <div><h1 className="text-4xl font-black tracking-[-.05em] sm:text-6xl">{displayTopic}</h1><p className="mt-5 max-w-2xl text-lg text-white/60">{learningPath?.descricao || `Uma jornada prática e personalizada para você dominar ${chosenTopic} no seu ritmo.`}</p></div>
              <button className="primary-button" onClick={() => document.getElementById("modules")?.scrollIntoView({ behavior: "smooth" })}>Começar agora <Play size={16} fill="currentColor" /></button>
            </div>
            <div className="mt-12 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">{[[pathModules.length || "—", "módulos"], [data?.aluno?.horas_semana ? `${data.aluno.horas_semana}h` : "—", "por semana"], [resourceCount || "—", "recursos"], [totalPoints || "—", "pontos"]].map(([v, l]) => <div className="rounded-2xl border border-white/10 bg-white/5 p-4" key={String(l)}><p className="text-xl font-black text-lime">{v}</p><p className="text-xs text-white/45">{l}</p></div>)}</div>
          </div>
        </section>
        <section id="modules" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="flex items-end justify-between"><div><span className="eyebrow">Seu plano</span><h2 className="section-title mt-3">Rota de aprendizagem</h2></div><span className="text-sm font-bold text-muted">{progressPercentage}% concluído</span></div>
            <div className="mt-8 space-y-4">
              {displayModules.map((module, index) => (
                <article className="rounded-[2.5rem] border border-black/10 bg-white p-6 sm:p-8" key={`${module.nome}-${index}`}>
                  <div className="flex items-start gap-4">
                    <div className="module-number">{String(index + 1).padStart(2, "0")}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3"><h3 className="text-2xl font-medium">{module.nome}</h3>{index === 0 && <span className="rounded-full bg-lime px-3 py-1 text-[9px] font-black uppercase text-white">Comece aqui</span>}</div>
                      <p className="mt-2 text-sm leading-6 text-muted">{module.objetivo}</p>
                      <div className="mt-4 flex gap-4 text-xs font-bold text-muted"><span className="meta"><BookOpen /> {module.recursos?.length ?? 0} recursos</span><span className="meta"><Zap /> {module.pontos ?? 0} pts</span></div>
                    </div>
                  </div>

                  {!!module.recursos?.some((resource) => resource.titulo) && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {module.recursos.map((resource, resourceIndex) => {
                        const url = resource.url_real || resource.url;
                        const resourceId = `${index}-${resourceIndex}-${resource.titulo || url || "recurso"}`;
                        const completed = completedResources.has(resourceId);
                        return (
                          <div className={`rounded-2xl border bg-cream p-4 ${completed ? "border-lime" : "border-black/10"}`} key={resourceId}>
                            <span className="text-[9px] font-black uppercase tracking-widest text-lime">{friendlyResourceType(resource.tipo)}</span>
                            <h4 className="mt-2 text-sm font-bold leading-5">{resource.titulo || "Recurso de estudo"}</h4>
                            <p className="mt-2 text-[11px] text-muted">{resource["plataforma/fonte"] || resource.plataforma || "Fonte online"}{resource.duracao_estimada ? ` · ${resource.duracao_estimada}` : ""}{resource.idioma ? ` · ${resource.idioma}` : ""}</p>
                            {url && <a onClick={() => markResourceComplete(resourceId)} className="mt-4 inline-flex items-center gap-1 text-xs font-black text-lime" href={url} target="_blank" rel="noreferrer">{completed ? <><Check size={13} /> Recurso acessado</> : <>Abrir recurso <ArrowRight size={13} /></>}</a>}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(module.desafio || module.desafio_pratico) && (
                    <div className="mt-5 rounded-2xl bg-[#fff0eb] p-4"><p className="text-[10px] font-black uppercase tracking-widest text-lime">Desafio prático</p><p className="mt-2 text-sm leading-6">{module.desafio || module.desafio_pratico}</p></div>
                  )}
                </article>
              ))}
            </div>

            {!!data?.dicas_estudo?.length && (
              <section className="mt-10 rounded-[2.5rem] bg-ink p-7 text-white sm:p-9">
                <span className="eyebrow border-white/20 text-white">Feito para você</span>
                <h2 className="mt-4 text-3xl font-medium">Dicas para aproveitar melhor</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">{data.dicas_estudo.map((tip, index) => <div className="flex gap-3 rounded-2xl bg-white/5 p-4 text-sm leading-6 text-white/70" key={tip}><span className="font-black text-lime">0{index + 1}</span><p>{tip}</p></div>)}</div>
              </section>
            )}

            {!data && crewResult !== null && (
              <details className="mt-8 rounded-2xl border border-black/10 bg-white p-5">
                <summary className="cursor-pointer text-sm font-bold">Ver resposta original da CrewAI</summary>
                <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap text-xs leading-6 text-muted">{formatCrewResult(crewResult)}</pre>
              </details>
            )}
          </div>
          <aside className="space-y-5">
            <div className="rounded-3xl bg-lime p-6 text-white"><div className="flex justify-between font-black"><span>Seu progresso</span><Trophy size={20} /></div><p className="mt-7 text-5xl font-black">{earnedPoints} <span className="text-sm">/ {totalPoints || 0} pts</span></p><div className="mt-4 h-2 overflow-hidden rounded-full bg-black/15"><div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${progressPercentage}%` }} /></div><p className="mt-4 text-xs font-bold">{completedCount ? `${completedCount} de ${resourceCount} recursos acessados` : "Abra o primeiro recurso para pontuar!"}</p></div>
            <div className="rounded-3xl border border-black/10 bg-white p-6"><div className="flex justify-between font-black"><span>Conquistas</span><Award size={19} /></div><div className="mt-5 flex flex-wrap gap-3">{(data?.gamificacao?.conquistas ?? []).slice(0, 5).map((achievement, index) => <div className={`group relative flex size-11 items-center justify-center rounded-full bg-cream text-xl ${index ? "grayscale opacity-40" : ""}`} title={achievement.nome} key={`${achievement.nome}-${index}`}>{achievement.emoji || "🏅"}</div>)}</div></div>
            <div className="rounded-3xl border border-black/10 bg-white p-6"><p className="text-xs font-black uppercase tracking-widest text-muted">Seu perfil</p><h3 className="mt-2 text-lg font-black capitalize">{data?.aluno?.estilo || "Misto"} · {data?.aluno?.nivel || "Iniciante"}</h3><p className="mt-2 text-sm leading-6 text-muted">{data?.aluno?.objetivo || "Uma trilha equilibrada e adaptada ao seu objetivo."}</p>{data?.aluno?.horas_semana && <p className="mt-4 flex items-center gap-2 text-xs font-bold"><Clock3 size={14} /> {data.aluno.horas_semana} horas por semana</p>}</div>
            {!!data?.gamificacao?.loja_temas?.length && <div className="rounded-3xl border border-black/10 bg-white p-6"><p className="text-xs font-black uppercase tracking-widest text-muted">Temas para desbloquear</p><div className="mt-4 space-y-3">{data.gamificacao.loja_temas.slice(0, 4).map((theme) => <div className="flex items-center justify-between text-sm" key={theme.nome}><span className="font-bold">{theme.emoji} {theme.nome}</span><span className="text-xs text-muted">{theme.custo_pontos} pts</span></div>)}</div></div>}
            {apiError && <p className="rounded-xl bg-red-100 p-4 text-xs font-bold text-red-900">Falha na integração: {apiError}</p>}
          </aside>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream">
      <header className="crew-header relative z-20 border-b border-white/15 bg-black text-white">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo light />
          <nav className="hidden items-center gap-8 text-sm font-bold md:flex"><a href="#trilhas">Explorar trilhas</a><a href="#como-funciona">Como funciona</a><a href="#beneficios">Benefícios</a></nav>
          <button className="small-button hidden md:flex" onClick={() => document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" })}>Começar grátis</button>
          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Abrir menu">{menuOpen ? <X /> : <Menu />}</button>
        </div>
        {menuOpen && <nav className="absolute inset-x-0 top-20 grid gap-4 border-b bg-cream p-6 font-bold text-ink md:hidden"><a href="#trilhas">Explorar trilhas</a><a href="#como-funciona">Como funciona</a><button className="small-button justify-center">Começar grátis</button></nav>}
      </header>

      <section className="crew-hero relative overflow-hidden bg-black text-white">
        <div className="hero-grid absolute inset-0 opacity-35" />
        <div className="relative mx-auto grid min-h-[680px] max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-2 text-xs font-medium backdrop-blur"><Sparkles size={14} /> Powered by multi-agent collaboration</div>
            <h1 className="mt-7 max-w-3xl text-5xl font-medium leading-[.97] tracking-[-.055em] sm:text-7xl">Aprenda do seu jeito. <span className="marker">Evolua de verdade.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-muted">Trilhas únicas, montadas para o seu nível, objetivo e rotina — com os melhores recursos gratuitos da internet.</p>
            <form id="discover" onSubmit={submitTopic} className="mt-9 flex max-w-xl flex-col gap-2 rounded-2xl border border-black/10 bg-white p-2 text-ink shadow-xl shadow-black/5">
              <div className="flex items-center gap-3 px-3"><Search className="text-muted" size={20} /><input value={topic} onChange={(e) => setTopic(e.target.value)} className="h-12 w-full bg-transparent text-sm font-semibold outline-none" placeholder="O que você quer aprender?" required /></div>
              <div className="h-px bg-black/10" />
              <div className="flex flex-col gap-2 sm:flex-row">
                <input value={priorKnowledge} onChange={(e) => setPriorKnowledge(e.target.value)} className="h-12 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted" placeholder="O que você já sabe? (opcional)" />
                <button className="primary-button justify-center">Criar minha trilha <ArrowRight size={17} /></button>
              </div>
            </form>
            <p className="mt-4 flex items-center gap-2 text-xs font-bold text-muted"><Check size={14} /> Grátis para começar · Sem cartão de crédito</p>
          </div>
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -left-4 top-10 z-10 rounded-2xl bg-ink p-4 text-white shadow-xl sm:-left-10"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-lime text-ink"><Flame size={18} /></span><div><p className="font-black">7 dias</p><p className="text-[10px] text-white/50">de sequência</p></div></div></div>
            <div className="hero-card rotate-[2deg]">
              <div className="flex justify-between"><span className="rounded-full bg-purple/25 px-3 py-1.5 text-[10px] font-black uppercase">Trilha personalizada</span><span>🤖</span></div>
              <p className="mt-8 text-xs font-black uppercase tracking-widest text-muted">Sua jornada</p><h2 className="mt-2 text-3xl font-black tracking-[-.04em]">IA Generativa<br />para Desenvolvedores</h2>
              <div className="mt-8 space-y-3">{[["✓", "Fundamentos de LLMs", "Concluído"], ["02", "Prompt Engineering", "Em andamento"], ["03", "Construindo agentes", "Bloqueado"]].map(([n, t, s], i) => <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-cream/70 p-3" key={t}><span className={`flex size-9 items-center justify-center rounded-full text-xs font-black ${i === 0 ? "bg-ink text-lime" : i === 1 ? "bg-lime" : "bg-black/5"}`}>{n}</span><div className="flex-1"><p className="text-sm font-black">{t}</p><p className="text-[10px] text-muted">{s}</p></div>{i === 1 && <Play size={14} />}</div>)}</div>
              <div className="mt-6 flex justify-between border-t border-black/10 pt-5 text-xs font-bold"><span>Progresso</span><span>38%</span></div><div className="mt-2 h-2 rounded-full bg-black/10"><div className="h-full w-[38%] rounded-full bg-ink" /></div>
            </div>
            <div className="absolute -bottom-7 -right-2 z-10 rounded-2xl bg-lime p-4 shadow-xl sm:-right-8"><div className="flex items-center gap-3"><Trophy /><div><p className="font-black">+75 pts</p><p className="text-[10px]">Módulo concluído!</p></div></div></div>
          </div>
        </div>
      </section>

      <section id="trilhas" className="bg-ink py-20 text-white sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><span className="eyebrow border-white/15 text-white">Explore possibilidades</span><h2 className="mt-4 max-w-2xl text-4xl font-black tracking-[-.05em] sm:text-6xl">Comece por uma trilha popular.</h2></div><p className="max-w-sm text-sm leading-6 text-white/50">Escolha um ponto de partida. Nossa IA adapta todo o conteúdo para você.</p></div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{trails.map(([emoji, title, description, color, lessons]) => <button className="trail-card group text-left" onClick={() => startTrail(title)} key={title}><div className="flex justify-between"><span className="flex size-12 items-center justify-center rounded-2xl text-2xl" style={{ background: color }}>{emoji}</span><ArrowRight className="opacity-0 transition group-hover:opacity-100" /></div><h3 className="mt-7 text-xl font-black">{title}</h3><p className="mt-2 min-h-10 text-sm text-white/45">{description}</p><p className="mt-6 text-[10px] font-bold text-white/40">{lessons} · Personalizável</p></button>)}</div>
        </div>
      </section>

      <section id="como-funciona" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="text-center"><span className="eyebrow">Simples e pessoal</span><h2 className="section-title mx-auto mt-4 max-w-2xl">Da curiosidade à conquista em três passos.</h2></div>
          <div className="mt-16 grid gap-10 md:grid-cols-3">{[[Search, "01", "Escolha seu tema", "Selecione uma trilha ou conte o que deseja aprender."], [Users, "02", "Conte sobre você", "Um questionário entende seu nível, objetivo e rotina."], [Sparkles, "03", "Receba sua trilha", "Agentes pesquisam, organizam e gamificam sua jornada."]].map(([Icon, number, title, desc]) => { const I = Icon as typeof Search; return <div className="text-center" key={number as string}><div className="relative mx-auto flex size-24 items-center justify-center rounded-[2rem] border bg-white shadow-lg"><I /><span className="absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full bg-lime text-[10px] font-black">{number as string}</span></div><h3 className="mt-7 text-xl font-black">{title as string}</h3><p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-muted">{desc as string}</p></div>})}</div>
        </div>
      </section>

      <section id="beneficios" className="mx-3 mb-3 bg-[#f2f2f2] sm:mx-5">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div><span className="eyebrow">Aprender pode ser divertido</span><h2 className="section-title mt-4">Seu progresso merece recompensas.</h2><p className="mt-6 text-lg leading-8 text-muted">Ganhe pontos estudando, desbloqueie conquistas e personalize sua experiência.</p><div className="mt-8 grid gap-3 sm:grid-cols-2">{[[Star, "Pontos por progresso"], [Flame, "Sequências de estudo"], [Award, "Conquistas reais"], [Sparkles, "Temas exclusivos"]].map(([Icon, label]) => { const I = Icon as typeof Star; return <div className="flex items-center gap-3 rounded-xl bg-white/60 p-4 text-sm font-black" key={label as string}><I size={18} />{label as string}</div>})}</div></div>
          <div className="rounded-[2rem] bg-white p-7 shadow-2xl"><div className="flex justify-between"><div><p className="text-xs font-black uppercase text-muted">Seu saldo</p><p className="mt-1 text-4xl font-black">1.240 <span className="text-lg">pts</span></p></div><span className="flex size-14 items-center justify-center rounded-2xl bg-lime"><Zap /></span></div><h3 className="mt-8 font-black">Loja de temas</h3><div className="mt-4 grid grid-cols-3 gap-3">{[["🌙", "Neon", "#181829"], ["🌸", "Sakura", "#ffd4e8"], ["⚡", "Cyber", "#ffe762"]].map(([icon, title, color]) => <div className="rounded-2xl border p-3" key={title}><div className="flex aspect-square items-center justify-center rounded-xl text-2xl" style={{ background: color }}>{icon}</div><p className="mt-2 text-xs font-black">{title}</p><p className="text-[9px] text-muted">100 pts</p></div>)}</div></div>
        </div>
      </section>

      <footer className="bg-ink px-5 py-12 text-white"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 sm:flex-row"><Logo light /><p className="text-xs text-white/35">© 2026 Crew College. Aprenda hoje. Transforme amanhã.</p></div></footer>
    </main>
  );
}

function Logo({ light = false }: { light?: boolean }) {
  return <div className={`flex items-center gap-2.5 ${light ? "text-white" : "text-ink"}`}><span className="flex size-9 items-center justify-center rounded-md bg-lime text-white"><GraduationCap size={21} /></span><span className="text-lg font-semibold tracking-[-.04em]">crew<span className="text-purple-dark">college</span></span></div>;
}

function formatCrewResult(result: unknown) {
  const parsed = parseCrewResult(result);
  if (parsed) return JSON.stringify(parsed, null, 2);
  if (typeof result !== "string") return JSON.stringify(result, null, 2);

  try {
    return JSON.stringify(JSON.parse(result), null, 2);
  } catch {
    return result;
  }
}

function parseCrewResult(input: unknown): CrewData | null {
  let value = input;

  for (let depth = 0; depth < 6; depth += 1) {
    if (isCrewData(value)) return value;

    if (Array.isArray(value)) {
      for (let index = value.length - 1; index >= 0; index -= 1) {
        const item = value[index];
        const candidate =
          item && typeof item === "object"
            ? (item as Record<string, unknown>).content ??
              (item as Record<string, unknown>).result ??
              item
            : item;
        const parsedItem = parseCrewResult(candidate);
        if (parsedItem) return parsedItem;
      }
      return null;
    }

    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      const nested =
        record.result ?? record.raw ?? record.output ?? record.json_dict;
      if (nested === undefined || nested === value) return null;
      value = nested;
      continue;
    }

    if (typeof value !== "string") return null;

    const cleaned = value
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    const candidates = [
      cleaned,
      cleaned.replace(/\\"/g, '"').replace(/\\n/g, "\n"),
      cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1),
    ].filter(Boolean);

    let parsed: unknown;
    for (const candidate of candidates) {
      try {
        parsed = JSON.parse(candidate);
        break;
      } catch {
        // Try the next representation. CrewAI may return nested JSON strings.
      }
    }

    if (parsed === undefined || parsed === value) return null;
    value = parsed;
  }

  return isCrewData(value) ? value : null;
}

function isCrewData(value: unknown): value is CrewData {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return "trilha" in record || "tema" in record || "gamificacao" in record;
}

function friendlyResourceType(type?: string) {
  const labels: Record<string, string> = {
    video: "Vídeo",
    curso: "Curso",
    livro: "Livro",
    artigo: "Artigo",
    projeto_pratico: "Projeto prático",
    documentacao: "Documentação",
  };
  return labels[type ?? ""] ?? "Material de estudo";
}
