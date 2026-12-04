import { startTransition, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Check,
  Eye,
  GripVertical,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { api } from "../services/api";
import { filterQuery } from "../controllers/api";
import {
  Card,
  EmptyState,
  Field,
  FilterHeader,
  Loading,
  Modal,
  PageTitle,
  RatingFaces,
  StatusBadge,
  formatDate,
  formatNumber,
} from "../components/components";
import { Evolution } from "../components/Evolution";
import { Pagination } from "../components/Pagination";
import { ScheduleMatch } from "../components/ScheduleMatch";
import type {
  Bootstrap,
  DashboardData,
  Filters,
  PaginationInfo,
  Question,
  QuestionType,
  ResponseRow,
  Survey,
} from "../models/types";

export interface AdminProps {
  data: Bootstrap;
  filters: Filters;
  onRefresh: () => Promise<void>;
  notify: (message: string) => void;
  onNavigate: (route: string) => void;
}
const types: Record<QuestionType, string> = {
  rating: "Escala de rostos (1 a 5)",
  nps: "NPS (0 a 10)",
  yes_no: "Sim / Não",
  choice: "Múltipla escolha",
  text: "Texto livre",
};

const responseSortColumns = [
  { label: "Respondido em", descending: "recent", ascending: "oldest" },
  { label: "NPS", descending: "nps-high", ascending: "nps-low" },
  { label: "Situação", descending: "status-desc", ascending: "status-asc" },
] as const;
type ResponseSort = (typeof responseSortColumns)[number]["descending" | "ascending"];

export function ResponseTable({
  responses,
  onSelect,
  ordering,
}: {
  responses: ResponseRow[];
  onSelect?: (response: ResponseRow) => void;
  ordering?: { value: ResponseSort; onChange: (sort: ResponseSort) => void };
}) {
  const safeResponses = Array.isArray(responses) ? responses : [];
  return safeResponses.length ? (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Setor</th>
            {responseSortColumns.map(({ label, ascending, descending }) => {
              const direction =
                ordering?.value === ascending ? "ascending" : ordering?.value === descending ? "descending" : undefined;
              const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ArrowUpDown;
              return (
                <th key={label} scope="col" aria-sort={direction}>
                  {ordering ? (
                    <button type="button" className="table-sort" onClick={() => ordering.onChange(direction === "descending" ? ascending : descending)}>
                      {label} <Icon size={14} aria-hidden="true" />
                    </button>
                  ) : label}
                </th>
              );
            })}
            {onSelect && (
              <th>
                <span className="sr-only">Detalhes</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {safeResponses.map((response) => (
            <tr key={response.id}>
              <td data-label="Setor">{response.sectorName}</td>
              <td data-label="Respondido em">
                {formatDate(response.submittedAt || response.createdAt)}
              </td>
              <td className="red-text" data-label="NPS">
                {response.nps ?? "—"}
                {response.nps != null && <small> / 10</small>}
              </td>
              <td data-label="Situação">
                <StatusBadge
                  tone={response.status === "submitted" ? "green" : "amber"}
                >
                  {response.status === "submitted" ? "Recebida" : "Parcial"}
                </StatusBadge>
              </td>
              {onSelect && (
                <td className="response-action">
                  <button
                    className="text-button"
                    onClick={() => onSelect(response)}
                    aria-label={`Ver avaliação de ${response.sectorName} em ${formatDate(response.createdAt)}`}
                  >
                    <Eye size={16} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      title="Nenhuma resposta neste período"
      description="Compartilhe o link da pesquisa para começar a ouvir os pacientes."
    />
  );
}
export function ResponseDetail({
  response,
  onClose,
  canOpenSchedule,
}: {
  response: ResponseRow;
  onClose: () => void;
  canOpenSchedule: boolean;
}) {
  return (
    <Modal title="Detalhes da avaliação" onClose={onClose}>
      <p className="muted">
        {response.sectorName} ·{" "}
        {formatDate(response.submittedAt || response.createdAt, true)}
      </p>
      <div className="detail-summary">
        <span>
          NPS <strong>{response.nps ?? "—"} / 10</strong>
        </span>
        <span>
          Atendimento <strong>{formatDate(response.attendedOn)}{response.attendedTime ? ` às ${response.attendedTime}` : ""}</strong>
        </span>
        <span>
          Turno <strong>{response.shift || "Não informado"}</strong>
        </span>
      </div>
      <ScheduleMatch key={response.id} responseId={response.id} canOpenSchedule={canOpenSchedule} />
      <div className="answer-list">
        {response.answers?.map((answer) => (
          <div key={answer.questionId}>
            <strong>{answer.questionText}</strong>
            <p>
              {typeof answer.value === "boolean"
                ? answer.value
                  ? "Sim"
                  : "Não"
                : String(answer.value)}
            </p>
            <small className="muted">
              Respondido em {formatDate(answer.answeredAt, true)}
            </small>
          </div>
        ))}
      </div>
      {response.comment && (
        <div className="patient-original">
          <h3>{response.status === "submitted" ? "Relato original do paciente" : "Comentário parcial da pesquisa"}</h3>
          <p>{response.comment}</p>
        </div>
      )}
      <p className="muted text-small">
        {response.status === "submitted" ? "As respostas originais são preservadas e não podem ser editadas." : "A pesquisa ainda não foi enviada e os textos podem mudar enquanto o paciente a preenche."}
      </p>
    </Modal>
  );
}
export function Dashboard({ data, filters, onNavigate }: AdminProps) {
  const [stats, setStats] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      if (document.visibilityState === "hidden") return;
      api<DashboardData>(`/api/dashboard${filterQuery(filters)}`, {
        signal: controller.signal,
      })
        .then((result) => {
          startTransition(() => {
            setStats(result);
            setError("");
          });
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        });
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [filters, data]);
  if (error)
    return (
      <div className="error-banner" role="alert">
        {error}
      </div>
    );
  if (!stats) return <Loading />;
  const bySector = Array.isArray(stats.bySector) ? stats.bySector : [];
  const recent = Array.isArray(stats.recent) ? stats.recent : [];
  const responseCount = stats.responseCount ?? 0;
  const pendingCount = stats.pendingCount ?? 0;
  const largest = Math.max(1, ...bySector.map((s) => s.count));
  return (
    <div className="dashboard-grid">
      <Card
        title="NPS geral" help="NPS = porcentagem de promotores (notas 9 e 10) menos porcentagem de detratores (0 a 6), entre as pesquisas enviadas. Notas 7 e 8 são neutras. O resultado é arredondado e varia de -100 a 100."
        subtitle="Recomendação dos pacientes"
        className="nps-card"
      >

        <div className="nps-value">
          <span>NPS</span>
          <strong>{formatNumber(stats.nps)}</strong>
          <small>
            {stats.nps == null
              ? "Aguardando avaliações"
              : "Promotores menos detratores"}
          </small>
        </div>
      </Card>
      <Card title="Respostas recebidas" help="Quantidade de pesquisas enviadas nos setores e período selecionados. Pesquisas parciais não entram nesta contagem." className="responses-card">
        <div className="metric-line">
          <strong>{formatNumber(responseCount)}</strong>
        </div>
        <small className="metric-caption">
          {responseCount === 0
            ? "Nenhuma resposta no período"
            : "No período selecionado"}
        </small>
      </Card>
      <Card
        title="Evolução das avaliações" help="O histórico mostra os seis meses até o mês final selecionado, inclusive."
        subtitle="Histórico dos últimos seis meses"
        className="evolution-card"
      >

        <span className="chart-period">Mensal</span>
        <Evolution items={stats.monthly} />
      </Card>
      <Card
        title="Satisfação geral" help="Média de todas as respostas de 1 a 5 nas pesquisas enviadas. Uma pesquisa pode contribuir com mais de uma avaliação."
        subtitle="Média das avaliações"
        className="satisfaction-card"
      >

        <div className="satisfaction-value">
          <strong className={stats.satisfaction == null ? "is-empty" : ""}>
            {stats.satisfaction == null
              ? "Sem dados"
              : formatNumber(stats.satisfaction, 1)}
          </strong>
          {stats.satisfaction != null && <span>/ 5,0</span>}
        </div>
        <p className="metric-note">
          {stats.positivePercent == null
            ? "Ainda não há avaliações no período selecionado."
            : `${formatNumber(stats.positivePercent)}% de promotores no NPS`}
        </p>
      </Card>
      <Card title="Manifestações pendentes" help="Manifestações ainda não resolvidas. A consulta depende das permissões do perfil." className="pending-card">

        <button
          className="metric-action"
          onClick={() => onNavigate("/ouvidoria")}
          disabled={!data.permissions.canViewManifestations}
        >
          <strong>{pendingCount}</strong>
          <span>Em aberto</span>
          <ArrowUpRight size={17} />
        </button>
      </Card>
      <Card title="Setores avaliados" className="mobile-sector-card">
        <strong>{bySector.length}</strong>
        <small>
          {bySector.length === 0
            ? "Nenhum no período"
            : "Com respostas no período"}
        </small>
      </Card>
      <Card
        title="Últimas avaliações"
        help="Mostra as avaliações mais recentes no período, incluindo pesquisas parciais e enviadas, conforme os setores autorizados."
        subtitle="Respostas recentes no período"
        className="recent-card"
      >
        <ResponseTable responses={recent.slice(0, 4)} />
      </Card>
      <Card
        title="Respostas por setor"
        help="Quantidade de pesquisas enviadas por setor no período. A lista pode incluir setores autorizados sem respostas."
        subtitle="Distribuição no período"
        className="by-sector-card"
      >
        {bySector.length ? (
          <div className="sector-bars">
            {bySector.map((sector, index) => (
              <div key={sector.id}>
                <div>
                  <span>{sector.name}</span>
                  <small>{sector.count}</small>
                </div>
                <div className="progress-track">
                  <span
                    className={index === 0 ? "strong" : ""}
                    style={{ width: `${(sector.count / largest) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nenhuma resposta por setor"
            description="Os dados aparecerão aqui após as primeiras avaliações do período."
            action={
              data.permissions.canManageSectors && data.sectors.length === 0 && (
                <button
                  className="text-button"
                  onClick={() => onNavigate("/setores")}
                >
                  Cadastrar setor <ArrowUpRight size={14} />
                </button>
              )
            }
          />
        )}
      </Card>
    </div>
  );
}

export function Surveys({ data, onRefresh, notify, onNavigate }: AdminProps) {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("");
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const surveys = data.surveys.filter(
    (s) =>
      (!sector || s.sectorId === sector) &&
      (!status || (status === "active" ? s.active : !s.active)) &&
      s.title
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR")),
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ survey: Survey }>("/api/surveys", {
        method: "POST",
        body: {
          sectorId: form.get("sectorId"),
          title: form.get("title"),
          description: form.get("description"),
          active: false,
        },
      });
      await onRefresh();
      setCreate(false);
      notify("Pesquisa criada. Configure as perguntas antes de publicar.");
      onNavigate(`/pesquisas/${result.survey.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Pesquisas"
        help="Cada setor tem seu questionário. Abra uma pesquisa para editar perguntas e publicar as alterações; respostas antigas preservam a versão aplicada quando foram registradas."
        description="Gerencie os questionários publicados para cada setor."
        mobileContext="Gestão de pesquisas"
        action={
          data.permissions.canEditSurveys && (
            <button
              className="button mobile-icon-action"
              onClick={() => setCreate(true)}
              disabled={!data.sectors.length}
            >
              <Plus size={16} /> Nova pesquisa
            </button>
          )
        }
      />
      <section className="catalog-filters" aria-label="Filtrar pesquisas">
        <FilterHeader title="Filtrar pesquisas" onReset={() => {
          setSearch("");
          setSector("");
          setStatus("");
        }} />
        <label className="catalog-search">
          <span>Pesquisa</span>
          <span className="search-field">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar pesquisa…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </span>
        </label>
        <Field label="Setor">
          <select className="input" value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">Todos os setores</option>
            {data.sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Situação">
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos os status</option>
            <option value="active">Ativas</option>
            <option value="inactive">Rascunhos / pausadas</option>
          </select>
        </Field>
      </section>
      <Card
        title="Pesquisas cadastradas"
        subtitle="Selecione uma pesquisa para editar suas perguntas, ordem e publicação."
        className="surveys-list-card"
      >
        {surveys.length ? (
          <div className="table-wrap">
            <table className="data-table roomy">
              <thead>
                <tr>
                  <th>Pesquisa</th>
                  <th>Setor</th>
                  <th>Perguntas</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {surveys.map((s) => (
                  <tr key={s.id}>
                    <td>{s.title}</td>
                    <td>
                      {data.sectors.find((se) => se.id === s.sectorId)?.name}
                    </td>
                    <td>{s.questions.filter((q) => q.active).length}</td>
                    <td>
                      <StatusBadge tone={s.active ? "green" : "neutral"}>
                        {s.active ? "Ativa" : "Rascunho / pausada"}
                      </StatusBadge>
                    </td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => onNavigate(`/pesquisas/${s.id}`)}
                      >
                        {data.permissions.canEditSurveys
                          ? "Editar"
                          : "Visualizar"}{" "}
                        <ArrowUpRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Nenhuma pesquisa encontrada"
            description={
              data.sectors.length
                ? "Crie uma pesquisa para começar a ouvir este setor."
                : "Cadastre primeiro os setores do hospital."
            }
            action={
              !data.sectors.length &&
              data.permissions.canManageSectors && (
                <button
                  className="button secondary"
                  onClick={() => onNavigate("/setores")}
                >
                  Cadastrar setor
                </button>
              )
            }
          />
        )}
      </Card>
      {create && (
        <Modal title="Nova pesquisa" onClose={() => setCreate(false)}>
          <form onSubmit={submit} className="stack-form">
            <Field label="Nome da pesquisa">
              <input
                className="input"
                name="title"
                maxLength={160}
                required
                autoFocus
                placeholder="Ex.: Pesquisa de satisfação"
              />
            </Field>
            <Field label="Setor">
              <select className="input" name="sectorId" required>
                {data.sectors
                  .filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Descrição (opcional)">
              <textarea className="input" name="description" maxLength={1000} />
            </Field>
            {error && (
              <p className="error-banner" role="alert">
                {error}
              </p>
            )}
            <button className="button" disabled={busy}>
              {busy ? "Criando…" : "Criar pesquisa"}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function QuestionEditor({
  data,
  surveyId,
  onRefresh,
  notify,
  onNavigate,
  onDirtyChange,
}: AdminProps & { surveyId: string; onDirtyChange: (dirty: boolean) => void }) {
  const original = data.surveys.find((s) => s.id === surveyId);
  const [draft, setDraft] = useState<Survey | undefined>(() =>
    original ? structuredClone(original) : undefined,
  );
  const [selected, setSelected] = useState(original?.questions[0]?.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState<string | null>(null);
  const question = draft?.questions.find((q) => q.id === selected);
  const editable = data.permissions.canEditSurveys;
  const [preview, setPreview] = useState<number>();
  function update(change: Partial<Question>) {
    if (!draft || !question || !editable) return;
    setDraft({
      ...draft,
      questions: draft.questions.map((q) =>
        q.id === question.id ? { ...q, ...change } : q,
      ),
    });
    onDirtyChange(true);
  }
  function move(id: string, offset: number) {
    if (!draft) return;
    const list = [...draft.questions];
    const idx = list.findIndex((q) => q.id === id);
    const next = idx + offset;
    if (
      idx < 0 ||
      next < 0 ||
      next >= list.length ||
      list[idx].type === "nps" ||
      list[next].type === "nps"
    )
      return;
    [list[idx], list[next]] = [list[next], list[idx]];
    setDraft({ ...draft, questions: list });
    onDirtyChange(true);
  }
  function add() {
    if (!draft) return;
    const item: Question = {
      id: crypto.randomUUID(),
      text: "Nova pergunta",
      type: "rating",
      category: "Atendimento",
      options: [],
      position: draft.questions.length - 1,
      active: true,
      version: 1,
    };
    setDraft({
      ...draft,
      questions: [
        ...draft.questions.filter((q) => q.type !== "nps"),
        item,
        ...draft.questions.filter((q) => q.type === "nps"),
      ],
    });
    setSelected(item.id);
    onDirtyChange(true);
  }
  async function publish(active: boolean) {
    if (!draft) return;
    if (
      !active &&
      draft.active &&
      !window.confirm(
        "Salvar as alterações e pausar a pesquisa? O link deixará de receber novas respostas até a próxima publicação.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/surveys/${draft.id}`, {
        method: "PUT",
        body: {
          title: draft.title,
          description: draft.description,
          active,
          questions: draft.questions,
        },
      });
      await onRefresh();
      setDraft({ ...draft, active });
      onDirtyChange(false);
      notify(
        active
          ? "Alterações publicadas. A pesquisa já está disponível."
          : "Pesquisa pausada. O link não recebe novas avaliações.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!draft || !original)
    return (
      <EmptyState
        title="Pesquisa não encontrada"
        action={
          <button className="button" onClick={() => onNavigate("/pesquisas")}>
            Voltar às pesquisas
          </button>
        }
      />
    );
  const sector = data.sectors.find((s) => s.id === draft.sectorId);
  return (
    <>
      <PageTitle
        title="Editor de perguntas"
        help="Edite a ordem, o texto e as opções das perguntas e publique para aplicar as alterações. A pergunta NPS é obrigatória para o paciente; as demais são opcionais."
        description={`${sector?.name} · ${draft.title}`}
        mobileContext="Edição da pesquisa"
        action={
          editable && (
            <>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => void publish(false)}
              >
                {draft.active ? "Salvar e pausar" : "Salvar rascunho"}
              </button>
              <button
                className="button"
                disabled={busy}
                onClick={() => void publish(true)}
              >
                <Check size={16} />
                {busy ? "Publicando…" : "Publicar alterações"}
              </button>
            </>
          )
        }
      />
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      <div className="editor-layout">
        <Card
          title="Perguntas"
          subtitle="Arraste ou use as setas para reordenar."
        >
          {editable && (
            <button className="button secondary add-question" onClick={add}>
              <Plus size={15} />
              Adicionar pergunta
            </button>
          )}
          <ol className="question-list">
            {draft.questions.map((q, index) => (
              <li
                key={q.id}
                className={selected === q.id ? "active" : ""}
                draggable={editable && q.type !== "nps"}
                onDragStart={() => setDragged(q.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragged) {
                    const previous = draft.questions.findIndex(
                      (p) => p.id === dragged,
                    );
                    move(dragged, index - previous);
                    setDragged(null);
                  }
                }}
              >
                <button
                  className="question-select"
                  onClick={() => {
                    setSelected(q.id);
                    setPreview(undefined);
                  }}
                >
                  <GripVertical size={14} />
                  <span className="question-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <strong>{q.category}</strong>
                    <small>
                      {types[q.type]}
                      {q.type === "nps" ? " · obrigatória" : ""}
                    </small>
                  </span>
                </button>
                {editable && q.type !== "nps" && (
                  <div className="reorder-actions">
                    <button
                      aria-label={`Mover pergunta ${index + 1} para cima`}
                      className="icon-button"
                      disabled={index === 0}
                      onClick={() => move(q.id, -1)}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      aria-label={`Mover pergunta ${index + 1} para baixo`}
                      className="icon-button"
                      disabled={index >= draft.questions.length - 2}
                      onClick={() => move(q.id, 1)}
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Card>
        <Card
          title={question?.text}
          subtitle={
            question
              ? `Pergunta ${String(draft.questions.indexOf(question) + 1).padStart(2, "0")} · Categoria: ${question.category}`
              : undefined
          }
        >
          {question && (
            <div className="question-fields">
              <Field label="Enunciado">
                <textarea
                  className="input"
                  value={question.text}
                  maxLength={500}
                  disabled={!editable || question.type === "nps"}
                  onChange={(e) => update({ text: e.target.value })}
                />
              </Field>
              <div className="form-grid">
                <Field label="Tipo de resposta">
                  <select
                    className="input"
                    value={question.type}
                    disabled={!editable || question.type === "nps"}
                    onChange={(e) =>
                      update({ type: e.target.value as QuestionType })
                    }
                  >
                    {Object.entries(types)
                      .filter(
                        ([key]) => key !== "nps" || question.type === "nps",
                      )
                      .map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="Categoria">
                  <input
                    className="input"
                    list="categories"
                    value={question.category}
                    disabled={!editable || question.type === "nps"}
                    maxLength={80}
                    onChange={(e) => update({ category: e.target.value })}
                  />
                  <datalist id="categories">
                    {data.categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </Field>
              </div>
              {question.type === "choice" && (
                <Field label="Opções (uma por linha)">
                  <textarea
                    className="input"
                    value={question.options.join("\n")}
                    onChange={(e) =>
                      update({ options: e.target.value.split("\n") })
                    }
                    placeholder={
                      "Até 30 minutos\nDe 30 a 60 minutos\nMais de 60 minutos"
                    }
                  />
                </Field>
              )}
              <div>
                <h3 className="preview-title">Pré-visualização</h3>
                <div className="question-preview">
                  <p>{question.text}</p>
                  {question.type === "rating" ? (
                    <RatingFaces value={preview} onChange={setPreview} />
                  ) : question.type === "nps" ? (
                    <div className="nps-preview">
                      {Array.from({ length: 11 }, (_, n) => (
                        <span key={n}>{n}</span>
                      ))}
                    </div>
                  ) : question.type === "yes_no" ? (
                    <div className="preview-options">
                      <span>Sim</span>
                      <span>Não</span>
                    </div>
                  ) : question.type === "choice" ? (
                    <div className="preview-options">
                      {question.options.filter(Boolean).map((o, i) => (
                        <span key={i}>{o}</span>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      className="input"
                      placeholder="Digite sua resposta aqui…"
                      disabled
                    />
                  )}
                </div>
              </div>
              <div className="question-footer">
                <StatusBadge tone={question.type === "nps" ? "red" : "neutral"}>
                  {question.type === "nps" ? "Obrigatória" : "Opcional"}
                </StatusBadge>
                {editable && question.type !== "nps" && (
                  <button
                    className="text-button"
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Remover esta pergunta da nova versão da pesquisa? Respostas anteriores serão preservadas.",
                        )
                      )
                        return;
                      const rest = draft.questions.filter(
                        (q) => q.id !== question.id,
                      );
                      setDraft({ ...draft, questions: rest });
                      setSelected(rest[0]?.id);
                      onDirtyChange(true);
                    }}
                  >
                    <Trash2 size={15} />
                    Remover pergunta
                  </button>
                )}
                <span className="draft-hint">
                  <Save size={13} /> Publique para aplicar
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

function ResultResponses({
  filters,
  data,
  page,
  review,
  onPage,
  onReview,
}: Pick<AdminProps, "filters" | "data"> & {
  page: number;
  review: string;
  onPage: (page: number) => void;
  onReview: (review: string) => void;
}) {
  const [result, setResult] = useState<{ responses: ResponseRow[]; pagination: PaginationInfo } | null>(null);
  const [selected, setSelected] = useState<ResponseRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [sort, setSort] = useState<ResponseSort>("recent");
  const listStart = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setLoading(true);
    const query = filterQuery({ ...filters, page: String(page), review, sort });
    api<{ responses: ResponseRow[]; pagination: PaginationInfo }>(`/api/responses${query}`, {
      signal: controller.signal,
    }).then((next) => {
      if (controller.signal.aborted) return;
      setResult(next);
      setLoading(false);
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      setError(cause instanceof Error ? cause.message : "Não foi possível carregar as avaliações.");
      setLoading(false);
    });
    return () => controller.abort();
  }, [filters, data, page, review, retry, sort]);

  return (
    <Card
      title="Avaliações recebidas" help="Respostas parciais foram iniciadas, mas ainda não enviadas. As recebidas foram enviadas e compõem os indicadores. Avaliações críticas usam o limite de atenção configurado, que pode ser diferente dos detratores do NPS."
      subtitle="Abra uma avaliação para consultar as respostas originais."
      className="results-responses-card"
    >

      <div className="record-filters" ref={listStart}>
        <Field label="Tipo de avaliação">
          <select className="input" value={review} onChange={(event) => onReview(event.target.value)}>
            <option value="">Todas as avaliações</option>
            <option value="critical">Avaliações críticas</option>
            <option value="complaints">Com reclamação</option>
            <option value="submitted">Recebidas</option>
            <option value="partial">Parciais</option>
          </select>
        </Field>
      </div>
      <div aria-busy={loading}>
        {error ? (
          <>
            <p className="error-banner" role="alert">{error}</p>
            <button type="button" className="text-button" onClick={() => setRetry((n) => n + 1)}>Tentar novamente</button>
          </>
        ) : loading ? <Loading label="Carregando avaliações…" /> : (
          <ResponseTable
            responses={result?.responses ?? []}
            onSelect={setSelected}
            ordering={{ value: sort, onChange: (next) => {
              setSort(next);
              onPage(1);
            } }}
          />
        )}
      </div>
      {result && !error && (
        <Pagination data={result.pagination} busy={loading} label="Páginas de avaliações" onPage={(next) => {
          onPage(next);
          listStart.current?.scrollIntoView({ block: "start" });
        }} />
      )}
      {selected && (
        <ResponseDetail response={selected} onClose={() => setSelected(null)} canOpenSchedule={data.permissions.canManageSettings} />
      )}
    </Card>
  );
}

export function Results(props: AdminProps) {
  const query = filterQuery(props.filters);
  const [stats, setStats] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [list, setList] = useState({ review: "", page: 1, query });
  const listSection = useRef<HTMLDivElement>(null);
  if (list.query !== query) setList({ ...list, page: 1, query });
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api<DashboardData>(`/api/dashboard${query}`, {
      signal: controller.signal,
    })
      .then((d) => startTransition(() => setStats(d)))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [query, props.data]);
  const title = (
    <PageTitle
      title="Resultados"
      help="O NPS é a porcentagem de notas 9 e 10 menos a de notas 0 a 6; notas 7 e 8 são neutras. A satisfação é a média de todas as notas de 1 a 5 em pesquisas enviadas. O limite das avaliações críticas é configurável."
      description="Analise as avaliações por setor e período."
      mobileContext="Análise de experiência"
      action={
        <button
          type="button"
          className="button desktop-page-action"
          onClick={() => props.onNavigate("/relatorios")}
        >
          <ArrowDownToLine size={17} aria-hidden="true" /> Exportar relatório
        </button>
      }
    />
  );
  if (error) return <>{title}<p className="error-banner" role="alert">{error}</p></>;
  if (!stats) return <>{title}<Loading /></>;
  const ratingDistribution = Array.isArray(stats.ratingDistribution)
    ? stats.ratingDistribution
    : [];
  const total = ratingDistribution.reduce((sum, d) => sum + d.count, 0);
  const criticalCount = stats.criticalCount ?? 0;
  const canViewResponses = props.data.permissions.canViewResponses;
  const setReview = (review: string) => setList({ review, page: 1, query });
  const openReviews = (review: string) => {
    setReview(review);
    listSection.current?.focus({ preventScroll: true });
    listSection.current?.scrollIntoView({ block: "start" });
  };
  return (
    <>
      {title}
      <dl className="results-metrics" aria-label="Resumo do período">
          <div>
            <dt>Respostas</dt>
            <dd className="results-metric-value">{formatNumber(stats.responseCount ?? 0)}</dd>
            <dd className="results-metric-note">
              {canViewResponses ? (
                <button type="button" className="text-button metric-link" onClick={() => openReviews("")}>
                  Ver avaliações <ArrowDown size={13} aria-hidden="true" />
                </button>
              ) : "No período selecionado"}
            </dd>
          </div>
          <div>
            <dt>Satisfação média</dt>
            <dd className={`results-metric-value${stats.satisfaction == null ? " is-empty" : ""}`}>
              {stats.satisfaction == null ? "Sem dados" : (
                <>{formatNumber(stats.satisfaction, 1)} <span>/ 5</span></>
              )}
            </dd>
            <dd className="results-metric-note">Média das notas de 1 a 5</dd>
          </div>
          <div>
            <dt>NPS</dt>
            <dd className={`results-metric-value${stats.nps == null ? " is-empty" : ""}`}>
              {stats.nps == null ? "Sem dados" : formatNumber(stats.nps)}
            </dd>
            <dd className="results-metric-note">Promotores menos detratores</dd>
          </div>
          <div>
            <dt>Avaliações críticas</dt>
            <dd className={`results-metric-value${criticalCount > 0 ? " is-critical" : ""}`}>
              {formatNumber(criticalCount)}
            </dd>
            <dd className="results-metric-note">
              {canViewResponses && criticalCount > 0 ? (
                <button type="button" className="text-button metric-link" onClick={() => openReviews("critical")} aria-label="Ver críticas">
                  NPS de 0 a {props.data.settings?.lowScoreThreshold ?? 6} <ArrowDown size={13} aria-hidden="true" />
                </button>
              ) : `NPS de 0 a ${props.data.settings?.lowScoreThreshold ?? 6}`}
            </dd>
          </div>
      </dl>
      <div className="results-grid">
        <Card
          title="Evolução das respostas"
          subtitle="Quantidade recebida em cada mês"
        >
          <Evolution items={stats.monthly} />
        </Card>
        <Card
          title="Distribuição de avaliações"
          subtitle="Escala de satisfação de 1 a 5"
        >
          <div className="distribution-bars">
            {[...ratingDistribution]
              .sort((a, b) => b.score - a.score)
              .map((d) => (
                <div key={d.score} data-score={d.score}>
                  <span>
                    {d.score} ·{" "}
                    {
                      ["Muito ruim", "Ruim", "Regular", "Bom", "Muito bom"][
                        d.score - 1
                      ]
                    }
                  </span>
                  <div className="progress-track">
                    <span
                      style={{
                        width: `${total ? (d.count / total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <small>{formatNumber(d.count)}</small>
                </div>
              ))}
          </div>
        </Card>
      </div>
      {canViewResponses && (
        <div className="results-list-anchor" ref={listSection} tabIndex={-1} role="region" aria-label="Avaliações recebidas">
          <ResultResponses
            key={query}
            filters={props.filters}
            data={props.data}
            page={list.page}
            review={list.review}
            onPage={(page) => setList({ ...list, page, query })}
            onReview={setReview}
          />
        </div>
      )}
    </>
  );
}
