import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';

interface LUFSMeterProps {
  lufs: number;
  isPlaying: boolean;
}

export default function LUFSMeter({ lufs, isPlaying }: LUFSMeterProps) {
  const [displayLufs, setDisplayLufs] = useState(lufs);

  useEffect(() => {
    if (isPlaying) {
      const interval = setInterval(() => {
        const variation = (Math.random() - 0.5) * 0.5;
        setDisplayLufs(lufs + variation);
      }, 100);

      return () => clearInterval(interval);
    } else {
      setDisplayLufs(lufs);
    }
  }, [lufs, isPlaying]);

  const getQualityLevel = (value: number): { label: string; color: string } => {
    if (value >= -14) return { label: 'Excellent', color: 'oklch(0.696 0.17 162.48)' };
    if (value >= -18) return { label: 'Good', color: 'oklch(0.769 0.188 70.08)' };
    if (value >= -23) return { label: 'Fair', color: 'oklch(0.828 0.189 84.429)' };
    return { label: 'Low', color: 'oklch(0.704 0.191 22.216)' };
  };

  const quality = getQualityLevel(displayLufs);
  const percentage = Math.max(0, Math.min(100, ((displayLufs + 40) / 40) * 100));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-3xl font-bold tabular-nums">
            {displayLufs.toFixed(1)} <span className="text-lg text-muted-foreground">LUFS</span>
          </p>
          <Badge variant="outline" style={{ borderColor: quality.color, color: quality.color }}>
            {quality.label}
          </Badge>
        </div>
      </div>

      <div className="space-y-2">
        <div className="h-8 bg-muted rounded-full overflow-hidden relative">
          <div 
            className="h-full transition-all duration-200"
            style={{ 
              width: `${percentage}%`,
              background: `linear-gradient(to right, oklch(0.704 0.191 22.216), oklch(0.828 0.189 84.429), oklch(0.769 0.188 70.08), oklch(0.696 0.17 162.48))`
            }}
          />
          {isPlaying && (
            <div 
              className="absolute top-0 h-full w-1 bg-foreground/50"
              style={{ left: `${percentage}%` }}
            />
          )}
        </div>
        
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>-40 LUFS</span>
          <span>-14 LUFS</span>
        </div>
      </div>

      <div className="text-xs text-muted-foreground space-y-1">
        <p>• Streaming platforms target: -14 to -16 LUFS</p>
        <p>• Broadcast standard: -23 LUFS</p>
      </div>
    </div>
  );
}
