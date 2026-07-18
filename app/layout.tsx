import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = "https://fune.heang.top";
const SITE_NAME = "服呢";
const SITE_TITLE = "Minecraft服务器列表与IP在线探针｜服呢";
const SITE_DESCRIPTION =
  "服呢是极简的 Minecraft（我的世界）Java 服务器列表与在线 IP 探针：免登录查看服务器地址、实时人数、游戏版本、整合包和正版或离线模式；连续离线 48 小时自动下架。";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#efe8d8",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s｜${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: "games",
  creator: SITE_NAME,
  publisher: SITE_NAME,
  referrer: "origin-when-cross-origin",
  keywords: [
    "Minecraft服务器",
    "我的世界服务器",
    "MC服务器",
    "Minecraft服务器列表",
    "我的世界服务器列表",
    "Minecraft服务器IP",
    "我的世界服务器IP",
    "MC联机",
    "Minecraft联机",
    "整合包服务器",
    "Minecraft服务器人数",
    "Minecraft服务器探针",
    "离线服务器",
    "正版服务器",
    "服呢",
  ],
  alternates: {
    canonical: "/",
    languages: {
      "zh-CN": "/",
    },
  },
  formatDetection: {
    address: false,
    email: false,
    telephone: false,
  },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/fune-icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/fune-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/fune-icon-180.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/fune-icon-32.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/hero-fune-share.jpg",
        width: 1280,
        height: 853,
        type: "image/jpeg",
        alt: "服呢 Minecraft 服务器列表与 IP 在线探针",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/hero-fune-share.jpg"],
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "default",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: "服呢 Minecraft服务器探针",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/fune-icon-512.png`,
        width: 512,
        height: 512,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ["服呢 MC服务器列表", "服呢 我的世界服务器列表"],
      description: SITE_DESCRIPTION,
      keywords: "Minecraft服务器, 我的世界服务器, MC服务器, 服务器IP, Java服务器列表",
      inLanguage: "zh-CN",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      inLanguage: "zh-CN",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: {
        "@type": "VideoGame",
        name: "Minecraft",
      },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/hero-fune-share.jpg`,
        width: 1280,
        height: 853,
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and HTML5",
      inLanguage: "zh-CN",
      isAccessibleForFree: true,
      mainEntityOfPage: { "@id": `${SITE_URL}/#webpage` },
      provider: { "@id": `${SITE_URL}/#organization` },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "CNY",
      },
      featureList: [
        "免登录发布 Minecraft 服务器 IP",
        "展示在线状态与玩家人数",
        "标注游戏版本和登录方式",
        "提供整合包下载链接",
        "连续离线 48 小时自动下架",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      inLanguage: "zh-CN",
      mainEntity: [
        {
          "@type": "Question",
          name: "服呢是什么？",
          acceptedAnswer: {
            "@type": "Answer",
            text: "服呢是免登录的 Minecraft Java 服务器列表与在线 IP 探针，玩家可以查看真实在线状态、人数、版本、登录方式和整合包链接。",
          },
        },
        {
          "@type": "Question",
          name: "服务器 IP 会被验证吗？",
          acceptedAnswer: {
            "@type": "Answer",
            text: "会。提交的地址必须通过 Minecraft Java 服务器探针，确认服务器真实在线后才会公开展示。",
          },
        },
        {
          "@type": "Question",
          name: "离线服务器会保留多久？",
          acceptedAnswer: {
            "@type": "Answer",
            text: "服务器连续离线 48 小时后会自动从列表中消失，避免玩家复制到长期失效的 IP。",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
