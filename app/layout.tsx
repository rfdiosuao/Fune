import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host?.startsWith("localhost") ? "http" : "https");
  const origin = host
    ? `${protocol}://${host}`
    : "https://fune-mc.bushy-koi-9345.chatgpt.site";
  const posterUrl = `${origin}/hero-fune-share.jpg`;

  return {
    title: "服呢 — 找个服，一起玩",
    description: "极简的 Minecraft 服务器房间广场。",
    openGraph: {
      title: "服呢？",
      description: "找个服，一起玩。",
      images: [
        {
          url: posterUrl,
          width: 1280,
          height: 853,
          alt: "服呢服务器探针海报",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "服呢？",
      description: "找个服，一起玩。",
      images: [posterUrl],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
