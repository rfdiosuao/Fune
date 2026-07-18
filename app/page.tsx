"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Server = {
  id: string;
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
  players: number;
  maxPlayers: number;
  status: "online" | "offline" | "checking";
  coverUrl: string | null;
  iconUrl?: string | null;
  coverStatus: "queued" | "generating" | "ready" | "failed";
};

type PackMode = "none" | "required" | "optional";
type Loader = NonNullable<Server["loader"]>;

type ProbeSuggestion = {
  address: string;
  version: string;
  reportedVersion: string;
  loader: Loader;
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
  const [showForm, setShowForm] = useState(false);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const [packMode, setPackMode] = useState<PackMode>("required");
  const [isProbing, setIsProbing] = useState(false);
  const [probeFeedback, setProbeFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const modalRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;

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
    const addressInput = modalRef.current?.querySelector<HTMLInputElement>(
      'input[name="address"]',
    );

    document.body.classList.add("modal-open");
    window.requestAnimationFrame(() => addressInput?.focus());

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShowForm(false);
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, [showForm]);

  function copyIp(address: string) {
    navigator.clipboard.writeText(address);
    setCopiedIp(address);
    window.setTimeout(() => setCopiedIp(null), 1600);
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

      const loaderLabel =
        data.probe.loader === "unknown"
          ? "端类型需确认"
          : LOADER_LABELS[data.probe.loader];
      setProbeFeedback({
        kind: "success",
        text: `探到了 · ${data.probe.reportedVersion} · ${loaderLabel} · ${data.probe.players}/${data.probe.maxPlayers} 人${
          data.probe.hasIcon ? " · 带图标" : ""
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
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/servers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address: String(form.get("address")),
          packUrl: String(form.get("packUrl")),
          packMode: String(form.get("packMode") ?? "required"),
          loader: String(form.get("loader") ?? "unknown"),
          auth: form.get("auth") === "offline" ? "offline" : "online",
          note: String(form.get("note")),
          version: String(form.get("version") ?? "auto"),
        }),
      });
      const data = (await response.json()) as {
        server?: Server;
        error?: string;
      };
      if (!response.ok || !data.server) {
        throw new Error(data.error || "发布失败，请稍后再试。");
      }

      setServers((current) => [
        data.server!,
        ...current.filter((item) => item.id !== data.server!.id),
      ]);
      setShowForm(false);
      setPackMode("required");
      formElement.reset();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "发布失败，请稍后再试。",
      );
    } finally {
      setIsSubmitting(false);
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
          onClick={() => {
            setProbeFeedback(null);
            setShowForm(true);
          }}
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
            if (event.target === event.currentTarget) setShowForm(false);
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
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <div className="form-heading">
              <div>
                <span>NEW WORLD</span>
                <h2 id="publish-title">把门打开</h2>
              </div>
              <p>只填 IP，也能先让探针帮你。</p>
            </div>
            <form onSubmit={submitServer}>
              <label className="address-field">
                <span>服务器 IP</span>
                <div className="address-input-row">
                  <input
                    name="address"
                    placeholder="mc.example.com:25565"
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
                <span>游戏版本</span>
                <select name="version" defaultValue="auto" required>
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
              <label>
                <span>服务端类型</span>
                <select name="loader" defaultValue="unknown" required>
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
                    defaultChecked
                  />
                  <span>正版</span>
                </label>
                <label className="radio-label">
                  <input name="auth" type="radio" value="offline" />
                  <span>离线</span>
                </label>
              </fieldset>
              <label className="note-field">
                <span>一句话</span>
                <input
                  name="note"
                  maxLength={36}
                  placeholder="今晚八点开荒，来了就开。"
                  autoComplete="off"
                  required
                />
              </label>
              {submitError && (
                <p className="form-error" role="alert">
                  {submitError}
                </p>
              )}
              <button
                className="submit-button"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "正在验证服务器…" : "丢上来"}
              </button>
            </form>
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
            {isLoading ? "探测中" : `${servers.length} 个房间`}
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
                  : "第一个把门打开的人，会出现在这里。"}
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
                  <button type="button" onClick={() => copyIp(server.address)}>
                    {copiedIp === server.address ? "IP 已进背包 ✓" : "复制 IP"}
                  </button>
                </div>

                <p className="server-note">{server.note}</p>

                <div className="card-footer">
                  <span>{server.auth}</span>
                  <span>{server.version}</span>
                  <span>{LOADER_LABELS[server.loader ?? "unknown"]}</span>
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
          服呢只收录能通过在线探针的 Minecraft Java 服务器。每个房间都公开服务器 IP、实时玩家人数、游戏版本、正版或离线模式，以及需要的整合包下载链接。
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
        </div>
      </section>

      <footer>
        <p>连续离线 48 小时，房间会自动消失。</p>
        <a href="/sitemap.xml">站点地图</a>
      </footer>
    </main>
  );
}
