import Image from "next/image";

export default function NavbarSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-[#070b18]/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <Image
            src="/qcu-logo.png"
            alt="Quezon City University logo"
            width={36}
            height={36}
            className="size-9 rounded-full object-contain"
          />
          <span className="hidden sm:block">
            <span className="block text-sm leading-tight font-semibold tracking-tight text-slate-900 dark:text-white">
              QCUMPS
            </span>
            <span className="block text-[9px] leading-tight tracking-[0.16em] text-slate-400 uppercase">
              QCU Multi-Purpose System
            </span>
          </span>
        </div>
        <div className="ml-auto h-8 w-36 animate-pulse rounded-full bg-slate-200/80 dark:bg-white/10" />
      </div>
    </header>
  );
}
