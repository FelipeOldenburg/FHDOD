import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { Brand, RatingFaceIcon, ratingFaceLabels } from "../components/components";
import { Evolution } from "../components/Evolution";
import { filterQuery } from "../controllers/api";
import type {
  Bootstrap,
  DashboardData,
  Filters,
  TVDevice,
  TVDisplayPayload,
  TVMetric,
} from "../models/types";
import { api } from "../services/api";

const REFRESH_INTERVAL = 30_000;
const ALL_METRICS: TVMetric[] = [
  "satisfaction",
  "responses",
  "nps",
  "pending",
  "trend",
  "sectors",
];

function formatMetric(value: number | null, decimals = 0) {
  if (value == null) return "—";
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

function formatPeriod(filters: Pick<Filters, "from" | "to">) {
  const format = (value: string) => {
    if (!value) return "";
    return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
      new Date(`${value}T12:00:00Z`),
    );
  };
  if (!filters.from && !filters.to) return "Todo o período";
  if (filters.from && filters.to)
    return `${format(filters.from)} a ${format(filters.to)}`;
  return filters.from
    ? `Desde ${format(filters.from)}`
    : `Até ${format(filters.to)}`;
}

function NpsSummary({
  data,
  overview = false,
}: {
  data: DashboardData;
  overview?: boolean;
}) {
  const detractors = data.distribution.reduce(
    (total, item) => total + (item.score <= 6 ? item.count : 0),
    0,
  );
  const neutrals = data.distribution.reduce(
    (total, item) => total + (item.score >= 7 && item.score <= 8 ? item.count : 0),
    0,
  );
  const promoters = data.distribution.reduce(
    (total, item) => total + (item.score >= 9 ? item.count : 0),
    0,
  );
  const total = detractors + neutrals + promoters;
  const percentage = (count: number) =>
    total ? Math.round((count / total) * 100) : 0;

  return (
    <section className={`tv-wall-nps-breakdown${overview ? " prominent" : ""}`}>
      <div className="tv-wall-nps-heading">
        <span>NPS {overview ? "deste mês" : "do setor"}</span>
        <strong>{formatMetric(data.nps)}</strong>
        {overview && <span>em {formatMetric(data.responseCount)} respostas</span>}
      </div>
      <div className="tv-wall-nps-content">
        <div
          className="tv-wall-nps-track"
          role="img"
          aria-label={`Detratores ${percentage(detractors)}%, neutros ${percentage(neutrals)}%, promotores ${percentage(promoters)}%`}
        >
          <span className="detractors" style={{ width: `${total ? detractors / total * 100 : 0}%` }} />
          <span className="neutrals" style={{ width: `${total ? neutrals / total * 100 : 0}%` }} />
          <span className="promoters" style={{ width: `${total ? promoters / total * 100 : 0}%` }} />
        </div>
        <ul className="tv-wall-nps-legend">
          <li><i className="detractors" />Detratores <strong>{percentage(detractors)}%</strong></li>
          <li><i className="neutrals" />Neutros <strong>{percentage(neutrals)}%</strong></li>
          <li><i className="promoters" />Promotores <strong>{percentage(promoters)}%</strong></li>
        </ul>
      </div>
    </section>
  );
}

function SatisfactionSummary({ data }: { data: DashboardData }) {
  const value = data.satisfaction;
  const displayed = value == null ? null : Math.round(value * 10) / 10;
  const rating = displayed == null ? null : Math.min(5, Math.max(1, Math.round(displayed)));
  const ratingCount = data.ratingDistribution.reduce((sum, item) => sum + item.count, 0);
  const positiveCount = data.ratingDistribution.reduce(
    (sum, item) => sum + (item.score >= 4 ? item.count : 0),
    0,
  );

  return (
    <section className="tv-wall-satisfaction" data-tone={rating === null || rating === 3 ? "neutral" : rating >= 4 ? "positive" : "negative"}>
      <span>Média das notas de 1 a 5</span>
      <div className="tv-wall-satisfaction-summary">
        {rating !== null && (
          <span className="tv-wall-satisfaction-face">
            <RatingFaceIcon index={rating - 1} />
          </span>
        )}
        <strong>{formatMetric(displayed, 1)}</strong>
        <b>{rating === null ? "Aguardando avaliações" : ratingFaceLabels[rating - 1]}</b>
      </div>
      <div className="tv-wall-satisfaction-track" aria-hidden="true">
        <span style={{ width: `${((value ?? 0) / 5) * 100}%` }} />
      </div>
      {ratingCount > 0 && (
        <small>
          {formatMetric(Math.round((positiveCount / ratingCount) * 100))}% das notas são positivas
        </small>
      )}
    </section>
  );
}

function OverviewSlide({
  data,
  metrics,
}: {
  data: DashboardData;
  metrics: TVMetric[];
}) {
  return (
    <div className="tv-wall-overview">
      {metrics.includes("nps") && <NpsSummary data={data} overview />}
      {metrics.includes("satisfaction") && <SatisfactionSummary data={data} />}
      <dl className="tv-wall-key-metrics" aria-label="Indicadores do período">
        {metrics.includes("responses") && (
          <div>
            <dt>Respostas recebidas</dt>
            <dd>{formatMetric(data.responseCount)}</dd>
          </div>
        )}
        {metrics.includes("pending") && (
          <div>
            <dt>Manifestações pendentes</dt>
            <dd>{formatMetric(data.pendingCount)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function SectorSlide({
  name,
  data,
  metrics,
}: {
  name: string;
  data: DashboardData;
  metrics: TVMetric[];
}) {
  return (
    <div className="tv-wall-sector-slide">
      <header className="tv-wall-sector-title">
        <span>Resultados por setor</span>
        <h2>{name}</h2>
      </header>
      <div className="tv-wall-sector-summaries">
        {metrics.includes("satisfaction") && <SatisfactionSummary data={data} />}
        {metrics.includes("nps") && <NpsSummary data={data} />}
        {(metrics.includes("responses") || metrics.includes("pending")) && (
          <dl className="tv-wall-key-metrics" aria-label={`Indicadores de ${name}`}>
            {metrics.includes("responses") && (
              <div><dt>Respostas</dt><dd>{formatMetric(data.responseCount)}</dd></div>
            )}
            {metrics.includes("pending") && (
              <div><dt>Manifestações pendentes</dt><dd>{formatMetric(data.pendingCount)}</dd></div>
            )}
          </dl>
        )}
      </div>
      {metrics.includes("trend") && (
        <section className="tv-wall-trend">
          <header>
            <div>
              <h2>Evolução das avaliações</h2>
              <p>Histórico dos últimos seis meses</p>
            </div>
            <span className="tv-wall-sector-badge">Mensal</span>
          </header>
          <Evolution items={data.monthly} />
        </section>
      )}
    </div>
  );
}

export function TVWall({
  bootstrap,
  filters,
  onExit,
  publicDisplay = false,
  onUnpaired,
}: {
  bootstrap?: Bootstrap;
  filters?: Filters;
  onExit?: () => void;
  publicDisplay?: boolean;
  onUnpaired?: (message?: string) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [rotationSectors, setRotationSectors] = useState<
    TVDisplayPayload["rotationSectors"]
  >([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [sectorDashboards, setSectorDashboards] = useState<
    Record<string, DashboardData>
  >({});
  const [loadingSectorId, setLoadingSectorId] = useState("");
  const [sectorError, setSectorError] = useState("");
  const [device, setDevice] = useState<TVDevice | null>(null);
  const [publicSurveyTarget, setPublicSurveyTarget] = useState<
    TVDisplayPayload["surveyTarget"]
  >(null);
  const [qr, setQr] = useState({ href: "", dataUrl: "" });
  const [hospitalName, setHospitalName] = useState(
    bootstrap?.settings?.hospitalName || "FHDOD",
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    setError("");
    try {
      if (publicDisplay) {
        const response = await fetch("/api/public/tv/dashboard", {
          credentials: "same-origin",
        });
        const result = (await response.json().catch(() => ({}))) as
          | TVDisplayPayload
          | { error?: string };
        if (!response.ok) {
          if (response.status === 401) {
            onUnpaired?.(
              "A vinculação desta TV expirou ou foi revogada. Use um novo código.",
            );
            return;
          }
          throw new Error(
            "error" in result && result.error
              ? result.error
              : "Não foi possível atualizar os indicadores.",
          );
        }
        const payload = result as TVDisplayPayload;
        setData(payload.dashboard);
        setDevice(payload.device);
        setRotationSectors(payload.rotationSectors);
        setSectorDashboards({});
        setPublicSurveyTarget(payload.surveyTarget);
        setHospitalName(payload.settings.hospitalName);
      } else {
        if (!filters) throw new Error("Período do TV Wall não informado.");
        const next = await api<DashboardData>(
          `/api/dashboard${filterQuery(filters)}`,
        );
        setData(next);
        setSectorDashboards({});
      }
      setLastUpdated(new Date());
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters, onUnpaired, publicDisplay]);

  const previewSectors = useMemo(() => {
    const sectors = bootstrap?.sectors.filter((sector) => sector.active) ?? [];
    if (filters?.sectorId && filters.sectorId !== "all")
      return sectors.filter((sector) => sector.id === filters.sectorId);
    return sectors;
  }, [bootstrap, filters?.sectorId]);
  const slideshowSectors = useMemo(
    () =>
      publicDisplay
        ? rotationSectors
        : previewSectors.map(({ id, name }) => ({ id, name })),
    [previewSectors, publicDisplay, rotationSectors],
  );
  const currentSector = useMemo(
    () => (slideIndex === 0 ? null : slideshowSectors[slideIndex - 1] ?? null),
    [slideIndex, slideshowSectors],
  );
  const slideSeconds = device?.slideSeconds ?? 20;

  const loadSectorDashboard = useCallback(async (sectorId: string) => {
    if (publicDisplay) {
      const response = await fetch(
        `/api/public/tv/dashboard?sectorId=${encodeURIComponent(sectorId)}`,
        { credentials: "same-origin" },
      );
      const result = (await response.json().catch(() => ({}))) as
        | TVDisplayPayload
        | { error?: string };
      if (!response.ok)
        throw new Error(
          "error" in result && result.error
            ? result.error
            : "Não foi possível carregar os indicadores deste setor.",
        );
      return (result as TVDisplayPayload).dashboard;
    }
    if (!filters) throw new Error("Período do TV Wall não informado.");
    return api<DashboardData>(
      `/api/dashboard${filterQuery({ ...filters, sectorId })}`,
    );
  }, [filters, publicDisplay]);

  useEffect(() => {
    if (slideshowSectors.length < 1) {
      setSlideIndex(0);
      return;
    }
    setSlideIndex((current) => Math.min(current, slideshowSectors.length));
    const interval = window.setInterval(() => {
      setSlideIndex((current) => (current + 1) % (slideshowSectors.length + 1));
    }, slideSeconds * 1000);
    return () => window.clearInterval(interval);
  }, [slideSeconds, slideshowSectors.length]);

  useEffect(() => {
    if (!currentSector || sectorDashboards[currentSector.id]) {
      setLoadingSectorId("");
      setSectorError("");
      return;
    }
    let active = true;
    setLoadingSectorId(currentSector.id);
    setSectorError("");
    void loadSectorDashboard(currentSector.id)
      .then((result) => {
        if (active)
          setSectorDashboards((current) => ({
            ...current,
            [currentSector.id]: result,
          }));
      })
      .catch((cause) => {
        if (active) setSectorError((cause as Error).message);
      })
      .finally(() => {
        if (active) setLoadingSectorId("");
      });
    return () => {
      active = false;
    };
  }, [currentSector, loadSectorDashboard, sectorDashboards]);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 1_000);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, (device?.refreshSeconds ?? REFRESH_INTERVAL / 1000) * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("visibilitychange", onVisible);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      window.clearInterval(clock);
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, [device?.refreshSeconds, load]);

  const previewSurveyTarget = useMemo(() => {
    if (!bootstrap) return null;
    const available = bootstrap.sectors.filter((sector) =>
      sector.active && bootstrap.surveys.some(
        (survey) => survey.active && survey.sectorId === sector.id,
      ),
    );
    const selected = filters?.sectorId && filters.sectorId !== "all"
      ? available.find((sector) => sector.id === filters.sectorId)
      : available[0];
    return selected
      ? { id: selected.id, name: selected.name, slug: selected.slug }
      : null;
  }, [bootstrap, filters?.sectorId]);
  const surveyTarget = publicDisplay ? publicSurveyTarget : previewSurveyTarget;
  const qrHref = surveyTarget
    ? `${window.location.origin}/avaliar/${encodeURIComponent(surveyTarget.slug)}`
    : "";

  useEffect(() => {
    if (!qrHref) return;
    let active = true;
    void QRCode.toDataURL(qrHref, {
      width: 720,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#232429", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (active) setQr({ href: qrHref, dataUrl });
      })
      .catch(() => {
        if (active) setQr({ href: qrHref, dataUrl: "" });
      });
    return () => {
      active = false;
    };
  }, [qrHref]);
  const qrDataUrl = qr.href === qrHref ? qr.dataUrl : "";
  const metrics = device?.metrics ?? ALL_METRICS;
  const displayData = currentSector
    ? sectorDashboards[currentSector.id] ?? null
    : data;
  const showParticipation = metrics.includes("sectors");
  const periodLabel = publicDisplay
    ? device?.periodRange ? formatPeriod(device.periodRange) : device?.periodLabel || "Período configurado"
    : filters
      ? formatPeriod(filters)
      : "Período configurado";
  const refreshLabel = `${device?.refreshSeconds ?? 30}s`;
  const clock = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
  const date = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(now);
  const slideTitle = currentSector?.name ?? "Visão geral do mês";
  const slidePosition = slideIndex + 1;

  async function toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }

  return (
    <div className="tv-wall">
      <a className="skip-link" href="#tv-wall-content">
        Ir para os indicadores
      </a>
      <header className="tv-wall-header">
        <div className="tv-wall-brand">
          <Brand />
          <div className="tv-wall-heading">
            <h1>{slideTitle}</h1>
            <p>
              {hospitalName} · {device?.name || "TV Wall"}
            </p>
          </div>
        </div>
        <div className="tv-wall-status">
          <span className="tv-wall-live">
            Atualização automática
          </span>
          <span>{periodLabel} · a cada {refreshLabel}</span>
        </div>
        <div className="tv-wall-time" aria-label={`${date}, ${clock}`}>
          <strong>{clock}</strong>
          <span>{date}</span>
        </div>
        <div className="tv-wall-actions">
          <button
            type="button"
            onClick={() => void load()}
            disabled={refreshing}
            aria-label="Atualizar indicadores agora"
            title="Atualizar agora"
          >
            <RefreshCw className={refreshing ? "spin" : ""} size={22} />
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={fullscreen ? "Sair da tela cheia" : "Abrir em tela cheia"}
            title={fullscreen ? "Sair da tela cheia" : "Tela cheia"}
          >
            {fullscreen ? <Minimize2 size={22} /> : <Maximize2 size={22} />}
          </button>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              aria-label="Voltar ao painel"
              title="Voltar ao painel"
            >
              <ArrowLeft size={22} />
            </button>
          )}
        </div>
      </header>

      <main
        id="tv-wall-content"
        className={`tv-wall-content${data && showParticipation ? " with-participation" : ""}`}
        tabIndex={-1}
      >
        {error && !data ? (
          <section className="tv-wall-message" role="alert">
            <h2>Não foi possível atualizar os indicadores</h2>
            <p>{error}</p>
            <button type="button" onClick={() => void load()}>
              Tentar novamente
            </button>
          </section>
        ) : loading ? (
          <section className="tv-wall-message" aria-live="polite">
            <RefreshCw className="spin" size={34} />
            <h2>Carregando indicadores…</h2>
          </section>
        ) : (
          <>
            {showParticipation && (
              <section className="tv-wall-participation" aria-labelledby="tv-wall-participation-title">
                {surveyTarget && <span className="tv-wall-sector-badge">{surveyTarget.name}</span>}
                <h2 id="tv-wall-participation-title">Sua experiência importa.</h2>
                {surveyTarget && qrDataUrl ? (
                  <a className="tv-wall-participation-code" href={qrHref}>
                    <img src={qrDataUrl} alt={`Abrir a pesquisa de ${surveyTarget.name}`} width={720} height={720} />
                  </a>
                ) : (
                  <div className="tv-wall-participation-placeholder">
                    <QrCode aria-hidden="true" />
                  </div>
                )}
                <div className="tv-wall-participation-copy">
                  <strong>
                    {qrDataUrl ? "Avalie seu atendimento" : surveyTarget && qr.href !== qrHref ? "Preparando QR Code…" : "QR Code indisponível"}
                  </strong>
                  <p>
                    {qrDataUrl
                      ? "Aponte a câmera do celular para participar."
                      : !surveyTarget
                        ? "Publique uma pesquisa e escolha o setor do QR Code nas configurações desta TV."
                        : qr.href === qrHref && <a href={qrHref}>Abrir a pesquisa</a>}
                  </p>
                </div>
              </section>
            )}
            {currentSector && !displayData && (
              <section
                className="tv-wall-message"
                role={sectorError ? "alert" : "status"}
                aria-busy={loadingSectorId === currentSector.id}
              >
                <h2>
                  {sectorError
                    ? `Não foi possível carregar ${currentSector.name}`
                    : `Carregando ${currentSector.name}…`}
                </h2>
                {sectorError && <p>{sectorError}</p>}
              </section>
            )}
            {displayData && (
              <div className="tv-wall-indicators" aria-live="polite">
                {currentSector ? (
                  <SectorSlide
                    name={currentSector.name}
                    data={displayData}
                    metrics={metrics}
                  />
                ) : (
                  <OverviewSlide data={displayData} metrics={metrics} />
                )}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="tv-wall-footer" aria-live="polite">
        <span>Dados consolidados, sem informações pessoais de pacientes.</span>
        {slideshowSectors.length > 0 && (
          <div className="tv-wall-slide-progress" aria-label={`Tela ${slidePosition} de ${slideshowSectors.length + 1}`}>
            {Array.from({ length: slideshowSectors.length + 1 }, (_, index) => (
              <span key={index} className="tv-wall-slide-progress-track">
                <span
                  className={index === slideIndex ? "active" : ""}
                  style={index === slideIndex ? { animationDuration: `${slideSeconds}s` } : undefined}
                />
              </span>
            ))}
          </div>
        )}
        <span>
          {error && data
            ? "A última atualização falhou; mantendo os dados anteriores."
            : lastUpdated
              ? `Atualizado às ${new Intl.DateTimeFormat("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  timeZone: "America/Sao_Paulo",
                }).format(lastUpdated)}`
              : "Sincronizando dados…"}
        </span>
      </footer>
    </div>
  );
}
