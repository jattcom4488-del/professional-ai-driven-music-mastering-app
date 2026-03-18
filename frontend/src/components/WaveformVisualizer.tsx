import { useEffect, useRef } from 'react';

interface WaveformVisualizerProps {
  originalData: Float32Array;
  processedData: Float32Array;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  currentVersion: 'original' | 'enhanced';
}

export default function WaveformVisualizer({
  originalData,
  processedData,
  currentTime,
  duration,
  isPlaying,
  currentVersion
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const halfHeight = height / 2;

    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = 'oklch(0.205 0 0)';
    ctx.fillRect(0, 0, width, height);

    // Center line
    ctx.strokeStyle = 'oklch(0.269 0 0)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, halfHeight);
    ctx.lineTo(width, halfHeight);
    ctx.stroke();

    // Draw original waveform (top half)
    const originalOpacity = currentVersion === 'original' ? 1 : 0.5;
    ctx.strokeStyle = `oklch(0.556 0 0 / ${originalOpacity})`;
    ctx.lineWidth = currentVersion === 'original' ? 1.5 : 1;
    ctx.beginPath();
    
    const originalStep = Math.ceil(originalData.length / width);
    for (let i = 0; i < width; i++) {
      const index = i * originalStep;
      const value = originalData[index] || 0;
      const y = halfHeight - (value * halfHeight * 0.8);
      
      if (i === 0) {
        ctx.moveTo(i, y);
      } else {
        ctx.lineTo(i, y);
      }
    }
    ctx.stroke();

    // Draw processed waveform (bottom half)
    const enhancedOpacity = currentVersion === 'enhanced' ? 1 : 0.5;
    ctx.strokeStyle = `oklch(0.488 0.243 264.376 / ${enhancedOpacity})`;
    ctx.lineWidth = currentVersion === 'enhanced' ? 1.5 : 1;
    ctx.beginPath();
    
    const processedStep = Math.ceil(processedData.length / width);
    for (let i = 0; i < width; i++) {
      const index = i * processedStep;
      const value = processedData[index] || 0;
      const y = halfHeight + (value * halfHeight * 0.8);
      
      if (i === 0) {
        ctx.moveTo(i, y);
      } else {
        ctx.lineTo(i, y);
      }
    }
    ctx.stroke();

    // Progress indicator
    if (duration > 0) {
      const progressX = (currentTime / duration) * width;
      ctx.strokeStyle = 'oklch(0.922 0 0)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(progressX, 0);
      ctx.lineTo(progressX, height);
      ctx.stroke();
    }

    // Labels with highlighting for active version
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    
    // Original label
    ctx.fillStyle = currentVersion === 'original' ? 'oklch(0.922 0 0)' : 'oklch(0.708 0 0)';
    ctx.fillText('Original', 8, 16);
    
    // Enhanced label
    ctx.fillStyle = currentVersion === 'enhanced' ? 'oklch(0.488 0.243 264.376)' : 'oklch(0.708 0 0)';
    ctx.fillText('Enhanced', 8, height - 8);

  }, [originalData, processedData, currentTime, duration, isPlaying, currentVersion]);

  return (
    <div className="relative w-full h-64 rounded-lg overflow-hidden border border-border">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block' }}
      />
    </div>
  );
}
