"use client";

import { FormEvent, useState } from "react";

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
    coverPosition: "12% 68%",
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
    coverPosition: "52% 42%",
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
    coverPosition: "88% 54%",
  },
];

export default function Home() {
  const [servers, setServers] = useState(starterServers);
  const [showForm, setShowForm] = useState(false);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);

  function copyIp(address: string) {
    navigator.clipboard.writeText(address);
    setCopiedIp(address);
    window.setTimeout(() => setCopiedIp(null), 1600);
  }

  function submitServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const id = Date.now();
    const server: Server = {
      id,
      address: String(form.get("address")),
      packUrl: String(form.get("packUrl")),
      auth: form.get("auth") === "offline" ? "离线" : "正版",
      note: String(form.get("note")),
      version: "探测中",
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
                version: "1.20.1",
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
          aria-expanded={showForm}
          onClick={() => setShowForm((current) => !current)}
        >
          {showForm ? "收起" : "丢个服"}
        </button>
      </nav>

      <header className="hero" id="top">
        <div className="hero-poster">
          <img
            src="/hero-minecraft-v2.png"
            alt="夜色方块世界中，玩家走向亮着灯和篝火的营地"
          />
          <div className="poster-shade" aria-hidden="true" />
          <div className="poster-meta">
            <span className="live-chip">
              <span className="status-dot" aria-hidden="true" />
              有人在线
            </span>
            <span className="seed-label">SEED: FUNE-0718</span>
          </div>
          <div className="hero-copy">
            <p className="eyebrow">一个 Minecraft 服务器小广场</p>
            <h1>
              今晚，
              <br />
              <span>服呢？</span>
            </h1>
            <p className="tagline">找个服，一起玩。</p>
          </div>
          <div className="poster-stamp" aria-hidden="true">
            <span>JOIN</span>
            <strong>→</strong>
          </div>
        </div>
      </header>

      {showForm && (
        <section className="publish-panel" aria-label="发布服务器">
          <div className="form-heading">
            <div>
              <span>NEW WORLD</span>
              <h2>把门打开</h2>
            </div>
            <p>不用登录，四样就够。</p>
          </div>
          <form onSubmit={submitServer}>
            <label>
              <span>服务器 IP</span>
              <input
                name="address"
                placeholder="mc.example.com:25565"
                autoComplete="off"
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
                required
              />
            </label>
            <fieldset>
              <legend>登录方式</legend>
              <label className="radio-label">
                <input name="auth" type="radio" value="online" defaultChecked />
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
      )}

      <section className="server-section" aria-labelledby="server-title">
        <div className="section-heading">
          <div>
            <span className="section-kicker">LIVE WORLDS</span>
            <h2 id="server-title">现在有人</h2>
          </div>
          <span className="room-count">{servers.length} 个房间</span>
        </div>

        <div className="server-list">
          {servers.map((server) => (
            <article className="server-card" key={server.id}>
              <div className="server-cover">
                <img
                  src="/hero-minecraft-v2.png"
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

      <footer>连续离线 48 小时，房间会自动消失。</footer>
    </main>
  );
}
