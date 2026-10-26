<div align="center">

<strong>简体中文</strong> · <a href="README.en.md">English</a>

<a href="https://fune.heang.top">
  <img src="public/fune-icon-512.png" alt="服呢 Fune Logo" width="132" />
</a>

# 服呢 Fune

**一个免登录、极简的 Minecraft Java 服务器分享站与在线探针。**

把 IP 丢上来，确认世界在线，马上一起玩。

[![Website](https://img.shields.io/website?url=https%3A%2F%2Ffune.heang.top&up_message=ONLINE&down_message=OFFLINE&style=flat-square&label=fune.heang.top)](https://fune.heang.top)
[![License](https://img.shields.io/github/license/rfdiosuao/Fune?style=flat-square)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/rfdiosuao/Fune?style=flat-square&logo=github)](https://github.com/rfdiosuao/Fune/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/rfdiosuao/Fune?style=flat-square)](https://github.com/rfdiosuao/Fune/issues)
[![Minecraft Java](https://img.shields.io/badge/Minecraft-Java%20Edition-62B47A?style=flat-square&logo=mojangstudios&logoColor=white)](https://www.minecraft.net/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)

[![立即找服](https://img.shields.io/badge/立即找服-打开服呢-FF5A1F?style=for-the-badge&logo=googlechrome&logoColor=white)](https://fune.heang.top)
[![提交问题](https://img.shields.io/badge/提交问题-GitHub_Issues-181717?style=for-the-badge&logo=github)](https://github.com/rfdiosuao/Fune/issues/new/choose)

[在线体验](https://fune.heang.top) · [功能特性](#-功能特性) · [快速开始](#-快速开始) · [部署说明](#-生产部署) · [参与贡献](CONTRIBUTING.md) · [加入群聊](#-加入群聊) · [赞助支持](#-赞助支持)

---

<a href="https://fune.heang.top">
  <img src="public/hero-fune-share.jpg" alt="服呢 Minecraft 服务器列表与在线 IP 探针" width="100%" />
</a>

</div>

## 为什么是服呢？

找人一起玩 Minecraft，本来不该先注册账号、填一堆资料、维护一个复杂主页。

服呢只做一件事：**让一个真实在线的服务器被看见。** 服主留下 IP、版本、登录方式、整合包和一句话；玩家打开网站，就能看到当前人数、延迟和进入方式。连续离线 48 小时的房间会自动消失，让列表尽量保持新鲜。

## ✨ 功能特性

- **零门槛发布**：不用登录，不用注册，只填真正有用的信息。
- **服主管理**：新房间用管理密码保护；验证后可修改 IP、版本、整合包和密码，也可主动删除。
- **真实在线验证**：提交前必须通过 Minecraft Java Status Ping，不收录随手乱填的地址。
- **实时探针**：展示在线人数、人数上限、延迟、协议编号、SRV 寻址与近 24 小时在线率。
- **多版本兼容**：分别展示服务器本体版本与 ViaVersion / ViaBackwards 可进入范围。
- **服务端识别**：保守判断 Vanilla、Paper、Fabric、Forge、NeoForge、Quilt 等类型，并标注可信度。
- **服务器原生图标**：读取服务器公开的 64×64 图标，显示在房间封面左下角。
- **AI 辅助填写**：从 MOTD、版本和公开信息整理一句宣传语；未配置 AI 时自动使用安全的本地回退。
- **专属封面与分享链接**：为每个房间生成封面和 `/s/{id}` 子链接，带独立 Open Graph 分享信息。
- **整合包与登录方式**：支持必装、可选、无需整合包，以及正版 / 离线模式说明。
- **自动清理**：连续离线 48 小时自动下架，不让失效 IP 长期占位。
- **安全优先**：公网地址校验、DNS / SRV 防绕过、管理密码安全摘要、三次失败按 IP 锁定、请求限流、输入限制、图片重编码与源站保护。

## 🧭 工作方式

```text
玩家浏览器
    │
    ├── 静态页面：Next.js + React + vinext
    │
    └── /api：Python 探针服务
            ├── Minecraft Java Status Ping
            ├── SQLite 房间与可用率记录
            ├── 服务器 64×64 图标重编码
            └── 可选的文本 / 图片生成接口
```

探针只读取 Minecraft 服务器主动公开的状态信息，**不会模拟玩家登录，也不会尝试绕过白名单或身份验证**。

## 🚀 快速开始

### 环境要求

- Node.js `>= 22.13.0`
- Python `>= 3.11`
- npm

### 1. 获取代码

```bash
git clone https://github.com/rfdiosuao/Fune.git
cd Fune
```

### 2. 启动前端

```bash
npm ci
npm run dev
```

前端开发服务器会输出本地访问地址。构建与测试：

```bash
npm test
npm run export:static
```

### 3. 启动探针 API

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r server/requirements.txt

export FUNE_DB_PATH="$PWD/.data/fune.db"
export FUNE_COVER_DIR="$PWD/.data/covers"
export FUNE_PUBLIC_ORIGIN="http://127.0.0.1:3000"
python server/fune_api.py
```

默认监听 `127.0.0.1:18794`。完整的同源联调可参考生产 Nginx 配置，将 `/api/`、`/covers/` 和 `/s/` 转发到探针服务。

## ⚙️ 配置

所有秘密都应放在未提交的环境文件中。仓库不会读取或提交真实 API Key。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `FUNE_HOST` | `127.0.0.1` | API 监听地址 |
| `FUNE_PORT` | `18794` | API 监听端口 |
| `FUNE_DB_PATH` | `/var/lib/fune/fune.db` | SQLite 数据库路径 |
| `FUNE_COVER_DIR` | `/var/lib/fune/covers` | 封面与服务器图标目录 |
| `FUNE_PUBLIC_ORIGIN` | `https://fune.heang.top` | 分享链接与 Open Graph 的公开地址 |
| `FUNE_PROBE_INTERVAL` | `90` | 后台重新探测间隔（秒） |
| `FUNE_MAX_DAILY_COVERS` | `60` | 24 小时内最多生成的 AI 封面数 |
| `FUNE_TEXT_API_URL` | 空 | OpenAI 兼容文本接口地址；留空则使用本地回退 |
| `FUNE_TEXT_API_KEY` | 空 | 文本接口密钥 |
| `FUNE_TEXT_MODEL` | `gpt-5.6-luna` | 文本模型名 |
| `FUNE_IMAGE_API_URL` | `http://127.0.0.1:3002/v1/images/generations` | OpenAI 兼容图片生成接口 |
| `FUNE_IMAGE_API_KEY` | 复用 `FUNE_TEXT_API_KEY` | 图片接口密钥；生产环境建议显式配置 |
| `FUNE_IMAGE_MODEL` | `gpt-image-2` | 图片模型名 |
| `FUNE_COVER_MAX_ATTEMPTS` | `6` | 临时失败时的封面生成最大尝试次数 |

## 📦 生产部署

仓库的 [`deploy/`](deploy/) 目录包含当前生产结构使用的示例：

- Nginx 静态站点、API 反向代理、缓存与安全响应头；
- systemd 探针服务与最小权限沙箱；
- Cloudflare 回源白名单；
- Certbot 证书续期依赖；
- Docker 防火墙保护示例。

部署前请替换域名、证书路径和服务器目录，并将运行时秘密放入仅服务账号可读的 `/etc/fune-api.env`。推荐流程：

```bash
npm ci
npm test
npm run export:static

python3 -m venv /opt/fune-api/venv
/opt/fune-api/venv/bin/pip install -r server/requirements.txt
```

之后将 `out/` 原子切换到 Web 根目录，将 `server/` 放入 API 发布目录，再启用 Nginx 与 `fune-api.service`。生产环境请始终保留数据库备份和可回滚的上一版本。

## 🧪 测试

```bash
# 前端构建、服务端渲染、SEO 与发布入口
npm test

# Python 探针、地址校验、图标、分享页与数据迁移
PYTHONPATH=server python -m unittest discover -s server -p 'test_*.py' -v
```

提交代码前还建议运行：

```bash
npm run lint
git diff --check
```

## 🤝 参与贡献

Bug、功能建议、文档改进和代码贡献都欢迎。开始前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)；安全问题不要公开提交 Issue，请遵循 [SECURITY.md](SECURITY.md)。

<a href="https://github.com/rfdiosuao/Fune/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=rfdiosuao/Fune" alt="服呢贡献者" />
</a>

## 💬 加入群聊

想找人联机、分享服务器，或者交流服呢的建议，欢迎加入 QQ 群 **1072757606**。

<div align="center">

<img src="public/qq-group.png" alt="服呢 QQ 群 1072757606 二维码" width="360" />

**扫码加入服呢群聊**

</div>

## 💚 赞助支持

如果服呢帮你更快找到了能一起玩的世界，欢迎请开发者喝瓶汽水。赞助不会解锁任何隐藏功能，网站仍然保持免登录、低门槛。

<div align="center">

<img src="public/sponsor-wechat.jpg" alt="微信支付赞助二维码" width="360" />

**微信扫码赞助 · 感谢每一份支持**

</div>

## 📄 许可证

本项目采用 [MIT License](LICENSE)。你可以自由使用、修改与分发，但请保留原始版权和许可证声明。

Minecraft 是 Mojang Studios 的商标。本项目是独立的社区项目，与 Mojang Studios 或 Microsoft 没有关联。

## 📈 Star History

<div align="center">

<a href="https://www.star-history.com/#rfdiosuao/Fune&type=date&legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=rfdiosuao/Fune&type=date&theme=dark&legend=top-left" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=rfdiosuao/Fune&type=date&legend=top-left" />
    <img alt="Fune Star History" src="https://api.star-history.com/svg?repos=rfdiosuao/Fune&type=date&legend=top-left" />
  </picture>
</a>

---

<sub>世界正在回应。</sub>

<sub>Made with curiosity by the Fune community.</sub>

</div>
