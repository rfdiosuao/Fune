"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Server = {
  id: string;
  shareUrl?: string;
  address: string;
  packUrl: string;
  packMode?: "none" | "required" | "optional";
  loader?:
    | "unknown"
    | "vanilla"
    | "paper"
    | "fabric"
    | "forge"
    | "neoforge"
    | "quilt"
    | "hybrid";
  auth: "正版" | "离线";
  note: string;
  version: string;
  versionAuto?: boolean;
  multiVersion?: boolean;
  minVersion?: string | null;
  maxVersion?: string | null;
  players: number;
  maxPlayers: number;
  protocol?: number | null;
  latencyMs?: number | null;
  averageLatencyMs?: number | null;
  availability24h?: number | null;
  sampleCount?: number;
  loaderConfidence?: "confirmed" | "detected" | "declared" | "unknown";
  declaredLoader?: Loader;
  detectedLoader?: Loader;
  modCount?: number | null;
  srvUsed?: boolean;
  probeTarget?: string | null;
  lastOnlineAt?: string | null;
  status: "online" | "offline" | "checking";
  coverUrl: string | null;
  iconUrl?: string | null;
  coverStatus: "queued" | "generating" | "ready" | "failed";
  passwordProtected?: boolean;
};

type PackMode = "none" | "required" | "optional";
type Loader = NonNullable<Server["loader"]>;
type FormMode = "create" | "unlock" | "unlocking" | "edit";

const SERVER_CACHE_KEY = "fune:servers:v1";
const SERVER_CACHE_MAX_AGE = 10 * 60 * 1000;

type ProbeSuggestion = {
  address: string;
  version: string;
  reportedVersion: string;
  multiVersionDetected: boolean;
  minVersion: string | null;
  maxVersion: string | null;
  loader: Loader;
  loaderConfidence: "confirmed" | "detected" | "unknown";
  modCount: number | null;
  protocol: number | null;
  latencyMs: number | null;
  srvUsed: boolean;
  probeTarget: string | null;
  motd: string;
  note: string;
  players: number;
  maxPlayers: number;
  hasIcon: boolean;
  aiEnhanced: boolean;
};

const LOADER_LABELS: Record<NonNullable<Server["loader"]>, string> = {
  unknown: "类型未标",
  vanilla: "原版",
  paper: "插件端",
  fabric: "Fabric",
  forge: "Forge",
  neoforge: "NeoForge",
  quilt: "Quilt",
  hybrid: "混合端",
};

const CONFIDENCE_LABELS = {
  confirmed: "已确认",
  detected: "已识别",
  declared: "服主填写",
  unknown: "待确认",
} as const;

const COMPATIBILITY_VERSIONS = [
  "1.7.x",
  "1.8.x",
  "1.9",
  "1.9.1",
  "1.9.2",
  "1.9.3/4",
  "1.10.x",
  "1.11",
  "1.11.1/2",
  "1.12",
  "1.12.1",
  "1.12.2",
  "1.13",
  "1.13.1",
  "1.13.2",
  "1.14",
  "1.14.1",
  "1.14.2",
  "1.14.3",
  "1.14.4",
  "1.15",
  "1.15.1",
  "1.15.2",
  "1.16",
  "1.16.1",
  "1.16.2",
  "1.16.3",
  "1.16.4/5",
  "1.17",
  "1.17.1",
  "1.18/1",
  "1.18.2",
  "1.19",
  "1.19.1/2",
  "1.19.3",
  "1.19.4",
  "1.20/.1",
  "1.20.2",
  "1.20.3/4",
  "1.20.5/6",
  "1.21/.1",
  "1.21.2/3",
  "1.21.4",
  "1.21.5",
  "1.21.6",
  "1.21.7/8",
  "1.21.9/10",
  "1.21.11",
  "26.1.x",
  "26.2",
] as const;

const COMPATIBILITY_VERSION_LABELS: Record<string, string> = {
  "1.9.3/4": "1.9.3/1.9.4",
  "1.11.1/2": "1.11.1/1.11.2",
  "1.16.4/5": "1.16.4/1.16.5",
  "1.18/1": "1.18/1.18.1",
  "1.19.1/2": "1.19.1/1.19.2",
  "1.20/.1": "1.20/1.20.1",
  "1.20.3/4": "1.20.3/1.20.4",
  "1.20.5/6": "1.20.5/1.20.6",
  "1.21/.1": "1.21/1.21.1",
  "1.21.2/3": "1.21.2/1.21.3",
  "1.21.7/8": "1.21.7/1.21.8",
  "1.21.9/10": "1.21.9/1.21.10",
};

function compatibilityVersionLabel(version: string) {
  return COMPATIBILITY_VERSION_LABELS[version] ?? version;
}

function versionLabel(server: Server) {
  return server.multiVersion && server.minVersion && server.maxVersion
    ? `${compatibilityVersionLabel(server.minVersion)}–${compatibilityVersionLabel(server.maxVersion)}`
    : server.version;
}

function formatLastOnline(value?: string | null) {
  if (!value) return "还没有记录";
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000));
  if (minutes < 2) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} 小时前`;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

function packLinkLabel(server: Server) {
  if (server.packMode === "optional") return "可选客户端包";
  try {
    const host = new URL(server.packUrl).hostname;
    if (host.endsWith("modrinth.com")) return "Modrinth 整合包";
    if (host.endsWith("curseforge.com")) return "CurseForge 整合包";
  } catch {
    // The API validates new URLs; keep old records readable.
  }
  return "必装客户端包";
}

export default function Home() {
  const [servers, setServers] = useState<Server[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editingServer, setEditingServer] = useState<Server | null>(null);
  const [managementToken, setManagementToken] = useState<string | null>(null);
  const [managePassword, setManagePassword] = useState("");
  const [manageError, setManageError] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [managementLocked, setManagementLocked] = useState(false);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const [shareResult, setShareResult] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const [packMode, setPackMode] = useState<PackMode>("required");
  const [multiVersion, setMultiVersion] = useState(false);
  const [minVersion, setMinVersion] = useState("1.8.x");
  const [maxVersion, setMaxVersion] = useState("26.2");
  const [isProbing, setIsProbing] = useState(false);
  const [probeFeedback, setProbeFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const modalRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  const deepLinkHandledRef = useRef(false);

  useEffect(() => {
    let active = true;

    try {
      const cached = window.sessionStorage.getItem(SERVER_CACHE_KEY);
      if (cached) {
        const snapshot = JSON.parse(cached) as {
          savedAt?: number;
          servers?: Server[];
        };
        if (
          typeof snapshot.savedAt === "number" &&
          Date.now() - snapshot.savedAt < SERVER_CACHE_MAX_AGE &&
          Array.isArray(snapshot.servers)
        ) {
          const cachedServers = snapshot.servers;
          queueMicrotask(() => {
            if (!active) return;
            setServers(cachedServers);
            setIsLoading(false);
          });
        }
      }
    } catch {
      // Storage can be unavailable in private browsing; continue with the network.
    }

    async function refreshServers() {
      try {
        const response = await fetch("/api/servers", {
          headers: { accept: "application/json" },
          cache: "no-store",
        });
        if (!response.ok) throw new Error("probe unavailable");
        const data = (await response.json()) as { servers: Server[] };
        if (!active) return;
        setServers(data.servers);
        try {
          window.sessionStorage.setItem(
            SERVER_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), servers: data.servers }),
          );
        } catch {
          // Private browsing or a full storage quota should not block fresh data.
        }
        setSelectedServer((current) => {
          if (current) {
            return (
              data.servers.find((server) => server.id === current.id) ?? current
            );
          }
          if (deepLinkHandledRef.current) return null;
          deepLinkHandledRef.current = true;
          const match = window.location.pathname.match(
            /^\/s\/([0-9a-f]{16})\/?$/,
          );
          return match
            ? (data.servers.find((server) => server.id === match[1]) ?? null)
            : null;
        });
        setLoadError(false);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void refreshServers();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshServers();
    }, 20_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const initialInput = modalRef.current?.querySelector<HTMLInputElement>(
      formMode === "unlock" ? 'input[name="managePassword"]' : 'input[name="address"]',
    );

    document.body.classList.add("modal-open");
    window.requestAnimationFrame(() => initialInput?.focus());

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeForm();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [showForm, formMode]);

  useEffect(() => {
    if (!selectedServer) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.classList.add("modal-open");
    window.requestAnimationFrame(() =>
      detailsRef.current?.querySelector<HTMLButtonElement>(".modal-close")?.focus(),
    );

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedServer(null);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [selectedServer]);

  function hydrateEditor(server: Server) {
    setEditingServer(server);
    setPackMode(server.packMode ?? "required");
    setMultiVersion(Boolean(server.multiVersion));
    setMinVersion(server.minVersion ?? "1.8.x");
    setMaxVersion(server.maxVersion ?? "26.2");
    setProbeFeedback(null);
    setSubmitError(null);
  }

  function closeForm() {
    setShowForm(false);
    setFormMode("create");
    setEditingServer(null);
    setManagementToken(null);
    setManagePassword("");
    setManageError(null);
    setRemainingAttempts(null);
    setManagementLocked(false);
    setSubmitError(null);
    setProbeFeedback(null);
  }

  function openCreateForm() {
    setFormMode("create");
    setEditingServer(null);
    setManagementToken(null);
    setManagePassword("");
    setManageError(null);
    setRemainingAttempts(null);
    setManagementLocked(false);
    setPackMode("required");
    setMultiVersion(false);
    setMinVersion("1.8.x");
    setMaxVersion("26.2");
    setSubmitError(null);
    setProbeFeedback(null);
    setShowForm(true);
  }

  async function requestManagementAccess(server: Server, password: string) {
    setFormMode("unlocking");
    setManageError(null);
    setRemainingAttempts(null);
    try {
      const response = await fetch(`/api/servers/${server.id}/manage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as {
        token?: string;
        error?: string;
        remainingAttempts?: number;
        lockedUntil?: number;
      };
      if (!response.ok || !data.token) {
        setManagementLocked(response.status === 423);
        setRemainingAttempts(data.remainingAttempts ?? null);
        setManageError(data.error || "暂时不能进入这个服的管理界面。");
        setFormMode("unlock");
        return;
      }
      hydrateEditor(server);
      setManagementToken(data.token);
      setManagePassword("");
      setManagementLocked(false);
      setFormMode("edit");
    } catch {
      setManageError("管理入口暂时没有回应，请稍后再试。");
      setFormMode("unlock");
    }
  }

  function openManagement(server: Server) {
    setSelectedServer(null);
    hydrateEditor(server);
    setManagementToken(null);
    setManagePassword("");
    setManageError(null);
    setRemainingAttempts(null);
    setManagementLocked(false);
    setShowForm(true);
    if (server.passwordProtected) {
      setFormMode("unlock");
    } else {
      setFormMode("unlocking");
      void requestManagementAccess(server, "");
    }
  }

  function submitManagementPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingServer || managementLocked) return;
    void requestManagementAccess(editingServer, managePassword);
  }

  function copyIp(address: string) {
    navigator.clipboard.writeText(address);
    setCopiedIp(address);
    window.setTimeout(() => setCopiedIp(null), 1600);
  }

  async function shareServer(server: Server) {
    const sharePath = server.shareUrl ?? `/s/${server.id}`;
    const url = `${window.location.origin}${sharePath}`;
    const shareData = {
      title: `${server.address}｜${versionLabel(server)} Minecraft 服务器｜服呢`,
      text: server.note,
      url,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareResult({ id: server.id, text: "分享完成 ✓" });
      } else {
        await navigator.clipboard.writeText(url);
        setShareResult({ id: server.id, text: "链接已复制 ✓" });
      }
      window.setTimeout(() => setShareResult(null), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setShareResult({ id: server.id, text: "链接已复制 ✓" });
        window.setTimeout(() => setShareResult(null), 1800);
      } catch {
        setShareResult(null);
      }
    }
  }

  async function probeAndFill() {
    if (isProbing) return;
    const panel = modalRef.current;
    const addressInput = panel?.querySelector<HTMLInputElement>(
      'input[name="address"]',
    );
    const address = addressInput?.value.trim() ?? "";
    if (!address) {
      setProbeFeedback({ kind: "error", text: "先给我一个服务器 IP。" });
      addressInput?.focus();
      return;
    }

    setIsProbing(true);
    setSubmitError(null);
    setProbeFeedback(null);
    try {
      const response = await fetch("/api/probe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const data = (await response.json()) as {
        probe?: ProbeSuggestion;
        error?: string;
      };
      if (!response.ok || !data.probe) {
        throw new Error(data.error || "没有听到这个世界。");
      }

      const versionSelect = panel?.querySelector<HTMLSelectElement>(
        'select[name="version"]',
      );
      const loaderSelect = panel?.querySelector<HTMLSelectElement>(
        'select[name="loader"]',
      );
      const noteInput = panel?.querySelector<HTMLInputElement>(
        'input[name="note"]',
      );
      if (
        versionSelect &&
        Array.from(versionSelect.options).some(
          (option) => option.value === data.probe!.version,
        )
      ) {
        versionSelect.value = data.probe.version;
      }
      if (loaderSelect && data.probe.loader !== "unknown") {
        loaderSelect.value = data.probe.loader;
      }
      if (noteInput) noteInput.value = data.probe.note;
      if (
        data.probe.multiVersionDetected &&
        data.probe.minVersion &&
        data.probe.maxVersion
      ) {
        setMultiVersion(true);
        setMinVersion(data.probe.minVersion);
        setMaxVersion(data.probe.maxVersion);
      } else {
        setMultiVersion(false);
      }

      const loaderLabel =
        data.probe.loader === "unknown"
          ? "端类型需确认"
          : LOADER_LABELS[data.probe.loader];
      setProbeFeedback({
        kind: "success",
        text: `探到了 · ${data.probe.reportedVersion} · ${loaderLabel} · ${data.probe.players}/${data.probe.maxPlayers} 人${
          data.probe.latencyMs ? ` · ${data.probe.latencyMs}ms` : ""
        }${data.probe.srvUsed ? " · SRV 自动寻址" : ""}${
          data.probe.hasIcon ? " · 带图标" : ""
        }${
          data.probe.multiVersionDetected &&
          data.probe.minVersion &&
          data.probe.maxVersion
            ? ` · 公开兼容 ${compatibilityVersionLabel(data.probe.minVersion)}–${compatibilityVersionLabel(data.probe.maxVersion)}`
            : ""
        }，${
          data.probe.aiEnhanced ? "AI 已整理宣传语" : "已带入服务器宣传语"
        }。`,
      });
    } catch (error) {
      setProbeFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "没有听到这个世界。",
      });
    } finally {
      setIsProbing(false);
    }
  }

  async function submitServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    const isEditing =
      formMode === "edit" && editingServer !== null && managementToken !== null;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        address: String(form.get("address")),
        packUrl: String(form.get("packUrl") ?? ""),
        packMode: String(form.get("packMode") ?? "required"),
        loader: String(form.get("loader") ?? "unknown"),
        auth: form.get("auth") === "offline" ? "offline" : "online",
        note: String(form.get("note")),
        version: String(form.get("version") ?? "auto"),
        multiVersion,
        minVersion: multiVersion ? minVersion : null,
        maxVersion: multiVersion ? maxVersion : null,
        ...(isEditing
          ? { newPassword: String(form.get("newPassword") ?? "") }
          : { password: String(form.get("password") ?? "") }),
      };
      const response = await fetch(
        isEditing ? `/api/servers/${editingServer!.id}` : "/api/servers",
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "content-type": "application/json",
            ...(isEditing
              ? { authorization: `Bearer ${managementToken!}` }
              : {}),
          },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as {
        server?: Server;
        error?: string;
      };
      if (!response.ok || !data.server) {
        throw new Error(
          data.error ||
            (isEditing ? "修改失败，请稍后再试。" : "发布失败，请稍后再试。"),
        );
      }

      setServers((current) =>
        isEditing
          ? current.map((item) =>
              item.id === data.server!.id ? data.server! : item,
            )
          : [
              data.server!,
              ...current.filter((item) => item.id !== data.server!.id),
            ],
      );
      closeForm();
      setSelectedServer(data.server);
      formElement.reset();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : formMode === "edit"
            ? "修改失败，请稍后再试。"
            : "发布失败，请稍后再试。",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function removeServer() {
    if (!editingServer || !managementToken || isDeleting) return;
    const confirmed = window.confirm(
      `确定删除 ${editingServer.address} 吗？这会同时移除封面和探针记录，无法撤销。`,
    );
    if (!confirmed) return;
    setIsDeleting(true);
    setSubmitError(null);
    try {
      const response = await fetch(`/api/servers/${editingServer.id}`, {
        method: "DELETE",
        headers: { authorization: `Bearer ${managementToken}` },
      });
      const data = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };
      if (!response.ok || !data.deleted) {
        throw new Error(data.error || "删除失败，请稍后再试。");
      }
      setServers((current) =>
        current.filter((item) => item.id !== editingServer.id),
      );
      setSelectedServer(null);
      closeForm();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "删除失败，请稍后再试。",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <main className="site-shell">
      <nav className="topbar" aria-label="主导航">
        <a className="wordmark" href="#top" aria-label="服呢首页">
          <span className="logo-block" aria-hidden="true">
            ?
          </span>
          <span>服呢</span>
        </a>
        <button
          className="publish-button"
          type="button"
          aria-controls="publish-dialog"
          aria-expanded={showForm}
          aria-haspopup="dialog"
          onClick={openCreateForm}
        >
          <span aria-hidden="true">＋</span>
          丢个服
        </button>
      </nav>

      <header className="hero" id="top">
        <div className="hero-poster">
          <picture>
            <img
              src="/hero-fune-share.jpg?v=3"
              width={1280}
              height={853}
              fetchPriority="high"
              decoding="async"
              alt="服呢海报：玩家在夜色方块世界中走向发出橙色问号信号的服务器探针"
            />
          </picture>
        </div>
        <div className="poster-caption" aria-hidden="true">
          <span>SERVER SIGNAL / 03</span>
          <strong>世界正在回应。</strong>
        </div>
        <h1 className="hero-title">
          Minecraft / 我的世界服务器列表
          <span>真实在线 IP，一眼就能进服。</span>
        </h1>
        <p className="hero-intro">
          不用登录，找到正在在线的 Java 服务器，查看实时人数、版本、登录方式和整合包，复制 IP 就能一起玩。
        </p>
      </header>

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <section
            className="publish-panel"
            id="publish-dialog"
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
          >
            <button
              className="modal-close"
              type="button"
              aria-label="关闭发布窗口"
              onClick={closeForm}
            >
              ×
            </button>
            <div className="form-heading">
              <div>
                <span>
                  {formMode === "create"
                    ? "NEW WORLD"
                    : formMode === "edit"
                      ? "OWNER MODE"
                      : "PASSWORD GATE"}
                </span>
                <h2 id="publish-title">
                  {formMode === "create"
                    ? "把坐标发出来"
                    : formMode === "edit"
                      ? "管理这个服"
                      : "先证明你是服主"}
                </h2>
              </div>
              <p>
                {formMode === "create"
                  ? "探针先验服，密码只用来以后修改。"
                  : formMode === "edit"
                    ? "改 IP 会重新验证服务器，保存后立即生效。"
                    : editingServer?.passwordProtected
                      ? "密码正确后才能修改或删除。"
                      : "旧服免密，正在打开管理界面。"}
              </p>
            </div>
            {formMode === "unlock" || formMode === "unlocking" ? (
              <form className="manage-unlock-form" onSubmit={submitManagementPassword}>
                <div className="manage-server-chip">
                  <span aria-hidden="true">?</span>
                  <div>
                    <strong>{editingServer?.address}</strong>
                    <small>
                      {editingServer?.passwordProtected
                        ? "受密码保护"
                        : "旧服 · 免密管理"}
                    </small>
                  </div>
                </div>
                {formMode === "unlocking" ? (
                  <p className="manage-wait" role="status">
                    正在确认管理权限…
                  </p>
                ) : managementLocked ? (
                  <div className="manage-locked" role="alert">
                    <strong>这个 IP 已被锁住</strong>
                    <p>{manageError}</p>
                    <small>24 小时后会自动恢复，换 IP 也不会影响其他玩家浏览。</small>
                  </div>
                ) : (
                  <>
                    <label className="manage-password-field">
                      <span>管理密码</span>
                      <input
                        name="managePassword"
                        type="password"
                        minLength={6}
                        maxLength={128}
                        value={managePassword}
                        onChange={(event) => setManagePassword(event.target.value)}
                        autoComplete="current-password"
                        required
                      />
                    </label>
                    {manageError && (
                      <p className="form-error" role="alert">
                        {manageError}
                        {remainingAttempts != null && remainingAttempts > 0
                          ? ` 还剩 ${remainingAttempts} 次。`
                          : ""}
                      </p>
                    )}
                    <button className="submit-button" type="submit">
                      进入管理
                    </button>
                  </>
                )}
              </form>
            ) : (
            <form
              key={`${formMode}-${editingServer?.id ?? "new"}`}
              onSubmit={submitServer}
            >
              <label className="address-field">
                <span>服务器 IP</span>
                <div className="address-input-row">
                  <input
                    name="address"
                    placeholder="mc.example.com:25565"
                    defaultValue={editingServer?.address ?? ""}
                    autoComplete="off"
                    inputMode="url"
                    onChange={() => setProbeFeedback(null)}
                    required
                  />
                  <button
                    className="smart-fill-button"
                    type="button"
                    onClick={probeAndFill}
                    disabled={isProbing}
                  >
                    <span aria-hidden="true">✦</span>
                    {isProbing ? "正在听…" : "AI 帮我填"}
                  </button>
                </div>
              </label>
              {probeFeedback && (
                <p
                  className={`probe-feedback is-${probeFeedback.kind}`}
                  role={probeFeedback.kind === "error" ? "alert" : "status"}
                  aria-live="polite"
                >
                  {probeFeedback.text}
                </p>
              )}
              <label>
                <span>服务器本体版本</span>
                <select
                  name="version"
                  defaultValue={
                    editingServer?.versionAuto
                      ? "auto"
                      : editingServer?.version ?? "auto"
                  }
                  required
                >
                  <option value="auto">自动探测</option>
                  <optgroup label="新版年号">
                    <option value="26.2">26.2（最新正式版）</option>
                    <option value="26.1.2">26.1.2</option>
                    <option value="26.1.1">26.1.1</option>
                    <option value="26.1">26.1</option>
                  </optgroup>
                  <optgroup label="常用旧版">
                    <option value="1.21.11">1.21.11</option>
                    <option value="1.21.10">1.21.10</option>
                    <option value="1.21.9">1.21.9</option>
                    <option value="1.21.8">1.21.8</option>
                    <option value="1.21.4">1.21.4</option>
                  <option value="1.21.1">1.21.1</option>
                  <option value="1.20.6">1.20.6</option>
                  <option value="1.20.1">1.20.1</option>
                  <option value="1.19.2">1.19.2</option>
                  <option value="1.18.2">1.18.2</option>
                  <option value="1.16.5">1.16.5</option>
                  <option value="1.12.2">1.12.2</option>
                  </optgroup>
                </select>
              </label>
              <fieldset className="version-compatibility">
                <legend>玩家可进入版本</legend>
                <label className="version-toggle">
                  <input
                    name="multiVersion"
                    type="checkbox"
                    checked={multiVersion}
                    onChange={(event) => setMultiVersion(event.target.checked)}
                  />
                  <span>
                    <strong>Via 多版本可进</strong>
                    <small>由服主确认兼容范围</small>
                  </span>
                </label>
                {multiVersion && (
                  <div className="version-range-fields">
                    <label>
                      <span>最低版本</span>
                      <select
                        name="minVersion"
                        value={minVersion}
                        onChange={(event) => setMinVersion(event.target.value)}
                        required
                      >
                        {COMPATIBILITY_VERSIONS.map((version) => (
                          <option value={version} key={`min-${version}`}>
                            {compatibilityVersionLabel(version)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="version-range-arrow" aria-hidden="true">
                      →
                    </span>
                    <label>
                      <span>最高版本</span>
                      <select
                        name="maxVersion"
                        value={maxVersion}
                        onChange={(event) => setMaxVersion(event.target.value)}
                        required
                      >
                        {COMPATIBILITY_VERSIONS.map((version) => (
                          <option value={version} key={`max-${version}`}>
                            {compatibilityVersionLabel(version)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </fieldset>
              <label>
                <span>服务端类型</span>
                <select
                  name="loader"
                  defaultValue={editingServer?.declaredLoader ?? "unknown"}
                  required
                >
                  <option value="unknown">不清楚</option>
                  <option value="vanilla">原版</option>
                  <option value="paper">插件端（Paper / Spigot / Purpur）</option>
                  <option value="fabric">Fabric</option>
                  <option value="forge">Forge</option>
                  <option value="neoforge">NeoForge</option>
                  <option value="quilt">Quilt</option>
                  <option value="hybrid">混合端 / 其他</option>
                </select>
              </label>
              <label>
                <span>客户端要求</span>
                <select
                  name="packMode"
                  value={packMode}
                  onChange={(event) =>
                    setPackMode(event.target.value as PackMode)
                  }
                  required
                >
                  <option value="required">必须安装整合包</option>
                  <option value="optional">整合包可选</option>
                  <option value="none">无需整合包</option>
                </select>
              </label>
              <label className="pack-link-field">
                <span>客户端整合包链接</span>
                <input
                  name="packUrl"
                  type="url"
                  defaultValue={editingServer?.packUrl ?? ""}
                  placeholder={
                    packMode === "none"
                      ? "无需填写"
                      : "Modrinth、CurseForge 或下载链接"
                  }
                  autoComplete="off"
                  inputMode="url"
                  required={packMode !== "none"}
                  disabled={packMode === "none"}
                />
              </label>
              <fieldset>
                <legend>登录方式</legend>
                <label className="radio-label">
                  <input
                    name="auth"
                    type="radio"
                    value="online"
                    defaultChecked={!editingServer || editingServer.auth === "正版"}
                  />
                  <span>正版</span>
                </label>
                <label className="radio-label">
                  <input
                    name="auth"
                    type="radio"
                    value="offline"
                    defaultChecked={editingServer?.auth === "离线"}
                  />
                  <span>离线</span>
                </label>
              </fieldset>
              <label className="note-field">
                <span>一句话</span>
                <input
                  name="note"
                  maxLength={36}
                  defaultValue={editingServer?.note ?? ""}
                  placeholder="今晚八点开荒，来了就开。"
                  autoComplete="off"
                  required
                />
              </label>
              <label className="password-field">
                <span>
                  {formMode === "create"
                    ? "管理密码"
                    : editingServer?.passwordProtected
                      ? "修改管理密码"
                      : "给旧服设置管理密码"}
                </span>
                <input
                  name={formMode === "create" ? "password" : "newPassword"}
                  type="password"
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  required={formMode === "create"}
                  placeholder={
                    formMode === "create" ? "至少 6 个字符" : "留空表示不修改"
                  }
                />
                <small>
                  {formMode === "create"
                    ? "以后修改 IP、整合包或删除时要用；本站不显示也无法找回。"
                    : "设置新密码后，下一次管理要使用新密码。"}
                </small>
              </label>
              {submitError && (
                <p className="form-error" role="alert">
                  {submitError}
                </p>
              )}
              <div className="manage-actions">
                {formMode === "edit" && (
                  <button
                    className="delete-server-button"
                    type="button"
                    disabled={isSubmitting || isDeleting}
                    onClick={() => void removeServer()}
                  >
                    {isDeleting ? "正在删除…" : "删除这个服"}
                  </button>
                )}
                <button
                  className="submit-button"
                  type="submit"
                  disabled={isSubmitting || isDeleting}
                >
                  {isSubmitting
                    ? formMode === "edit"
                      ? "正在保存…"
                      : "正在验证服务器…"
                    : formMode === "edit"
                      ? "保存修改"
                      : "丢上来"}
                </button>
              </div>
            </form>
            )}
          </section>
        </div>
      )}

      {selectedServer && (
        <div
          className="modal-backdrop probe-detail-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedServer(null);
          }}
        >
          <section
            className="probe-detail-panel"
            ref={detailsRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="probe-detail-title"
          >
            <button
              className="modal-close"
              type="button"
              aria-label="关闭探针详情"
              onClick={() => setSelectedServer(null)}
            >
              ×
            </button>
            <div className="probe-detail-heading">
              <span>PROBE 2.0</span>
              <h2 id="probe-detail-title">世界回声</h2>
              <code>{selectedServer.address}</code>
            </div>
            <div className="probe-detail-hero">
              <div>
                <strong>
                  {selectedServer.status === "online"
                    ? `${selectedServer.latencyMs ?? "—"}ms`
                    : "离线"}
                </strong>
                <span>当前延迟</span>
              </div>
              <div>
                <strong>
                  {selectedServer.availability24h == null
                    ? "—"
                    : `${selectedServer.availability24h}%`}
                </strong>
                <span>近 24 小时在线</span>
              </div>
            </div>
            <dl className="probe-detail-grid">
              <div>
                <dt>平均延迟</dt>
                <dd>
                  {selectedServer.averageLatencyMs == null
                    ? "等待样本"
                    : `${selectedServer.averageLatencyMs}ms`}
                </dd>
              </div>
              <div>
                <dt>协议编号</dt>
                <dd>{selectedServer.protocol ?? "未公开"}</dd>
              </div>
              <div>
                <dt>服务器本体版本</dt>
                <dd>{selectedServer.version}</dd>
              </div>
              <div>
                <dt>玩家可进入版本</dt>
                <dd>
                  {selectedServer.multiVersion
                    ? versionLabel(selectedServer)
                    : `仅 ${selectedServer.version}`}
                </dd>
              </div>
              <div>
                <dt>服务端类型</dt>
                <dd>
                  {LOADER_LABELS[selectedServer.loader ?? "unknown"]} · {" "}
                  {CONFIDENCE_LABELS[
                    selectedServer.loaderConfidence ?? "unknown"
                  ]}
                </dd>
              </div>
              <div>
                <dt>公开模组数</dt>
                <dd>
                  {selectedServer.modCount == null
                    ? "服务器未公开"
                    : `${selectedServer.modCount} 个`}
                </dd>
              </div>
              <div>
                <dt>寻址方式</dt>
                <dd>{selectedServer.srvUsed ? "SRV 自动寻址" : "直接连接"}</dd>
              </div>
              <div>
                <dt>探测目标</dt>
                <dd>{selectedServer.probeTarget ?? selectedServer.address}</dd>
              </div>
              <div>
                <dt>最近在线</dt>
                <dd>{formatLastOnline(selectedServer.lastOnlineAt)}</dd>
              </div>
            </dl>
            <p className="probe-sample-note">
              {selectedServer.sampleCount ?? 1} 个近 24 小时采样点
              {(selectedServer.sampleCount ?? 1) < 12 ? "，数据正在积累" : ""}。
            </p>
            <div className="probe-share-row">
              <button
                type="button"
                onClick={() => void shareServer(selectedServer)}
              >
                <span aria-hidden="true">↗</span>
                {shareResult?.id === selectedServer.id
                  ? shareResult.text
                  : "分享这个服"}
              </button>
              <a
                href={selectedServer.shareUrl ?? `/s/${selectedServer.id}`}
                aria-label={`打开 ${selectedServer.address} 的专属链接`}
              >
                专属链接 /s/{selectedServer.id.slice(0, 6)}…
              </a>
            </div>
            <div className="probe-detail-footer">
              <p className="probe-privacy-note">
                只读取服务器主动公开的信息，不模拟玩家登录。
              </p>
              <button
                className="probe-manage-link"
                type="button"
                onClick={() => openManagement(selectedServer)}
                aria-label={`服主管理 ${selectedServer.address}`}
              >
                服主管理
              </button>
            </div>
          </section>
        </div>
      )}

      <section className="server-section" aria-labelledby="server-title">
        <div className="section-heading">
          <div>
            <span className="section-kicker">LIVE WORLDS</span>
            <h2 id="server-title">现在有人</h2>
          </div>
          <span className="room-count">
            {isLoading ? "正在打开" : `${servers.length} 个房间`}
          </span>
        </div>
        <p className="section-description">
          每个房间都带服务器 IP、整合包链接和在线探测结果。
        </p>

        <div className="server-list">
          {!isLoading && servers.length === 0 && (
            <div className="empty-state">
              <span aria-hidden="true">?</span>
              <strong>{loadError ? "探针暂时没回应" : "还没有服"}</strong>
              <p>
                {loadError
                  ? "页面还在，稍后会自动重试。"
                  : "第一个把坐标发出来的人，会出现在这里。"}
              </p>
            </div>
          )}
          {servers.map((server) => (
            <article
              className="server-card"
              key={server.id}
              aria-label={`${server.address} Minecraft 服务器`}
            >
              <div className="server-cover">
                {/* Dynamic generated covers are already resized and cached at the edge. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={server.coverUrl ? "generated-cover" : undefined}
                  src={server.coverUrl ?? "/hero-fune-share.jpg?v=3"}
                  width={768}
                  height={512}
                  loading="lazy"
                  decoding="async"
                  alt={
                    server.coverUrl
                      ? `${server.address} 的专属 Minecraft 服务器封面`
                      : ""
                  }
                />
                <div className="cover-shade" aria-hidden="true" />
                {server.iconUrl && (
                  // The 64x64 server icon must stay unscaled and pixel-perfect.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="server-icon"
                    src={server.iconUrl}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    alt={`${server.address} 的服务器图标`}
                  />
                )}
                {(server.coverStatus === "queued" ||
                  server.coverStatus === "generating") && (
                  <span className="cover-progress">封面生成中</span>
                )}
                <div className="status-line">
                  <span
                    className={`status-dot ${
                      server.status === "checking"
                        ? "is-checking"
                        : server.status === "offline"
                          ? "is-offline"
                          : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {server.status === "checking"
                      ? "正在探测"
                      : server.status === "offline"
                        ? "离线"
                        : "在线"}
                  </span>
                </div>
                <strong
                  className={`player-count ${
                    server.status === "offline" ? "is-offline" : ""
                  }`}
                >
                  {server.status === "checking"
                    ? "…"
                    : server.status === "offline"
                      ? "离线"
                      : `${server.players}/${server.maxPlayers}`}
                  {server.status === "online" && <small>人</small>}
                </strong>
              </div>

              <div className="server-body">
                <div className="address-row">
                  <code>{server.address}</code>
                  <div className="address-actions">
                    <button type="button" onClick={() => copyIp(server.address)}>
                      {copiedIp === server.address ? "已复制 ✓" : "复制 IP"}
                    </button>
                    <button
                      className="quick-share-button"
                      type="button"
                      onClick={() => void shareServer(server)}
                    >
                      {shareResult?.id === server.id ? shareResult.text : "分享"}
                    </button>
                  </div>
                </div>

                <p className="server-note">{server.note}</p>

                <button
                  className="probe-summary"
                  type="button"
                  onClick={() => setSelectedServer(server)}
                  aria-label={`查看 ${server.address} 的探针详情`}
                >
                  <span>
                    <strong>
                      {server.status === "online"
                        ? `${server.latencyMs ?? "—"}ms`
                        : "离线"}
                    </strong>
                    <small>延迟</small>
                  </span>
                  <span>
                    <strong>
                      {server.availability24h == null
                        ? "—"
                        : `${server.availability24h}%`}
                    </strong>
                    <small>近 24h</small>
                  </span>
                  <span>
                    <strong>{LOADER_LABELS[server.loader ?? "unknown"]}</strong>
                    <small>
                      {CONFIDENCE_LABELS[server.loaderConfidence ?? "unknown"]}
                    </small>
                  </span>
                  <b aria-hidden="true">↗</b>
                </button>

                <div className="card-footer">
                  <span>{server.auth}</span>
                  <span
                    className={server.multiVersion ? "version-multi" : undefined}
                    title={
                      server.multiVersion
                        ? `Via 多版本可进，服务器本体为 ${server.version}`
                        : "服务器版本"
                    }
                  >
                    {server.multiVersion ? "VIA " : ""}
                    {versionLabel(server)}
                  </span>
                  {server.packMode === "none" || !server.packUrl ? (
                    <span className="pack-free">无需整合包</span>
                  ) : (
                    <a href={server.packUrl} target="_blank" rel="noreferrer">
                      {packLinkLabel(server)} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="seo-guide" aria-labelledby="seo-guide-title">
        <span className="section-kicker">ABOUT FUNE</span>
        <h2 id="seo-guide-title">找一个真的 Minecraft 服务器</h2>
        <p>
          服呢只收录能通过在线探针的 Minecraft Java 服务器。每个房间都公开服务器 IP、实时玩家人数、服务器本体版本、Via 多版本兼容范围、正版或离线模式，以及需要的整合包下载链接。
        </p>
        <div className="seo-faq">
          <details>
            <summary>服呢是什么？</summary>
            <p>
              一个免登录的 Minecraft / 我的世界服务器列表与 IP 在线探针，打开就能找服、复制地址并加入游戏。
            </p>
          </details>
          <details>
            <summary>服务器 IP 会被验证吗？</summary>
            <p>
              会。提交的地址必须通过 Minecraft Java 服务器探针，确认真实在线后才会公开展示。
            </p>
          </details>
          <details>
            <summary>离线服务器会保留多久？</summary>
            <p>
              连续离线 48 小时后自动从列表消失，避免玩家复制到长期失效的 IP。
            </p>
          </details>
          <details>
            <summary>Via 多版本可进是什么？</summary>
            <p>
              服主可以标注 ViaVersion、ViaBackwards 等插件实际支持的客户端版本范围，玩家不必只用服务器本体版本进入。
            </p>
          </details>
        </div>
      </section>

      <footer>
        <p>连续离线 48 小时，房间会自动消失。</p>
        <nav className="footer-links" aria-label="页脚链接">
          <a
            className="footer-github"
            href="https://github.com/rfdiosuao/Fune"
            target="_blank"
            rel="noreferrer"
          >
            GitHub · 开源代码 <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </footer>
    </main>
  );
}
