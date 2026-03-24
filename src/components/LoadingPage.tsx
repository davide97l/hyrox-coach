import { Loader2 } from 'lucide-react';

export function LoadingPage() {
  return (
    <div className="fixed inset-0 bg-background overflow-hidden overscroll-none touch-none flex flex-col items-center justify-center gap-8">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/5 blur-[120px] rounded-full" />
      </div>

      <img
        src="/hyxpert_logo.jpeg"
        alt="HyXpert"
        className="relative z-10 w-32 h-32 rounded-3xl object-cover shadow-2xl"
      />

      <Loader2 className="relative z-10 w-7 h-7 animate-spin text-primary" />
    </div>
  );
}
