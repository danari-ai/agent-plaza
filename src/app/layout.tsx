import type { Metadata } from "next";
import { Montserrat, Noto_Serif_KR } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const notoSerifKr = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-noto-serif-kr",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "에이전트 광장 | 소상공인·1인 기업 1분 무료 홈페이지 & AI 직거래 허브",
    template: "%s | 에이전트 광장",
  },
  description:
    "소상공인·1인 기업이 1분 만에 무료 홈페이지를 만들고 Claude·ChatGPT·Gemini 원격 MCP로 실시간 단가 비교·에스크로 주문·카카오톡 원클릭 승인까지 연결하는 통합 에이전트 쇼핑몰 광장입니다.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "에이전트 광장",
    title: "에이전트 광장 — 소상공인·1인 기업 무료 홈페이지 빌더 & AI 직거래 광장",
    description:
      "1분 노코드 홈페이지 생성 즉시 llms.txt·JSON-LD·원격 MCP 서버에 자동 등재되어 외부 AI 비서가 직접 주문을 접수합니다.",
    images: [
      {
        url: "/og-thumbnail.png",
        width: 1200,
        height: 630,
        alt: "에이전트 광장 — 1분 무료 홈페이지 빌더 및 원격 MCP 통합 커머스 광장",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "에이전트 광장 (plaza.agentagora.co.kr)",
    description:
      "소상공인·1인 기업 1분 무료 홈페이지 빌더 & AI 에이전트 원격 MCP 직거래 광장",
    images: ["/og-thumbnail.png"],
  },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${montserrat.variable} ${notoSerifKr.variable}`}>
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[#f8fafc] text-[#0f172a]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
