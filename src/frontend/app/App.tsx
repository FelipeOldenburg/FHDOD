import {
  useCallback,
  useEffect,
  useState,
} from "react";
import type { FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  CalendarClock,
  ChartNoAxesColumn,
  Check,
  CircleHelp,
  ChevronDown,
  ClipboardList,
  FileBarChart2,
  Grid2X2,
  Hospital,
  House,
  KeyRound,
  LogOut,
  MessageCircle,
  MonitorUp,
  Plus,
  RotateCw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  UsersRound,
} from "lucide-react";
import { api, ApiError } from "../services/api";
import {
  Brand,
  Card,
  Field,
  FilterHeader,
  Loading,
  PageTitle,
  PasswordField,
} from "../components/components";
import { Dashboard, QuestionEditor, Results, Surveys } from "../views/AdminPages";
import {
  Ombudsman,
  Reports,
  Sectors,
  SettingsPanel,
  Users,
} from "../views/Management";
import PatientSurvey from "../views/PatientSurvey";
import { TVDevices } from "../views/TVDevices";
import { TVPairing } from "../views/TVPairing";
import { TVWall } from "../views/TVWall";
import { Schedules } from "../views/Schedules";
import { HelpPage } from "../views/HelpPage";
import type { Bootstrap, Filters, User } from "../models/types";

const roleNames = {
  superadmin: "Super Administrador",
  sector_admin: "Admin de Setor",
  management: "Gestão",
  ombudsman: "Ouvidoria",
  viewer: "Visualizador",
};
const links = [
  { path: "/", name: "Visão geral", icon: Grid2X2 },
  { path: "/pesquisas", name: "Pesquisas", icon: ClipboardList },
  { path: "/setores", name: "Setores", icon: Hospital },
  { path: "/resultados", name: "Resultados", icon: ChartNoAxesColumn },
  { path: "/ouvidoria", name: "Ouvidoria", icon: MessageCircle },
  { path: "/relatorios", name: "Relatórios", icon: FileBarChart2 },
  { path: "/tv-wall", name: "TV Wall", icon: MonitorUp },
];
function initialFilters(): Filters {
  const date = dateValue(new Date());
  return { sectorId: "", from: `${date.slice(0, 7)}-01`, to: date };
}

const periodOptions = [
  { value: "today", label: "Hoje" },
  { value: "7days", label: "7 dias" },
  { value: "month", label: "Este mês" },
  { value: "30days", label: "30 dias" },
  { value: "90days", label: "90 dias" },
] as const;
type DatePreset = (typeof periodOptions)[number]["value"];
type PeriodPreset = DatePreset | "custom";
const periodDays = { today: 1, "7days": 7, "30days": 30, "90days": 90 };

function dateValue(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

function presetRange(preset: DatePreset, today: string) {
  if (preset === "month") return { from: `${today.slice(0, 7)}-01`, to: today };
  const from = new Date(`${today}T12:00:00Z`);
  from.setUTCDate(from.getUTCDate() - periodDays[preset] + 1);
  return { from: from.toISOString().slice(0, 10), to: today };
}

function periodPreset(filters: Filters, preferred: DatePreset, today: string): PeriodPreset {
  const matches = (value: DatePreset) => {
    const range = presetRange(value, today);
    return filters.from === range.from && filters.to === range.to;
  };
  if (matches(preferred)) return preferred;
  return periodOptions.find(({ value }) => matches(value))?.value ?? "custom";
}

function formattedPeriod(filters: Filters) {
  const format = (value: string) =>
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(`${value}T00:00:00Z`));
  if (filters.from && filters.to && filters.from !== filters.to)
    return `${format(filters.from)} a ${format(filters.to)}`;
  if (filters.from && filters.to) return format(filters.from);
  if (filters.from) return `A partir de ${format(filters.from)}`;
  if (filters.to) return `Até ${format(filters.to)}`;
  return "Qualquer data";
}

function Authentication({
  needsSetup,
  onSuccess,
  demo,
}: {
  needsSetup: boolean;
  onSuccess: () => Promise<void>;
  demo: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api(needsSetup ? "/api/auth/setup" : "/api/auth/login", {
        method: "POST",
        body: {
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
          rememberMe: !needsSetup && form.get("rememberMe") === "on",
        },
      });
      await onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Brand />
      </div>
      <main className="auth-layout">
        <div className="auth-intro">
          <span className="auth-symbol" aria-hidden="true">
            <img src="/assets/fhdod-logo.png" alt="" />
          </span>
          <h1>
            Cuidar começa <span className="auth-title-break">por ouvir.</span>
          </h1>
          <p>
            Acompanhe a experiência dos pacientes e transforme cada resposta em
            cuidado.
          </p>
          <div className="auth-trust">
            <ShieldCheck size={20} />
            <span>Acesso exclusivo à equipe do hospital</span>
          </div>
        </div>
        <Card className="auth-card">
          <h2>
            {needsSetup ? "Configure o primeiro acesso" : "Bem-vindo de volta"}
          </h2>
          <p>
            {needsSetup
              ? "Cadastre o administrador responsável pela plataforma."
              : "Entre com sua conta para acessar o painel."}
          </p>
          {demo && (
            <p className="demo-auth">
              Ambiente de demonstração · dados fictícios
            </p>
          )}
          <form className="stack-form" onSubmit={submit}>
            {needsSetup && (
              <Field label="Nome do administrador">
                <input
                  className="input"
                  name="name"
                  required
                  maxLength={120}
                  autoComplete="name"
                />
              </Field>
            )}
            <Field label="E-mail">
              <input
                className="input"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="username"
                placeholder="seu.email@hospital.com.br"
              />
            </Field>
            <PasswordField
              label={needsSetup ? "Senha do Super Admin" : "Senha"}
              hint={
                needsSetup
                  ? "Crie sua senha pessoal com 12 a 128 caracteres."
                  : undefined
              }
              name="password"
              required
              minLength={needsSetup ? 12 : 1}
              maxLength={128}
              autoComplete={needsSetup ? "new-password" : "current-password"}
            />
            {!needsSetup && (
              <div className="auth-account-options">
                <div className="auth-session-row">
                  <label className="auth-remember">
                    <input type="checkbox" name="rememberMe" />
                    <span>
                      Manter conectado
                      <small>Somente em dispositivo confiável.</small>
                    </span>
                  </label>
                  <button
                    type="button"
                    className="auth-forgot-button"
                    aria-expanded={recoveryOpen}
                    aria-controls="password-recovery-help"
                    onClick={() => setRecoveryOpen((current) => !current)}
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                {recoveryOpen && (
                  <div id="password-recovery-help" className="auth-recovery-help">
                    <KeyRound size={18} aria-hidden="true" />
                    <p>
                      Peça ao Super Admin uma nova senha temporária. No próximo
                      acesso, você criará uma senha pessoal.
                    </p>
                  </div>
                )}
              </div>
            )}
            {error && (
              <p className="error-banner" role="alert">
                {error}
              </p>
            )}
            <button className="button" disabled={busy}>
              <span className="auth-submit-content">
                {busy
                  ? "Aguarde…"
                  : needsSetup
                    ? "Configurar administrador"
                    : "Entrar no painel"}
                <ArrowRight size={18} strokeWidth={2.25} aria-hidden="true" />
              </span>
            </button>
          </form>
          <div className="auth-mobile-trust">
            <ShieldCheck size={17} />
            <span>Acesso seguro e exclusivo à equipe do hospital</span>
          </div>
        </Card>
      </main>
      <footer className="auth-footer">
        <span className="auth-footer-full">
          Fundação Hospitalar Dr. Oswaldo Diesel · Experiência do paciente
        </span>
        <span className="auth-footer-compact">
          FHDOD · Experiência do paciente
        </span>
      </footer>
    </div>
  );
}

function TemporaryPassword({
  onSuccess,
  onLogout,
}: {
  onSuccess: () => Promise<void>;
  onLogout: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    if (form.get("newPassword") !== form.get("confirmation")) {
      setError("As novas senhas não coincidem.");
      return;
    }
    setBusy(true);
    try {
      await api("/api/auth/password", {
        method: "POST",
        body: {
          currentPassword: form.get("currentPassword"),
          newPassword: form.get("newPassword"),
        },
      });
      await onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="password-page">
      <Brand />
      <Card
        title="Defina sua senha pessoal"
        subtitle="Sua senha é temporária. Altere-a para acessar o painel."
      >
        <form className="stack-form" onSubmit={submit}>
          <PasswordField
            label="Senha temporária"
            name="currentPassword"
            autoComplete="current-password"
            required
            maxLength={128}
          />
          <PasswordField
            label="Nova senha"
            hint="Use de 12 a 128 caracteres."
            name="newPassword"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
          <PasswordField
            label="Confirme a nova senha"
            name="confirmation"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}
          <button className="button" disabled={busy}>
            {busy ? "Salvando…" : "Salvar senha e continuar"}
            <Check size={17} />
          </button>
          <button type="button" className="text-button" onClick={onLogout}>
            Sair da conta
          </button>
        </form>
      </Card>
    </div>
  );
}

function AdminApp() {
  const [demo, setDemo] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Bootstrap | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState("");
  const [route, setRoute] = useState(window.location.pathname);
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [toast, setToast] = useState("");
  const [dirty, setDirty] = useState(false);
  const [menu, setMenu] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileDateFiltersOpen, setMobileDateFiltersOpen] = useState(false);
  const [preferredPeriod, setPreferredPeriod] = useState<DatePreset>("month");
  const notify = useCallback((message: string) => setToast(message), []);
  const refresh = useCallback(async () => {
    const auth = await api<{ user: User }>("/api/auth/me");
    setUser(auth.user);
    if (!auth.user.mustChangePassword)
      setData(await api<Bootstrap>("/api/bootstrap"));
    else setData(null);
  }, []);
  const start = useCallback(async () => {
    setFatalError("");
    setLoading(true);
    try {
      const setup = await api<{ needsSetup: boolean; demo: boolean }>(
        "/api/auth/setup",
      );
      setNeedsSetup(setup.needsSetup);
      setDemo(setup.demo);
      if (!setup.needsSetup) {
        try {
          await refresh();
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 401)) throw e;
        }
      }
    } catch (e) {
      setFatalError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [refresh]);
  useEffect(() => {
    void start();
    const expired = () => {
      setUser(null);
      setData(null);
      setDirty(false);
    };
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, [start]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  const navigate = useCallback(
    (path: string) => {
      if (path === window.location.pathname) {
        setMenu(false);
        return;
      }
      if (
        dirty &&
        !window.confirm(
          "Há alterações ainda não publicadas. Sair e descartar o rascunho?",
        )
      )
        return;
      setDirty(false);
      setMenu(false);
      window.history.pushState({}, "", path);
      setRoute(path);
      window.scrollTo({ top: 0 });
    },
    [dirty],
  );
  useEffect(() => {
    const pop = () => {
      if (dirty && !window.confirm("Descartar alterações não publicadas?")) {
        window.history.pushState({}, "", route);
        return;
      }
      setDirty(false);
      setRoute(window.location.pathname);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [dirty, route]);
  async function logout() {
    if (
      dirty &&
      !window.confirm("Sair e descartar as alterações não publicadas?")
    )
      return;
    try {
      await api("/api/auth/logout", { method: "POST" });
      setData(null);
      setUser(null);
      setDirty(false);
      setMenu(false);
    } catch (e) {
      notify((e as Error).message);
    }
  }
  async function refreshClick() {
    setRefreshing(true);
    try {
      await refresh();
      notify("Dados atualizados.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  }
  if (loading)
    return (
      <div className="fullscreen-loading">
        <Brand />
        <Loading label="Preparando seu painel…" />
      </div>
    );
  if (fatalError)
    return (
      <div className="password-page">
        <Brand />
        <Card title="Não foi possível conectar ao servidor">
          <p className="error-banner" role="alert">
            {fatalError}
          </p>
          <button className="button" onClick={() => void start()}>
            Tentar novamente
          </button>
        </Card>
      </div>
    );
  if (!user)
    return (
      <Authentication
        needsSetup={needsSetup}
        onSuccess={async () => {
          setNeedsSetup(false);
          await refresh();
        }}
        demo={demo}
      />
    );
  if (user.mustChangePassword)
    return (
      <TemporaryPassword onSuccess={refresh} onLogout={() => void logout()} />
    );
  if (!data) return <Loading />;
  if (route === "/tv-wall")
    return (
      <TVWall
        bootstrap={data}
        filters={filters}
        onExit={() => navigate("/")}
      />
    );
  const visibleLinks = links.filter(
    (link) =>
      link.path !== "/ouvidoria" || data.permissions.canViewManifestations,
  );
  const activePath = route.startsWith("/pesquisas/") ? "/pesquisas" : route;
  const props = {
    data,
    filters,
    onRefresh: refresh,
    notify,
    onNavigate: navigate,
  };
  const showFilters = ["/", "/resultados", "/ouvidoria"].includes(route);
  const filterHeading = route === "/ouvidoria" ? "Filtrar manifestações" : "Filtrar resultados";
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const firstName = user.name.split(" ").filter(Boolean)[0] || user.name;
  const currentHour = Number(
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  const greeting =
    currentHour < 12 ? "Bom dia" : currentHour < 18 ? "Boa tarde" : "Boa noite";
  const mobileLinks = [
    { path: "/", name: "Início", icon: House },
    { path: "/resultados", name: "Resultados", icon: ChartNoAxesColumn },
    { path: "/pesquisas", name: "Pesquisas", icon: ClipboardList },
    { path: "/setores", name: "Setores", icon: Hospital },
    ...(data.permissions.canViewManifestations
      ? [{ path: "/ouvidoria", name: "Ouvidoria", icon: MessageCircle }]
      : []),
    { path: "/configuracoes", name: "Perfil", icon: UserRound },
  ];
  const routeKey = route === "/" ? "overview" : route.split("/")[1];
  const today = dateValue(new Date());
  const selectedPeriod = periodPreset(filters, preferredPeriod, today);
  const resetFilters = () => {
    setFilters(initialFilters());
    setPreferredPeriod("month");
    setMobileDateFiltersOpen(false);
  };
  const updatePeriodPreset = (preset: PeriodPreset) => {
    if (preset === "custom") {
      setMobileDateFiltersOpen(true);
      return;
    }
    setFilters((current) => ({ ...current, ...presetRange(preset, today) }));
    setPreferredPeriod(preset);
    setMobileDateFiltersOpen(false);
  };
  return (
    <>
      <a href="#conteudo" className="skip-link">
        Ir para o conteúdo
      </a>
      <div className="app-shell">
        <header className="topbar">
          <Brand />
          <div className="header-tools">
            <button
              className="icon-button"
              title="Atualizar dados"
              aria-label="Atualizar dados"
              onClick={() => void refreshClick()}
              disabled={refreshing}
            >
              <RotateCw size={17} className={refreshing ? "spin" : ""} />
            </button>
            {data.permissions.canViewManifestations && (
              <button
                className="icon-button notifications-button"
                title="Consultar ouvidoria"
                aria-label="Consultar ouvidoria"
                onClick={() => navigate("/ouvidoria")}
              >
                <Bell size={19} />
              </button>
            )}
            <div className="profile-container">
              <button
                className="profile-button"
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                <span className="avatar">{initials}</span>
                <span className="profile-name">
                  <strong>{user.name}</strong>
                  <small>{roleNames[user.role]}</small>
                </span>
                <ChevronDown size={14} />
              </button>
              {menu && (
                <div className="profile-menu">
                  <button onClick={() => navigate("/configuracoes")}>
                    <KeyRound size={16} />
                    Minha conta e senha
                  </button>
                  {data.permissions.canManageSettings && (
                    <button onClick={() => navigate("/escalas")}>
                      <CalendarClock size={16} />
                      Escalas médicas
                    </button>
                  )}
                  {data.permissions.canManageSettings && (
                    <button onClick={() => navigate("/tv-dispositivos")}>
                      <MonitorUp size={16} />
                      Dispositivos TV Wall
                    </button>
                  )}
                  <button onClick={() => navigate("/ajuda")}>
                    <CircleHelp size={16} />
                    Ajuda
                  </button>
                  <button onClick={() => void logout()}>
                    <LogOut size={16} />
                    Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <nav className="top-navigation" aria-label="Navegação principal">
          {visibleLinks.map((link) => (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className={activePath === link.path ? "active" : ""}
              aria-current={activePath === link.path ? "page" : undefined}
            >
              {link.name}
            </button>
          ))}
        </nav>
        {data.demo && (
          <div className="demo-banner">
            <ShieldCheck size={14} />
            Ambiente de demonstração · dados fictícios · banco separado da
            instalação real
          </div>
        )}
        <div className="app-body">
          <aside className="side-rail" aria-label="Acessos rápidos"
            onKeyDown={(event) => { if (event.key === "Escape" && event.target instanceof HTMLButtonElement) event.target.dataset.tooltipDismissed = "true"; }}
            onFocusCapture={(event) => { if (event.target instanceof HTMLButtonElement) delete event.target.dataset.tooltipDismissed; }}
            onBlurCapture={(event) => { if (event.target instanceof HTMLButtonElement && !event.target.matches(":hover")) delete event.target.dataset.tooltipDismissed; }}
            onMouseOut={(event) => { if (event.target instanceof HTMLButtonElement && !event.target.contains(event.relatedTarget as Node | null) && document.activeElement !== event.target) delete event.target.dataset.tooltipDismissed; }}
          >
            <div className="rail-group">
              {links.slice(0, 4).map((link) => {
                const Icon = link.icon;
                return (
                  <button
                    key={link.path}
                    className={activePath === link.path ? "active" : ""}
                    onClick={() => navigate(link.path)}
                    aria-label={link.name}
                  >
                    <Icon size={19} strokeWidth={1.6} />
                  </button>
                );
              })}
            </div>
            <div className="rail-group">
              {data.permissions.canManageUsers && (
                <button
                  onClick={() => navigate("/usuarios")}
                  className={route === "/usuarios" ? "active" : ""}
                  aria-label="Usuários"
                >
                  <UsersRound size={19} strokeWidth={1.6} />
                </button>
              )}
              {data.permissions.canViewManifestations && (
                <button
                  onClick={() => navigate("/ouvidoria")}
                  className={route === "/ouvidoria" ? "active" : ""}
                  aria-label="Ouvidoria"
                >
                  <MessageCircle size={19} strokeWidth={1.6} />
                </button>
              )}
              <button
                onClick={() => navigate("/relatorios")}
                className={route === "/relatorios" ? "active" : ""}
                aria-label="Relatórios"
              >
                <FileBarChart2 size={19} strokeWidth={1.6} />
              </button>
            </div>
            <div className="rail-group">
              <button onClick={() => navigate("/ajuda")} className={route === "/ajuda" ? "active" : ""} aria-label="Ajuda">
                <CircleHelp size={19} strokeWidth={1.6} />
              </button>
              <button
                onClick={() => navigate("/configuracoes")}
                className={route === "/configuracoes" ? "active" : ""}
                aria-label="Configurações"
              >
                <Settings size={19} strokeWidth={1.6} />
              </button>
              <button
                onClick={() => void logout()}
                aria-label="Sair"
              >
                <LogOut size={19} strokeWidth={1.6} />
              </button>
            </div>
          </aside>
          <main
            key={route}
            id="conteudo"
            className={`route-content route-${routeKey}`}
            tabIndex={-1}
          >
            {showFilters && (
              <section className="global-filters" aria-label={filterHeading}>
                <FilterHeader title={filterHeading} onReset={resetFilters} help="Os filtros limitam os dados por setor e período, dentro das permissões do seu perfil. O período usa a data de envio; para respostas parciais, usa a data de início." />
                <label>
                  <span>Setor</span>
                  <select
                    className="input"
                    aria-label="Setor dos indicadores"
                    value={filters.sectorId}
                    onChange={(e) =>
                      setFilters({ ...filters, sectorId: e.target.value })
                    }
                  >
                    <option value="">
                      {user.role === "superadmin"
                        ? "Todos os setores"
                        : "Setores autorizados"}
                    </option>
                    {data.sectors.map((sector) => (
                      <option key={sector.id} value={sector.id}>
                        {sector.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="filter-period">
                  <fieldset className="desktop-period-presets">
                    <legend>Período das respostas</legend>
                    <div>
                      {periodOptions.filter(({ value }) => value !== "30days").map(({ value, label }) => (
                        <button key={value} type="button" aria-pressed={selectedPeriod === value} onClick={() => updatePeriodPreset(value)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <label className="mobile-period-preset">
                    <span>Período</span>
                    <select
                      className="input"
                      aria-label="Período dos indicadores"
                      value={selectedPeriod}
                      onChange={(event) =>
                        updatePeriodPreset(event.target.value as PeriodPreset)
                      }
                    >
                      {periodOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                      <option value="custom">Personalizado</option>
                    </select>
                  </label>
                  <div className="mobile-filter-summary">
                    <span>{formattedPeriod(filters)}</span>
                    <button
                      type="button"
                      className="mobile-filter-toggle"
                      aria-expanded={mobileDateFiltersOpen}
                      onClick={() =>
                        setMobileDateFiltersOpen((current) => !current)
                      }
                    >
                      <SlidersHorizontal size={18} />
                      Mais filtros
                    </button>
                  </div>
                  <div
                    className={`filter-period-exact${
                      mobileDateFiltersOpen ? " mobile-open" : ""
                    }`}
                  >
                    <fieldset className="date-range">
                      <legend className="sr-only">Período das respostas</legend>
                      <label>
                        <span>De</span>
                        <input
                          className="input"
                          type="date"
                          aria-label="Data inicial"
                          value={filters.from}
                          max={filters.to || undefined}
                          onChange={(e) =>
                            setFilters({ ...filters, from: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        <span>Até</span>
                        <input
                          className="input"
                          type="date"
                          aria-label="Data final"
                          value={filters.to}
                          min={filters.from || undefined}
                          onChange={(e) =>
                            setFilters({ ...filters, to: e.target.value })
                          }
                        />
                      </label>
                    </fieldset>
                  </div>
                </div>
              </section>
            )}
            {route === "/" ? (
              <>
                <PageTitle
                  title="Visão geral"
                  description="Acompanhe a experiência dos pacientes e as pesquisas do hospital."
                  mobileContext="Painel principal"
                  mobileTitle="Visão geral"
                  mobileDescription={`${greeting}, ${firstName}. Acompanhe a experiência dos pacientes.`}
                  action={
                    <>
                      <button
                        className="button secondary dashboard-export-action"
                        onClick={() => navigate("/relatorios")}
                      >
                        <ArrowDownToLine size={15} />
                        Exportar Excel
                      </button>
                      <button
                        className="button secondary dashboard-wall-action"
                        onClick={() => navigate("/tv-wall")}
                      >
                        <MonitorUp size={15} />
                        Abrir TV Wall
                      </button>
                      {data.permissions.canEditSurveys && (
                        <button
                          className="button mobile-icon-action"
                          onClick={() => navigate("/pesquisas")}
                        >
                          <Plus size={15} />
                          Nova pesquisa
                        </button>
                      )}
                    </>
                  }
                />
                <Dashboard {...props} />
              </>
            ) : route === "/pesquisas" ? (
              <Surveys {...props} />
            ) : route.startsWith("/pesquisas/") ? (
              <QuestionEditor
                key={route}
                {...props}
                surveyId={route.split("/")[2]}
                onDirtyChange={setDirty}
              />
            ) : route === "/setores" ? (
              <Sectors {...props} />
            ) : route === "/resultados" ? (
              <Results {...props} />
            ) : route === "/ouvidoria" ? (
              <Ombudsman {...props} />
            ) : route === "/usuarios" ? (
              <Users {...props} />
            ) : route === "/relatorios" ? (
              <Reports {...props} />
            ) : route === "/ajuda" ? (
              <HelpPage />
            ) : route === "/configuracoes" ? (
              <SettingsPanel {...props} />
            ) : route === "/escalas" &&
              data.permissions.canManageSettings ? (
              <Schedules data={data} notify={notify} />
            ) : route === "/tv-dispositivos" &&
              data.permissions.canManageSettings ? (
              <TVDevices data={data} notify={notify} />
            ) : (
              <Card title="Página não encontrada">
                <p>Escolha uma das áreas no menu para continuar.</p>
                <button className="button" onClick={() => navigate("/")}>
                  Voltar à visão geral
                </button>
              </Card>
            )}
          </main>
        </div>
        <nav className={`mobile-navigation${mobileLinks.length === 6 ? " mobile-navigation--six" : ""}`} aria-label="Navegação principal">
          {mobileLinks.map((link) => {
            const Icon = link.icon;
            const isActive = activePath === link.path;
            return (
              <button
                key={link.path}
                className={isActive ? "active" : ""}
                onClick={() => navigate(link.path)}
                aria-label={link.name}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={21} strokeWidth={1.8} />
                <span>{link.name}</span>
              </button>
            );
          })}
        </nav>
        <footer className="app-footer">
          <span>FHDOD · Experiência do paciente</span>
          <span>
            Horários em Brasília ·{" "}
            {data.demo ? "Demonstração" : "Painel administrativo"}
          </span>
        </footer>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          <span>{toast}</span>
          <button onClick={() => setToast("")} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  const slug = window.location.pathname.match(/^\/avaliar\/([^/]+)\/?$/);
  const isTvPairing = /^\/tv\/?$/.test(window.location.pathname);
  return isTvPairing ? (
    <TVPairing />
  ) : slug ? (
    <PatientSurvey slug={decodeURIComponent(slug[1])} />
  ) : (
    <AdminApp />
  );
}
