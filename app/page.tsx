import Link from "next/link";
import { Suspense } from "react";
import { Translator } from "@/components/Translator";
import { Wordmark } from "@/components/Wordmark";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { href: "/saved-phrases", label: "Saved", always: true },
  { href: "/speak", label: "Speak", always: true },
  { href: "/history", label: "History" },
  { href: "/about", label: "About" },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-col bg-mist dark:bg-slate-950">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-2 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`min-h-11 items-center rounded-full px-3 text-sm font-medium text-slate-700 hover:bg-highland/10 dark:text-slate-200 dark:hover:bg-white/10 ${n.always ? "inline-flex" : "hidden sm:inline-flex"}`}
            >
              {n.label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex-1 pb-16">
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-6 sm:px-6 md:pb-8 md:pt-12">
          <h1 className="font-serif text-[2rem] font-semibold leading-[1.1] tracking-tight text-highland md:text-6xl dark:text-slate-50">
            Say it in Gĩkũyũ.
          </h1>
          <p className="mt-3 max-w-xl text-base text-slate-600 md:text-lg dark:text-slate-300">
            English or Kiswahili in, Gĩkũyũ out, as you type. Press Listen to hear it.
          </p>
        </div>
        <Suspense>
          <Translator initialText={q ?? ""} />
        </Suspense>
        <p className="mx-auto mt-10 max-w-6xl px-4 text-sm text-slate-600 sm:px-6 dark:text-slate-300">
          Need a video or a YouTube link translated?{" "}
          <Link href="/translate" className="font-semibold text-highland underline underline-offset-4 hover:text-murram dark:text-slate-50">
            Open the video translator
          </Link>
          .
        </p>
      </main>

      <footer className="border-t border-highland/10 py-6 text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-1 px-4 sm:px-6">
          <span>© {new Date().getFullYear()} Gĩkũyũ Translator</span>
          <Link href="/privacy" className="min-h-6 hover:text-highland dark:hover:text-white">Privacy</Link>
          <Link href="/terms" className="min-h-6 hover:text-highland dark:hover:text-white">Terms</Link>
          <Link href="/support" className="min-h-6 hover:text-highland dark:hover:text-white">Support</Link>
        </div>
      </footer>
    </div>
  );
}
