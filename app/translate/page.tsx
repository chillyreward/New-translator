"use client";

import { Sidebar } from "@/components/Sidebar";
import { Navbar } from "@/components/Navbar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { TranslationCard } from "@/components/TranslationCard";
import { VoiceBubble } from "@/components/VoiceBubble";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function TranslateContent() {
  const searchParams = useSearchParams();
  const initialText = searchParams.get("q") ?? "";

  return (
    <div className="min-h-screen flex bg-white dark:bg-slate-950 transition-colors overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen relative overflow-hidden">
        <div className="hidden md:block"><Navbar /></div>
        <MobileHeader />
        <div className="flex-1 overflow-auto p-4 md:p-8 flex flex-col justify-start md:pt-14 relative z-10 pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto w-full min-w-0">
            <h1 className="mb-6 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white md:text-4xl">Translate to Gĩkũyũ</h1>
            <TranslationCard initialText={initialText} />
          </div>
        </div>
      </main>
      <MobileBottomNav />
      <VoiceBubble />
    </div>
  );
}

export default function TranslatePage() {
  return (
    <Suspense>
      <TranslateContent />
    </Suspense>
  );
}
