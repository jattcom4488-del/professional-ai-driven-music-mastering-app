import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import type { AudioFile, ProcessedAudio, MasteringModelType, MasteringControls } from '../types/audio';
import { processAudio } from '../lib/audioProcessor';

interface ProcessingSectionProps {
  audioFile: AudioFile;
  selectedModel: MasteringModelType;
  referenceFile: File | null;
  masteringControls: MasteringControls;
  onProcessComplete: (processed: ProcessedAudio) => void;
  onCancel: () => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export default function ProcessingSection({
  audioFile,
  selectedModel,
  referenceFile,
  masteringControls,
  onProcessComplete,
  onCancel,
  isProcessing,
  setIsProcessing
}: ProcessingSectionProps) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('Initializing...');

  useEffect(() => {
    let cancelled = false;

    const process = async () => {
      setIsProcessing(true);
      setProgress(0);
      
      try {
        setStage('Analyzing audio...');
        setProgress(20);
        await new Promise(resolve => setTimeout(resolve, 500));

        if (cancelled) return;

        setStage('Applying compression...');
        setProgress(40);
        await new Promise(resolve => setTimeout(resolve, 300));

        if (cancelled) return;

        setStage('Adjusting EQ...');
        setProgress(60);
        await new Promise(resolve => setTimeout(resolve, 300));

        if (cancelled) return;

        setStage('Enhancing stereo width...');
        setProgress(80);
        
        const processed = await processAudio(audioFile, selectedModel, referenceFile, masteringControls);
        
        if (cancelled) return;

        setStage('Finalizing...');
        setProgress(100);
        await new Promise(resolve => setTimeout(resolve, 300));

        onProcessComplete(processed);
        toast.success('Audio mastering complete!');
      } catch (error) {
        console.error('Processing error:', error);
        toast.error('Failed to process audio. Please try again.');
        onCancel();
      }
    };

    process();

    return () => {
      cancelled = true;
    };
  }, [audioFile, selectedModel, referenceFile, masteringControls, onProcessComplete, onCancel, setIsProcessing]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Processing Your Audio
          </CardTitle>
          <CardDescription>
            Applying AI-driven mastering techniques to enhance your audio
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{stage}</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="p-4 rounded-lg bg-muted/50 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="font-medium">File:</span>
              <span className="text-muted-foreground">{audioFile.file.name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Model:</span>
              <span className="text-muted-foreground">
                {selectedModel === 'default' ? 'AudioREM Default' : 
                 selectedModel === 'shwmjc' ? 'AudioREM SHWMJC' : 
                 'Custom Reference'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Duration:</span>
              <span className="text-muted-foreground">
                {Math.floor(audioFile.duration / 60)}:{String(Math.floor(audioFile.duration % 60)).padStart(2, '0')}
              </span>
            </div>
          </div>

          <Button 
            variant="outline" 
            onClick={onCancel}
            disabled={isProcessing}
            className="w-full"
          >
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
