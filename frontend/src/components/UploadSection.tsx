import { useState, useCallback } from 'react';
import { Upload, Music, FileAudio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import type { AudioFile, MasteringModelType } from '../types/audio';

interface UploadSectionProps {
  onFileSelect: (file: AudioFile) => void;
  selectedModel: MasteringModelType;
  onModelChange: (model: MasteringModelType) => void;
  referenceFile: File | null;
  onReferenceFileChange: (file: File | null) => void;
}

export default function UploadSection({ 
  onFileSelect, 
  selectedModel, 
  onModelChange,
  referenceFile,
  onReferenceFileChange
}: UploadSectionProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const processAudioFile = async (file: File): Promise<AudioFile> => {
    const audioContext = new AudioContext();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = await audioContext.decodeAudioData(arrayBuffer);
    const url = URL.createObjectURL(file);

    return {
      file,
      url,
      buffer,
      duration: buffer.duration
    };
  };

  const handleFileSelect = useCallback(async (file: File) => {
    if (!file.type.startsWith('audio/')) {
      toast.error('Please select a valid audio file (MP3 or WAV)');
      return;
    }

    setIsLoading(true);
    try {
      const audioFile = await processAudioFile(file);
      onFileSelect(audioFile);
      toast.success('Audio file loaded successfully!');
    } catch (error) {
      toast.error('Failed to load audio file. Please try again.');
      console.error('Error processing audio:', error);
    } finally {
      setIsLoading(false);
    }
  }, [onFileSelect]);

  const handleReferenceSelect = useCallback(async (file: File) => {
    if (!file.type.startsWith('audio/')) {
      toast.error('Please select a valid audio file (MP3 or WAV)');
      return;
    }
    onReferenceFileChange(file);
    toast.success('Reference track loaded!');
  }, [onReferenceFileChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/20 via-accent/10 to-background border border-primary/20">
        <div className="absolute inset-0 bg-[url('/assets/generated/studio-hero.dim_800x600.jpg')] bg-cover bg-center opacity-10" />
        <div className="relative px-8 py-12 text-center space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
            Sound Your Best Everywhere
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            No matter where your audience is, ensure your sound stands out on all channels.
          </p>
        </div>
      </div>

      {/* Model Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Mastering Model</CardTitle>
          <CardDescription>
            Choose the AI model that best fits your audio enhancement needs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={selectedModel} onValueChange={(value) => onModelChange(value as MasteringModelType)}>
            <div className="space-y-3">
              <div className="flex items-start space-x-3 p-4 rounded-lg border border-border hover:border-primary/50 transition-colors">
                <RadioGroupItem value="default" id="default" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="default" className="cursor-pointer font-medium">
                    AudioREM Default
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Low dynamic range, low energy processing. Perfect for podcasts and spoken word.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-4 rounded-lg border border-border hover:border-primary/50 transition-colors">
                <RadioGroupItem value="shwmjc" id="shwmjc" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="shwmjc" className="cursor-pointer font-medium">
                    AudioREM SHWMJC
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Mid dynamic range, higher energy processing. Ideal for music and energetic content.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-4 rounded-lg border border-border hover:border-primary/50 transition-colors">
                <RadioGroupItem value="custom" id="custom" className="mt-1" />
                <div className="flex-1 space-y-3">
                  <div>
                    <Label htmlFor="custom" className="cursor-pointer font-medium">
                      Custom Reference Upload
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Upload a reference track to guide the enhancement process.
                    </p>
                  </div>
                  {selectedModel === 'custom' && (
                    <div>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => e.target.files?.[0] && handleReferenceSelect(e.target.files[0])}
                        className="hidden"
                        id="reference-upload"
                      />
                      <Label htmlFor="reference-upload">
                        <Button variant="outline" size="sm" asChild>
                          <span>
                            <FileAudio className="w-4 h-4 mr-2" />
                            {referenceFile ? referenceFile.name : 'Upload Reference Track'}
                          </span>
                        </Button>
                      </Label>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle>Upload Your Audio</CardTitle>
          <CardDescription>
            Drag and drop your audio file or click to browse (MP3 or WAV)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`
              relative border-2 border-dashed rounded-lg p-12 text-center transition-all
              ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
              ${isLoading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}
            `}
          >
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isLoading}
            />
            
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                {isLoading ? (
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Upload className="w-8 h-8 text-primary" />
                )}
              </div>
              
              <div>
                <p className="text-lg font-medium">
                  {isLoading ? 'Loading audio file...' : 'Drop your audio file here'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  or click to browse your files
                </p>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Music className="w-4 h-4" />
                  <span>MP3</span>
                </div>
                <div className="flex items-center gap-1">
                  <FileAudio className="w-4 h-4" />
                  <span>WAV</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
