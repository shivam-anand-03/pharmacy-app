import "@/styles/globals.css";
import { type Metadata } from "next";

import { TRPCReactProvider } from "@/trpc/react";
import { appfonts } from "@/fonts";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { AppSidebar } from "@/components/global/app-sidebar";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "HPLC AI — Intelligence Platform",
  description:
    "AI-powered HPLC method development platform. Automates column selection, retention time prediction, and method generation for analytical scientists.",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", geist.variable)}>
      <body className={appfonts}>
        <TRPCReactProvider>
          {/* <AppSidebar /> */}
          <div className="flex min-h-screen w-full flex-col bg-background ">
            <main>{children}</main>
          </div>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
