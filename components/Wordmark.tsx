import Link from "next/link";

/** Gĩkũyũ with the two diacritic letters picked out: the language's own marks are the logo. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex min-h-11 items-center gap-2 font-serif text-xl font-semibold tracking-tight text-highland dark:text-slate-50 ${className}`}
      aria-label="Gĩkũyũ Translator, home"
    >
      <span>
        G<span className="text-murram dark:text-[#e8683f]">ĩ</span>k
        <span className="text-murram dark:text-[#e8683f]">ũ</span>y
        <span className="text-murram dark:text-[#e8683f]">ũ</span>
      </span>
      <span className="font-sans text-sm font-medium text-slate-500 dark:text-slate-400">Translator</span>
    </Link>
  );
}
