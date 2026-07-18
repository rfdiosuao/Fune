"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Server = {
  id: number;
  address: string;
  packUrl: string;
  auth: "正版" | "离线";
  note: string;
  version: string;
  players: number;
  maxPlayers: number;
  status: "online" | "checking";
  coverPosition: string;
};

const starterServers: Server[] = [
  {
    id: 1,
    address: "mc.happycraft.cn",
    packUrl: "https://example.com/modpack",
    auth: "正版",
    note: "今晚八点开荒，来了就开。",
    version: "1.20.1",
    players: 7,
    maxPlayers: 20,
    status: "online",
    coverPosition: "10% 88%",
  },
  {
    id: 2,
    address: "play.cube.fun:25566",
    packUrl: "https://example.com/create",
    auth: "离线",
    note: "轻量机械生存，不肝，慢慢玩。",
    version: "1.21.1",
    players: 3,
    maxPlayers: 12,
    status: "online",
    coverPosition: "66% 82%",
  },
  {
    id: 3,
    address: "vanilla.moon.cc",
    packUrl: "https://example.com/vanilla-plus",
    auth: "正版",
    note: "原版加一点点优化，缺两个长期玩家。",
    version: "1.20.6",
    players: 1,
    maxPlayers: 10,
    status: "online",
    coverPosition: "88% 38%",
  },
];

export default function Home() {
  const [servers, setServers] = useState(starterServers);
  const [showForm, setShowForm] = useState(false);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const modalRef = useRef<HTMLElement>(null);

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

  function submitServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = Date.now();
    const selectedVersion = String(form.get("version") ?? "auto");
    const server: Server = {
      id,
      address: String(form.get("address")),
      packUrl: String(form.get("packUrl")),
      auth: form.get("auth") === "offline" ? "离线" : "正版",
      note: String(form.get("note")),
      version: selectedVersion === "auto" ? "探测中" : selectedVersion,
      players: 0,
      maxPlayers: 0,
      status: "checking",
      coverPosition: "68% 66%",
    };

    setServers((current) => [server, ...current]);
    setShowForm(false);
    event.currentTarget.reset();

    window.setTimeout(() => {
      setServers((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "online",
                version: item.version === "探测中" ? "1.20.1" : item.version,
                players: 1,
                maxPlayers: 20,
              }
            : item,
        ),
      );
    }, 1400);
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
          onClick={() => setShowForm(true)}
        >
          <span aria-hidden="true">＋</span>
          丢个服
        </button>
      </nav>

      <header className="hero" id="top">
        <div className="hero-poster">
          <picture>
            <source
              type="image/avif"
              srcSet="/hero-fune-768.avif 768w, /hero-fune-1280.avif 1280w"
              sizes="(max-width: 640px) calc(100vw - 28px), 1120px"
            />
            <img
              src="/hero-fune-share.jpg"
              width={1280}
              height={853}
              fetchPriority="high"
              decoding="async"
              alt="服呢海报：玩家在夜色方块世界中走向发出橙色问号信号的服务器探针"
            />
          </picture>
          <h1 className="sr-only">
            服呢 Minecraft 服务器列表与 IP 在线探针
          </h1>
        </div>
        <div className="poster-caption" aria-hidden="true">
          <span>SERVER SIGNAL / 03</span>
          <strong>世界正在回应。</strong>
        </div>
        <p className="hero-intro">
          不用登录，找到正在在线的 Minecraft 服务器，查看人数、版本和登录方式，复制 IP 就能一起玩。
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
              <p>不用登录，五样就够。</p>
            </div>
            <form onSubmit={submitServer}>
              <label>
                <span>服务器 IP</span>
                <input
                  name="address"
                  placeholder="mc.example.com:25565"
                  autoComplete="off"
                  inputMode="url"
                  required
                />
              </label>
              <label>
                <span>整合包链接</span>
                <input
                  name="packUrl"
                  type="url"
                  placeholder="https://..."
                  autoComplete="off"
                  inputMode="url"
                  required
                />
              </label>
              <label>
                <span>游戏版本</span>
                <select name="version" defaultValue="auto" required>
                  <option value="auto">自动探测</option>
                  <option value="1.21.1">1.21.1</option>
                  <option value="1.20.6">1.20.6</option>
                  <option value="1.20.1">1.20.1</option>
                  <option value="1.19.2">1.19.2</option>
                  <option value="1.18.2">1.18.2</option>
                  <option value="1.16.5">1.16.5</option>
                  <option value="1.12.2">1.12.2</option>
                </select>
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
              <button className="submit-button" type="submit">
                丢上来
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
          <span className="room-count">{servers.length} 个房间</span>
        </div>
        <p className="section-description">
          每个房间都带服务器 IP、整合包链接和在线探测结果。
        </p>

        <div className="server-list">
          {servers.map((server) => (
            <article
              className="server-card"
              key={server.id}
              aria-label={`${server.address} Minecraft 服务器`}
            >
              <div className="server-cover">
                <img
                  src="/hero-fune-768.avif"
                  width={768}
                  height={512}
                  loading="lazy"
                  decoding="async"
                  alt=""
                  style={{ objectPosition: server.coverPosition }}
                />
                <div className="cover-shade" aria-hidden="true" />
                <div className="status-line">
                  <span
                    className={`status-dot ${
                      server.status === "checking" ? "is-checking" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {server.status === "checking" ? "正在探测" : "在线"}
                  </span>
                </div>
                <strong className="player-count">
                  {server.status === "checking"
                    ? "…"
                    : `${server.players}/${server.maxPlayers}`}
                  <small>人</small>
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
                  <a href={server.packUrl} target="_blank" rel="noreferrer">
                    整合包 <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <p>连续离线 48 小时，房间会自动消失。</p>
        <a href="/sitemap.xml">站点地图</a>
      </footer>
    </main>
  );
}
