import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import { api } from "../services/api";
import { Brand, RatingFaces, usePageTransition } from "../components/components";
import { ReadAloud } from "../components/ReadAloud";
import type { Question, Sector, Survey } from "../models/types";
import "../styles/patient.css";

type Value = string | number;
type Stage = "welcome" | "context" | "question" | "comment" | "thanks";
type PublicSurvey = {
  sector: Sector;
  survey: Survey;
  questions: Question[];
  demo?: boolean;
  settings?: {
    commentLimit?: number;
    autoResetSeconds?: number;
    lowScoreThreshold?: number;
  };
};
type ResponseSession = { id: string; token: string; questions?: Question[] };
type Draft = { body: Record<string, string | number>; revision: number; dirty: boolean; failed: boolean; timer?: number };

function dayBeforeToday(offset = 0) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

const suggestionTopics = [
  { label: "limpeza", match: /limpeza|higiene|limpo|banheiro/, phrases: ["A limpeza do ambiente estava adequada.", "A limpeza do ambiente poderia melhorar.", "Gostaria de encontrar os banheiros mais limpos."] },
  { label: "espera", match: /espera|demora|tempo|fila/, phrases: ["Recebi informações sobre o tempo de espera.", "O tempo de espera poderia melhorar.", "Gostaria de receber uma previsão de atendimento."] },
  { label: "alimentação", match: /alimenta|refeic|comida/, phrases: ["A alimentação atendeu às minhas necessidades.", "Gostaria de receber mais informações sobre a alimentação.", "A qualidade da alimentação poderia melhorar."] },
  { label: "estrutura", match: /estrutura|instalac|conforto|ambiente|quarto/, phrases: ["O ambiente estava confortável durante meu atendimento.", "As instalações poderiam ser mais confortáveis.", "Gostaria de melhorias na estrutura do ambiente."] },
  { label: "informações", match: /informac|explica|duvida|orientac|comunicac/, phrases: ["Consegui esclarecer minhas dúvidas.", "Recebi informações claras sobre o atendimento.", "Gostaria de receber explicações mais claras."] },
  { label: "recepção", match: /recepc|acolh|entrada/, phrases: ["Fui bem recebido(a) na chegada.", "Gostaria de receber orientações mais claras na recepção.", "O atendimento na recepção poderia melhorar."] },
  { label: "equipe", match: /equipe|enferm|medic|profission|atendimento|tratamento/, phrases: ["Fui tratado(a) com respeito pela equipe.", "A equipe ouviu minhas necessidades.", "Gostaria de mais atenção durante o atendimento."] },
] as const;
const generalSuggestions = ["Fui tratado(a) com respeito.", "Recebi informações claras sobre o atendimento.", "Gostaria de receber informações mais claras.", "O atendimento poderia melhorar."];

function Suggestions({ value, onSelect, disabled, limit, target, question, sector }: { value: string; onSelect: (value: string) => void; disabled: boolean; limit: number; target: string; question?: Question; sector: string }) {
  const normalized = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const topic = [question?.text, question?.category].filter(Boolean).map((text) => suggestionTopics.find((item) => item.match.test(normalized(text!)))).find(Boolean);
  const phrases = topic?.phrases ?? generalSuggestions;
  const append = (phrase: string) => `${value}${value && !value.endsWith("\n") ? "\n" : ""}${phrase}`;
  const used = (phrase: string) => value.includes(phrase);
  return (
    <div className="patient-suggestions">
      <strong>{topic ? `Sugestões sobre ${topic.label}` : `Sugestões gerais sobre o atendimento em ${sector}`}</strong>
      <span>Escolha somente frases que representem sua experiência. Você pode combinar e editar.</span>
      <div>{phrases.map((text) => (
        <button key={text} type="button" disabled={disabled || used(text) || append(text).length > limit} onClick={() => {
          const next = append(text);
          onSelect(next);
          const field = document.getElementById(target) as HTMLTextAreaElement | null;
          field?.focus();
          requestAnimationFrame(() => field?.setSelectionRange(next.length, next.length));
        }}>{text}</button>
      ))}</div>
      {phrases.some((text) => !used(text) && append(text).length > limit) && <small>Algumas frases não cabem no limite deste campo.</small>}
    </div>
  );
}

export default function PatientSurvey({ slug }: { slug: string }) {
  const [context, setContext] = useState<PublicSurvey | null>(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState<Stage>("welcome");
  const [session, setSession] = useState<ResponseSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [values, setValues] = useState<Record<string, Value>>({});
  const [draftText, setDraftText] = useState("");
  const [dateMode, setDateMode] = useState("");
  const [otherDate, setOtherDate] = useState("");
  const [attendedTime, setAttendedTime] = useState("");
  const [shift, setShift] = useState("");
  const [comment, setComment] = useState("");
  const [manifestationType, setManifestationType] = useState("outro");
  const [wantsContact, setWantsContact] = useState(false);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failedAnswer, setFailedAnswer] = useState<Value | undefined>();
  const [pendingAnswer, setPendingAnswer] = useState<{ questionId: string; value: Value } | null>(null);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [autoResetPaused, setAutoResetPaused] = useState(false);
  const [draftStatus, setDraftStatus] = useState("");
  const drafts = useRef<Record<string, Draft>>({});
  const pendingSaves = useRef<Record<string, { revision: number; promise: Promise<boolean> }>>({});
  const sessionRef = useRef<ResponseSession | null>(null);
  const contentRef = usePageTransition(
    `${loading ? "loading" : stage}:${questionIndex}`,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const requestInFlight = useRef(false);
  const commentHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusComment = useRef(false);
  const currentQuestion = questions[questionIndex];
  const npsQuestion = questions.find((item) => item.type === "nps");
  const nps = npsQuestion ? values[npsQuestion.id] : undefined;
  const currentValue = currentQuestion ? values[currentQuestion.id] : undefined;
  const displayedValue = pendingAnswer && pendingAnswer.questionId === currentQuestion?.id ? pendingAnswer.value : currentValue;
  const showComment = typeof displayedValue === "number" && (
    (currentQuestion?.type === "rating" && displayedValue <= 2) ||
    (currentQuestion?.type === "nps" && displayedValue <= 6)
  );
  const commentLimit = context?.settings?.commentLimit ?? 1000;
  const autoResetSeconds = context?.settings?.autoResetSeconds ?? 10;
  const busyMessage = savingAnswer ? "Salvando sua resposta…" : !busy
    ? ""
    : stage === "context"
      ? "Iniciando pesquisa…"
      : stage === "comment"
        ? "Enviando pesquisa…"
        : "Salvando sua resposta…";
  const isLowNps =
    typeof nps === "number" &&
    nps <= 6;

  function updateDraftStatus() {
    const pending = Object.values(drafts.current).filter((draft) => draft.dirty);
    setDraftStatus(pending.some((draft) => draft.failed)
      ? "Não foi possível salvar alguns textos. Tente novamente."
      : pending.length ? "Salvando textos…" : "Textos salvos.");
  }

  async function saveDraft(key: string): Promise<boolean> {
    const draft = drafts.current[key];
    if (!session || sessionRef.current !== session || !draft?.dirty) return true;
    window.clearTimeout(draft.timer);
    const pending = pendingSaves.current[key];
    if (pending) {
      const result = await pending.promise;
      if (pending.revision === draft.revision || sessionRef.current !== session) return result;
      return saveDraft(key);
    }
    const revision = draft.revision;
    const body = { token: session.token, ...draft.body, revision };
    const promise = api(`/api/public/responses/${encodeURIComponent(session.id)}`, { method: "PUT", body })
      .then(() => {
        if (drafts.current[key] === draft && draft.revision === revision) {
          draft.dirty = false;
          draft.failed = false;
          updateDraftStatus();
        }
        return true;
      })
      .catch(() => {
        if (drafts.current[key] === draft && draft.revision === revision) {
          draft.failed = true;
          updateDraftStatus();
        }
        return false;
      });
    pendingSaves.current[key] = { revision, promise };
    try { return await promise; }
    finally {
      if (pendingSaves.current[key]?.promise === promise) delete pendingSaves.current[key];
    }
  }

  function queueDraft(key: string, body: Record<string, string | number>) {
    const previous = drafts.current[key];
    if (previous) window.clearTimeout(previous.timer);
    const draft: Draft = { body, revision: (previous?.revision ?? 0) + 1, dirty: true, failed: false };
    drafts.current[key] = draft;
    draft.timer = window.setTimeout(() => void saveDraft(key), 600);
    updateDraftStatus();
  }

  async function saveAllDrafts() {
    const results = await Promise.all(Object.keys(drafts.current).map(saveDraft));
    return results.every(Boolean) && !Object.values(drafts.current).some((draft) => draft.dirty);
  }

  function updateText(value: string) {
    setDraftText(value);
    if (!currentQuestion) return;
    setValues((previous) => ({ ...previous, [currentQuestion.id]: value }));
    queueDraft(`question:${currentQuestion.id}`, {
      questionId: currentQuestion.id,
      value,
    });
  }

  function updateComment(value: string, type = manifestationType) {
    setComment(value);
    queueDraft("comment", { comment: value, manifestationType: type });
  }

  function flushOnExit() {
    const currentSession = sessionRef.current;
    if (!currentSession) return;
    let remaining = 60000;
    for (const draft of Object.values(drafts.current)) {
      if (!draft.dirty) continue;
      const body = JSON.stringify({ token: currentSession.token, ...draft.body, revision: draft.revision });
      const size = new TextEncoder().encode(body).length;
      if (size <= remaining) {
        remaining -= size;
        void fetch(`/api/public/responses/${encodeURIComponent(currentSession.id)}`, {
          method: "PUT", credentials: "same-origin", keepalive: true,
          headers: { "Content-Type": "application/json" }, body,
        }).catch(() => {});
      }
    }
  }

  useEffect(() => {
    if (!session) return;
    const onPageHide = flushOnExit;
    const flush = () => { if (document.visibilityState === "hidden") onPageHide(); };
    const online = () => { void saveAllDrafts(); };
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("online", online);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("online", online);
    };
  }, [session]);

  async function load(signal?: AbortSignal) {
    setLoading(true);
    setError("");
    try {
      const result = await api<PublicSurvey>(
        `/api/public/sectors/${encodeURIComponent(slug)}`,
        { signal },
      );
      if (signal?.aborted) return;
      setContext(result);
      setQuestions(result.questions ?? result.survey.questions ?? []);
    } catch (failure) {
      if (!signal?.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : "Não foi possível carregar a pesquisa.",
        );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    if (loading) return;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [loading, stage, questionIndex]);

  useEffect(() => {
    setError("");
    setFailedAnswer(undefined);
    setDraftText(
      currentQuestion && typeof values[currentQuestion.id] === "string"
        ? String(values[currentQuestion.id])
        : "",
    );
  }, [stage, questionIndex]);

  useEffect(() => {
    if (!focusComment.current || !showComment || !commentHeadingRef.current) return;
    focusComment.current = false;
    commentHeadingRef.current.focus({ preventScroll: true });
    commentHeadingRef.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [pendingAnswer, currentQuestion?.id, showComment, savingAnswer]);

  useEffect(() => {
    if (stage !== "thanks" || autoResetPaused) return;
    const timeout = window.setTimeout(reset, autoResetSeconds * 1000);
    return () => window.clearTimeout(timeout);
  }, [stage, autoResetSeconds, autoResetPaused]);

  function reset() {
    flushOnExit();
    for (const draft of Object.values(drafts.current)) window.clearTimeout(draft.timer);
    drafts.current = {};
    pendingSaves.current = {};
    sessionRef.current = null;
    setDraftStatus("");
    setSession(null);
    setValues({});
    setQuestionIndex(0);
    setDateMode("");
    setOtherDate("");
    setAttendedTime("");
    setShift("");
    setComment("");
    setManifestationType("outro");
    setWantsContact(false);
    setPhone("");
    setDraftText("");
    setError("");
    setFailedAnswer(undefined);
    setPendingAnswer(null);
    focusComment.current = false;
    setSavingAnswer(false);
    setAutoResetPaused(false);
    setStage("welcome");
  }

  function nextQuestion() {
    setPendingAnswer(null);
    void saveAllDrafts();
    setFailedAnswer(undefined);
    setError("");
    if (questionIndex + 1 < questions.length)
      setQuestionIndex((index) => index + 1);
    else setStage("comment");
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!context || requestInFlight.current) return;
    if (dateMode === "other" && !otherDate) {
      setError("Escolha a data do atendimento ou selecione “Não sei”.");
      return;
    }
    requestInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const attendedOn =
        dateMode === "today"
          ? dayBeforeToday()
          : dateMode === "yesterday"
            ? dayBeforeToday(1)
            : dateMode === "other"
              ? otherDate
              : undefined;
      const result = await api<ResponseSession>("/api/public/responses", {
        method: "POST",
        body: {
          sectorId: context.sector.id,
          attendedOn,
          attendedTime: attendedOn && attendedTime ? attendedTime : undefined,
          shift: shift || undefined,
        },
      });
      sessionRef.current = result;
      setSession(result);
      if (result.questions) setQuestions(result.questions);
      setQuestionIndex(0);
      setStage("question");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível iniciar. Tente novamente.",
      );
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  async function answer(value: Value) {
    if (!session || !currentQuestion || requestInFlight.current) return;
    requestInFlight.current = true;
    setSavingAnswer(true);
    focusComment.current = typeof value === "number" && ((currentQuestion.type === "rating" && value <= 2) || (currentQuestion.type === "nps" && value <= 6));
    setPendingAnswer({ questionId: currentQuestion.id, value });
    setError("");
    setFailedAnswer(undefined);
    try {
      await api(`/api/public/responses/${encodeURIComponent(session.id)}`, {
        method: "PUT",
        body: { token: session.token, questionId: currentQuestion.id, value },
      });
      setValues((previous) => ({ ...previous, [currentQuestion.id]: value }));
      setPendingAnswer(null);
      if (!(typeof value === "number" && (
        (currentQuestion.type === "rating" && value <= 2) ||
        (currentQuestion.type === "nps" && value <= 6)
      ))) nextQuestion();
    } catch (failure) {
      setFailedAnswer(value);
      setError(failure instanceof Error ? failure.message : "Não foi possível salvar a resposta. Tente novamente.");
    } finally {
      requestInFlight.current = false;
      setSavingAnswer(false);
    }
  }

  function back() {
    if (busy || savingAnswer) return;
    setPendingAnswer(null);
    void saveAllDrafts();
    if (stage === "comment") {
      setQuestionIndex(questions.length - 1);
      setStage("question");
    } else if (questionIndex > 0) setQuestionIndex((index) => index - 1);
    else reset();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || requestInFlight.current) return;
    if (typeof nps !== "number") {
      setError("Responda à pergunta de recomendação antes de enviar.");
      return;
    }
    if (wantsContact && !comment.trim()) {
      setError(
        "Escreva um comentário para que a ouvidoria possa ajudar com o retorno.",
      );
      return;
    }
    requestInFlight.current = true;
    setBusy(true);
    setError("");
    try {
      if (!await saveAllDrafts()) {
        setError("Não foi possível salvar seus textos. Tente novamente antes de enviar.");
        return;
      }
      await api(
        `/api/public/responses/${encodeURIComponent(session.id)}/submit`,
        {
          method: "POST",
          body: {
            token: session.token,
            nps,
            comment: comment.trim(),
            manifestationType,
            wantsContact,
            phone: wantsContact ? phone.trim() : undefined,
          },
        },
      );
      setValues({});
      sessionRef.current = null;
      setSession(null);
      setComment("");
      setPhone("");
      setWantsContact(false);
      setDraftText("");
      setStage("thanks");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível enviar sua pesquisa. Suas respostas foram mantidas; tente novamente.",
      );
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  }

  const draftMessage = draftStatus && (
    <div className="patient-draft-status" role="status">
      <span>{draftStatus}</span>
      {draftStatus.startsWith("Não") && <button type="button" disabled={busy} onClick={() => void saveAllDrafts()}>Tentar salvar textos novamente</button>}
    </div>
  );

  const errorMessage = error && (
    <div className="patient-error" role="alert">
      <span>{error}</span>
      {failedAnswer !== undefined && (
        <button
          type="button"
          disabled={busy || savingAnswer}
          onClick={() => void answer(failedAnswer)}
        >
          Tentar novamente
        </button>
      )}
    </div>
  );

  const commentFields = (
    <div className="patient-comment-fields">
      <label className="patient-comment-label" htmlFor="patient-comment-text">
        Comentário sobre seu atendimento (opcional)
      </label>
      <Suggestions value={comment} onSelect={updateComment} disabled={busy} limit={commentLimit} target="patient-comment-text" question={stage === "question" ? currentQuestion : undefined} sector={context?.sector.name ?? "seu setor"} />
      <div className="patient-comment-input">
        <textarea
          id="patient-comment-text"
          aria-describedby="patient-comment-limit"
          maxLength={commentLimit}
          disabled={busy}
          placeholder="Digite seu comentário aqui…"
          value={comment}
          onChange={(event) => updateComment(event.target.value)}
          onBlur={() => void saveDraft("comment")}
        />
        <small id="patient-comment-limit" data-speech-ignore>
          {comment.length}/{commentLimit}
        </small>
      </div>
      <p className="patient-comment-context">Este comentário acompanha toda a pesquisa. {stage === "question" && "Você pode continuar escrevendo nas próximas perguntas. "}O texto é salvo enquanto você escreve; só gera uma manifestação ao concluir.</p>
      {comment.trim() && (
        <label className="patient-field patient-comment-kind">
          Como você descreve seu comentário?
          <select
            value={manifestationType}
            disabled={busy}
            onChange={(event) => { setManifestationType(event.target.value); updateComment(comment, event.target.value); }}
          >
            <option value="outro">Outro</option>
            <option value="elogio">Elogio</option>
            <option value="reclamacao">Reclamação</option>
            <option value="sugestao">Sugestão</option>
          </select>
        </label>
      )}
      <label className="patient-contact-toggle">
        <input
          type="checkbox"
          checked={wantsContact}
          disabled={busy}
          onChange={(event) => {
            setWantsContact(event.target.checked);
          }}
        />
        Quero receber um retorno da ouvidoria.
      </label>
      {wantsContact ? (
        <label className="patient-field patient-phone">
          Telefone para retorno
          <input
            type="tel"
            aria-describedby="patient-phone-hint"
            inputMode="tel"
            autoComplete="off"
            maxLength={25}
            minLength={8}
            required
            value={phone}
            disabled={busy}
            placeholder="DDD e telefone"
            onChange={(event) => setPhone(event.target.value)}
          />
          <small id="patient-phone-hint">
            Seu telefone será usado para o retorno e ficará restrito às
            pessoas autorizadas.
          </small>
        </label>
      ) : (
        <small className="patient-anonymous">
          O telefone é opcional. Evite incluir nomes ou dados pessoais no comentário.
        </small>
      )}
    </div>
  );
  return (
    <div
      className={`patient-app ${stage === "question" ? "patient-app--question" : ""}`}
    >
      <p className="sr-only" role="status" aria-atomic="true">
        {busyMessage}
      </p>
      {context?.demo && (
        <div className="patient-demo-banner">
          Demonstração · dados fictícios
        </div>
      )}
      <header className="patient-header">
        <Brand patient />
        {context && (
          <span className="patient-sector">
            {context.sector.name}
            {stage === "question" && currentQuestion && (
              <>
                {" "}
                <span aria-hidden="true">·</span> {currentQuestion.category}
              </>
            )}
          </span>
        )}
        {!loading && (
          <ReadAloud
            key={`${slug}:${stage}:${questionIndex}`}
            contentRef={contentRef}
            onRead={stage === "thanks" ? () => setAutoResetPaused(true) : undefined}
          />
        )}
      </header>

      {loading ? (
        <main ref={contentRef} className="patient-status">
          <LoaderCircle className="spinner" size={28} aria-hidden="true" />
          <p role="status">Carregando pesquisa…</p>
        </main>
      ) : !context ? (
        <main ref={contentRef} className="patient-status">
          <h1 ref={headingRef} tabIndex={-1}>
            Pesquisa indisponível
          </h1>
          {errorMessage}
          <p>Confira o link ou procure a equipe do hospital.</p>
          <button className="btn" type="button" onClick={() => void load()}>
            Tentar novamente
          </button>
        </main>
      ) : stage === "welcome" ? (
        <main ref={contentRef} className="patient-hero">
          <span className="patient-watermark" aria-hidden="true">
            <img src="/assets/fhdod-logo.png" alt="" />
          </span>
          <div className="patient-hero-copy">
            <span className="patient-rule" aria-hidden="true" />
            <h1 ref={headingRef} tabIndex={-1}>
              Sua opinião
              <br />
              faz a diferença.
            </h1>
            <p>
              Esta pesquisa é rápida e ajuda a melhorar o atendimento da
              Fundação Hospitalar Dr. Oswaldo Diesel.
            </p>
            <button
              className="patient-primary"
              type="button"
              onClick={() => setStage(session ? "question" : "context")}
            >
              {session ? "Continuar pesquisa" : "Iniciar pesquisa"}
              <ArrowRight aria-hidden="true" />
            </button>
            <small>Você pode responder de forma anônima. Suas respostas e comentários são salvos enquanto você preenche; o telefone só é enviado ao concluir.</small>
          </div>
        </main>
      ) : stage === "context" ? (
        <main ref={contentRef} className="patient-context">
          <h1 ref={headingRef} tabIndex={-1}>
            Sobre seu atendimento
          </h1>
          <p>
            Essas informações ajudam a entender sua experiência. Se não lembrar,
            pode continuar sem informar.
          </p>
          <form onSubmit={(event) => void start(event)}>
            <fieldset disabled={busy}>
              <legend>Quando você foi atendido?</legend>
              <div className="patient-date-options">
                {[
                  ["today", "Hoje"],
                  ["yesterday", "Ontem"],
                  ["other", "Outra data"],
                  ["unknown", "Não sei"],
                ].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    className={dateMode === value ? "selected" : ""}
                    aria-pressed={dateMode === value}
                    onClick={() => setDateMode(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {dateMode === "other" && (
                <label className="patient-field">
                  Data do atendimento
                  <input
                    type="date"
                    value={otherDate}
                    max={dayBeforeToday()}
                    required
                    onChange={(event) => setOtherDate(event.target.value)}
                  />
                </label>
              )}
              <label className="patient-field">
                Horário aproximado
                <input
                  type="time"
                    aria-describedby="patient-time-hint"
                  value={attendedTime}
                  disabled={!dateMode || dateMode === "unknown"}
                  onChange={(event) => setAttendedTime(event.target.value)}
                />
                <small id="patient-time-hint">Opcional. Ajuda a localizar a equipe que estava de plantão.</small>
              </label>
              <label className="patient-field">
                Em qual turno?
                <select
                  value={shift}
                  onChange={(event) => setShift(event.target.value)}
                >
                  <option value="">Não sei informar</option>
                  <option value="manha">Manhã</option>
                  <option value="tarde">Tarde</option>
                  <option value="noite">Noite</option>
                </select>
              </label>
            </fieldset>
            {errorMessage}
            <div className="patient-actions">
              <button
                className="patient-back"
                type="button"
                disabled={busy}
                onClick={() => setStage("welcome")}
              >
                <ArrowLeft aria-hidden="true" />
                Voltar
              </button>
              <button className="patient-primary" type="submit" disabled={busy}>
                {busy ? "Iniciando…" : "Continuar"}
                {busy ? (
                  <LoaderCircle className="spinner" aria-hidden="true" />
                ) : (
                  <ArrowRight aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </main>
      ) : stage === "question" && currentQuestion ? (
        <main ref={contentRef} className="patient-question">
          <div
            className="patient-progress"
            role="progressbar"
            aria-label="Progresso da pesquisa"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`Pergunta ${questionIndex + 1} de ${questions.length}`}
            aria-valuenow={Math.round(
              ((questionIndex + 1) / (questions.length + 1)) * 100,
            )}
          >
            <span
              style={{
                width: `${((questionIndex + 1) / (questions.length + 1)) * 100}%`,
              }}
            />
          </div>
          <h1 id="patient-question-title" ref={headingRef} tabIndex={-1}>
            {currentQuestion.text}
          </h1>
          {currentQuestion.type === "nps" && (
            <p id="patient-question-hint" className="patient-question-hint">
              Escolha uma nota de 0 a 10. Esta é a única pergunta obrigatória.
            </p>
          )}
          <p id="patient-answer-hint" className="patient-question-hint">
            Pergunta {questionIndex + 1} de {questions.length}.
            {currentQuestion.type !== "nps" && " Resposta opcional."}
            {(currentQuestion.type === "rating" || currentQuestion.type === "nps")
              ? " Ao escolher uma nota, a pesquisa avança. Notas baixas permitem comentar antes de continuar."
              : currentQuestion.type !== "text" && " Ao escolher uma resposta, a pesquisa avança."}
          </p>
          <div
            className="patient-answer-area"
            role="group"
            aria-labelledby="patient-question-title"
            aria-describedby={currentQuestion.type === "nps" ? "patient-question-hint patient-answer-hint" : "patient-answer-hint"}
            aria-busy={busy || savingAnswer}
          >
            {currentQuestion.type === "rating" ? (
              <RatingFaces
                value={
                  typeof displayedValue === "number"
                    ? displayedValue
                    : undefined
                }
                disabled={busy || savingAnswer}
                onChange={(value: number) => void answer(value)}
              />
            ) : currentQuestion.type === "nps" ? (
              <div className="patient-nps">
                <div className="patient-nps-options">
                  {Array.from({ length: 11 }, (_, score) => (
                    <button
                      key={score}
                      type="button"
                      disabled={busy || savingAnswer}
                      className={
                        displayedValue === score ? "selected" : ""
                      }
                      aria-label={`Nota ${score}`}
                      aria-pressed={displayedValue === score}
                      onClick={() => void answer(score)}
                    >
                      {score}
                    </button>
                  ))}
                </div>
                <div className="patient-nps-labels">
                  <span>Nada provável</span>
                  <span>Muito provável</span>
                </div>
              </div>
            ) : currentQuestion.type === "text" ? (
              <form
                className="patient-text-answer"
                onSubmit={(event) => {
                  event.preventDefault();
                  void (async () => {
                    setBusy(true);
                    const saved = await saveDraft(`question:${currentQuestion.id}`);
                    setBusy(false);
                    if (saved) nextQuestion();
                  })();
                }}
              >
                <label className="sr-only" htmlFor="patient-question-text">
                  {currentQuestion.text} (opcional)
                </label>
                <Suggestions value={draftText} onSelect={updateText} disabled={busy} limit={commentLimit} target="patient-question-text" question={currentQuestion} sector={context.sector.name} />
                <textarea
                  id="patient-question-text"
                  aria-describedby="patient-answer-hint patient-question-limit"
                  maxLength={commentLimit}
                  placeholder="Escreva sua resposta, se quiser…"
                  value={draftText}
                  disabled={busy}
                  onChange={(event) => updateText(event.target.value)}
                  onBlur={() => void saveDraft(`question:${currentQuestion.id}`)}
                />
                <small id="patient-question-limit" data-speech-ignore>
                  {draftText.length}/{commentLimit}
                </small>
                <button
                  className="patient-primary"
                  disabled={busy}
                  type="submit"
                >
                  Continuar
                  <ArrowRight aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div className="patient-choice-options">
                {(currentQuestion.type === "yes_no"
                  ? ["Sim", "Não"]
                  : currentQuestion.options
                ).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={
                      values[currentQuestion.id] === option ? "selected" : ""
                    }
                    aria-pressed={values[currentQuestion.id] === option}
                    disabled={busy || savingAnswer}
                    onClick={() => void answer(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="sr-only" role="status">{showComment ? savingAnswer ? "Nota selecionada. Salvando resposta." : failedAnswer === undefined ? "Resposta salva. Você pode deixar comentário e contato opcionais antes de continuar." : "" : ""}</p>
          {showComment && <section className="patient-inline-comment" aria-labelledby="patient-inline-title"><h2 id="patient-inline-title" ref={commentHeadingRef} tabIndex={-1}>Quer contar mais? (opcional)</h2><p>Se quiser, conte o que aconteceu e peça retorno antes de continuar.</p>{savingAnswer && <p>Salvando sua resposta…</p>}{failedAnswer !== undefined && errorMessage}{commentFields}</section>}
          <div className="patient-save-state" aria-hidden="true">
            {(busy || savingAnswer) ? (
              <>
                <LoaderCircle size={18} className="spinner" />
                {busyMessage}
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </div>
          {draftMessage}
          {!showComment && errorMessage}
          <div className="patient-question-actions">
            <button
              className="patient-back"
              disabled={busy || savingAnswer}
              type="button"
              onClick={back}
            >
              <ArrowLeft aria-hidden="true" />
              Voltar
            </button>
            {(currentQuestion.type !== "nps" || currentValue !== undefined || pendingAnswer !== null) && (
              <button
                className="patient-skip"
                type="button"
                disabled={busy || savingAnswer || (currentQuestion.type === "nps" && failedAnswer !== undefined)}
                onClick={nextQuestion}
              >
                {failedAnswer !== undefined
                  ? currentValue !== undefined ? "Manter resposta anterior e avançar" : "Pular pergunta"
                  : showComment ? "Continuar" : currentValue !== undefined
                    ? "Manter resposta e avançar"
                    : "Pular pergunta"}
                <ArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
        </main>
      ) : stage === "comment" ? (
        <main ref={contentRef} className="patient-comment">
          <span className="patient-watermark" aria-hidden="true">
            <img src="/assets/fhdod-logo.png" alt="" />
          </span>
          <span className="patient-rule" aria-hidden="true" />
          <h1 ref={headingRef} tabIndex={-1}>
            {isLowNps ? (
              <>
                Conte o que
                <br />
                podemos melhorar
              </>
            ) : (
              <>
                Gostaria de deixar
                <br />
                algum comentário?
              </>
            )}
          </h1>
          <p>
            {isLowNps
              ? "Se quiser, conte à ouvidoria o que aconteceu no seu atendimento. Seu comentário é opcional e ajuda a identificar o que precisa melhorar."
              : "Use este espaço para compartilhar sugestões, elogios ou qualquer observação sobre seu atendimento."}
          </p>
          <form onSubmit={(event) => void submit(event)}>
            {commentFields}
            {draftMessage}
            {errorMessage}
            <div className="patient-actions">
              <button
                className="patient-back"
                disabled={busy}
                type="button"
                onClick={back}
              >
                <ArrowLeft aria-hidden="true" />
                Voltar
              </button>
              <button className="patient-primary" disabled={busy} type="submit">
                {busy ? "Enviando…" : "Enviar"}
                {busy ? (
                  <LoaderCircle className="spinner" aria-hidden="true" />
                ) : (
                  <ArrowRight aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </main>
      ) : stage === "thanks" ? (
        <main ref={contentRef} className="patient-hero patient-thanks">
          <span className="patient-watermark" aria-hidden="true">
            <img src="/assets/fhdod-logo.png" alt="" />
          </span>
          <div className="patient-hero-copy">
            <span className="patient-rule" aria-hidden="true" />
            <h1 ref={headingRef} tabIndex={-1}>
              Obrigado por
              <br />
              sua participação!
            </h1>
            <p>
              <Check size={22} aria-hidden="true" /> Sua opinião foi registrada
              com sucesso.
              <br />
              Ela contribui para a melhoria do atendimento da Fundação
              Hospitalar Dr. Oswaldo Diesel.
            </p>
            <button className="patient-primary" type="button" onClick={reset}>
              Finalizar
              <ArrowRight aria-hidden="true" />
            </button>
            <p className="patient-reset-status" role="status" data-speech-ignore>
              {autoResetPaused
                ? "O retorno automático foi pausado. Selecione Finalizar quando terminar."
                : `Esta tela volta ao início automaticamente em ${autoResetSeconds} segundos.`}
            </p>
            <button
              className="patient-back"
              type="button"
              data-speech-ignore
              onClick={() => setAutoResetPaused((paused) => !paused)}
            >
              {autoResetPaused ? "Retomar retorno automático" : "Preciso de mais tempo"}
            </button>
          </div>
        </main>
      ) : (
        <main ref={contentRef} className="patient-status">
          <h1 ref={headingRef} tabIndex={-1}>Pesquisa sem perguntas</h1>
          <p>
            Procure a equipe do hospital para verificar a pesquisa deste setor.
          </p>
        </main>
      )}
      <footer className="patient-footer">
        Fundação Hospitalar Dr. Oswaldo Diesel <span aria-hidden="true">·</span>{" "}
        Pesquisa de satisfação
      </footer>
    </div>
  );
}
