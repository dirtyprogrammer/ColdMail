import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "ColdMail — AI-Powered Email Outreach Workspace",
    template: "%s · ColdMail",
  },
  description:
    "Organize leads, generate personalized AI outreach drafts, manage campaigns, and build multi-step follow-up sequences in one workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F5F7F5] text-[#14241E]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
