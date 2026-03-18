import { useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import Header from './components/Header';
import Footer from './components/Footer';
import UploadSection from './components/UploadSection';
import ProcessingSection from './components/ProcessingSection';
import ResultsSection from './components/ResultsSection';
import type { AudioFile, ProcessedAudio, MasteringModelType, MasteringControls } from './types/audio';

function App() {
  const [audioFile, setAudioFile] = useState<AudioFile | null>(null);
  const [processedAudio, setProcessedAudio] = useState<ProcessedAudio | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedModel, setSelectedModel] = useState<MasteringModelType>('default');
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [masteringControls, setMasteringControls] = useState<MasteringControls>({
    intensity: 'medium',
    stereoWidening: 'standard',
    noiseReduction: 'medium'
  });

  const handleFileSelect = (file: AudioFile) => {
    setAudioFile(file);
    setProcessedAudio(null);
  };

  const handleProcessComplete = (processed: ProcessedAudio) => {
    setProcessedAudio(processed);
    setIsProcessing(false);
  };

  const handleReset = () => {
    setAudioFile(null);
    setProcessedAudio(null);
    setIsProcessing(false);
    setReferenceFile(null);
  };

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <Header />
        
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          {!audioFile && (
            <UploadSection 
              onFileSelect={handleFileSelect}
              selectedModel={selectedModel}
              onModelChange={setSelectedModel}
              referenceFile={referenceFile}
              onReferenceFileChange={setReferenceFile}
            />
          )}

          {audioFile && !processedAudio && (
            <ProcessingSection
              audioFile={audioFile}
              selectedModel={selectedModel}
              referenceFile={referenceFile}
              masteringControls={masteringControls}
              onProcessComplete={handleProcessComplete}
              onCancel={handleReset}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />
          )}

          {processedAudio && (
            <ResultsSection
              originalAudio={audioFile!}
              processedAudio={processedAudio}
              masteringControls={masteringControls}
              onMasteringControlsChange={setMasteringControls}
              onReset={handleReset}
            />
          )}
        </main>

        <Footer />
        <Toaster />
      </div>
    </ThemeProvider>
  );
}

export default App;
