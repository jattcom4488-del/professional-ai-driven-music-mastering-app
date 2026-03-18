import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card/30 backdrop-blur-sm mt-auto">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center space-y-3">
          <p className="text-sm text-muted-foreground italic">
            Every Beat, Every Note: Mastered with Love.
          </p>
          <p className="text-xs text-muted-foreground">
            © 2025. Built with{' '}
            <Heart className="inline w-3 h-3 text-primary fill-primary" />{' '}
            using{' '}
            <a 
              href="https://caffeine.ai" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
