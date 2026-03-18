import { Music2 } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Music2 className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">AudioREM Mastering</h1>
            <p className="text-xs text-muted-foreground">Professional AI-Driven Audio Enhancement</p>
          </div>
        </div>
      </div>
    </header>
  );
}
