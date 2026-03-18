import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Download, Play, Pause, RotateCcw, Music2, Activity, Gauge, Loader2, Settings, Edit3, FileAudio, Sparkles, Radio, Waves, Mic, Zap } from 'lucide-react';
import { toast } from 'sonner';
import type { AudioFile, ProcessedAudio, MasteringControls, AudioMetadata, ExportFormat, AudioEffects, PlaybackSpeed } from '../types/audio';
import WaveformVisualizer from './WaveformVisualizer';
import LUFSMeter from './LUFSMeter';
import MasteringControlsPanel from './MasteringControlsPanel';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useActor } from '../hooks/useActor';
import { ExternalBlob } from '../backend';
import { applyRealtimeMastering, encodeAudioBuffer, getFileExtension, getMimeType, applyAudioEffects, createReverbImpulse } from '../lib/audioProcessor';

interface ResultsSectionProps {
  originalAudio: AudioFile;
  processedAudio: ProcessedAudio;
  masteringControls: MasteringControls;
  onMasteringControlsChange: (controls: MasteringControls) => void;
  onReset: () => void;
}

export default function ResultsSection({ 
  originalAudio, 
  processedAudio, 
  masteringControls,
  onMasteringControlsChange,
  onReset 
}: ResultsSectionProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentVersion, setCurrentVersion] = useState<'original' | 'enhanced'>('enhanced');
  const [currentTime, setCurrentTime] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('wav');
  
  // Audio effects state
  const [audioEffects, setAudioEffects] = useState<AudioEffects>({
    reverb: false,
    eightD: false,
    slowMotion: false,
    autoTune: false,
    playbackSpeed: 1
  });
  
  // Micro speed adjustment state (0.9x to 1.1x)
  const [microSpeed, setMicroSpeed] = useState<number>(1.0);
  
  // Editable metadata state
  const [editableMetadata, setEditableMetadata] = useState<AudioMetadata>({
    ...processedAudio.metadata
  });
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const originalSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const enhancedSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const originalGainRef = useRef<GainNode | null>(null);
  const enhancedGainRef = useRef<GainNode | null>(null);
  const effectsChainRef = useRef<{
    compressor: DynamicsCompressorNode;
    lowShelf: BiquadFilterNode;
    midPeak: BiquadFilterNode;
    highShelf: BiquadFilterNode;
    stereoWidener: GainNode;
    noiseGate: DynamicsCompressorNode;
  } | null>(null);
  
  // Additional effect nodes
  const reverbConvolverRef = useRef<ConvolverNode | null>(null);
  const reverbDryGainRef = useRef<GainNode | null>(null);
  const reverbWetGainRef = useRef<GainNode | null>(null);
  const reverbMergerRef = useRef<GainNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const eightDIntervalRef = useRef<number | null>(null);
  
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);

  const { identity } = useInternetIdentity();
  const { actor } = useActor();

  // Update editable metadata when processed audio changes
  useEffect(() => {
    setEditableMetadata({ ...processedAudio.metadata });
  }, [processedAudio.metadata]);

  // Initialize audio context and gain nodes
  useEffect(() => {
    audioContextRef.current = new AudioContext();
    originalGainRef.current = audioContextRef.current.createGain();
    enhancedGainRef.current = audioContextRef.current.createGain();
    
    // Create effects chain for real-time control
    const compressor = audioContextRef.current.createDynamicsCompressor();
    const lowShelf = audioContextRef.current.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 100;
    
    const midPeak = audioContextRef.current.createBiquadFilter();
    midPeak.type = 'peaking';
    midPeak.frequency.value = 2500;
    midPeak.Q.value = 1;
    
    const highShelf = audioContextRef.current.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 8000;
    
    const stereoWidener = audioContextRef.current.createGain();
    const noiseGate = audioContextRef.current.createDynamicsCompressor();
    
    effectsChainRef.current = {
      compressor,
      lowShelf,
      midPeak,
      highShelf,
      stereoWidener,
      noiseGate
    };
    
    // Create reverb nodes
    reverbConvolverRef.current = audioContextRef.current.createConvolver();
    reverbDryGainRef.current = audioContextRef.current.createGain();
    reverbWetGainRef.current = audioContextRef.current.createGain();
    reverbMergerRef.current = audioContextRef.current.createGain();
    
    // Create panner for 8D audio
    pannerRef.current = audioContextRef.current.createStereoPanner();
    
    // Create reverb impulse
    const impulseBuffer = createReverbImpulse(audioContextRef.current, 2);
    reverbConvolverRef.current.buffer = impulseBuffer;
    
    // Set initial gain values
    reverbDryGainRef.current.gain.value = 1;
    reverbWetGainRef.current.gain.value = 0;
    
    // Connect gain nodes to destination
    originalGainRef.current.connect(audioContextRef.current.destination);
    enhancedGainRef.current.connect(audioContextRef.current.destination);
    
    // Set initial gain values based on current version
    originalGainRef.current.gain.value = currentVersion === 'original' ? 1 : 0;
    enhancedGainRef.current.gain.value = currentVersion === 'enhanced' ? 1 : 0;
    
    // Apply initial mastering controls
    applyRealtimeMastering(effectsChainRef.current, masteringControls);
    
    return () => {
      if (eightDIntervalRef.current) {
        clearInterval(eightDIntervalRef.current);
      }
      if (originalSourceRef.current) {
        originalSourceRef.current.stop();
      }
      if (enhancedSourceRef.current) {
        enhancedSourceRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Update effects when controls change
  useEffect(() => {
    if (effectsChainRef.current) {
      applyRealtimeMastering(effectsChainRef.current, masteringControls);
    }
  }, [masteringControls]);

  // Handle 8D audio effect
  useEffect(() => {
    if (audioEffects.eightD && pannerRef.current && isPlaying) {
      // Start panning animation
      let angle = 0;
      eightDIntervalRef.current = window.setInterval(() => {
        if (pannerRef.current) {
          angle += 0.05;
          const pan = Math.sin(angle);
          pannerRef.current.pan.value = pan;
        }
      }, 50);
    } else {
      // Stop panning animation
      if (eightDIntervalRef.current) {
        clearInterval(eightDIntervalRef.current);
        eightDIntervalRef.current = null;
      }
      if (pannerRef.current) {
        pannerRef.current.pan.value = 0;
      }
    }
    
    return () => {
      if (eightDIntervalRef.current) {
        clearInterval(eightDIntervalRef.current);
      }
    };
  }, [audioEffects.eightD, isPlaying]);

  // Handle reverb effect
  useEffect(() => {
    if (reverbDryGainRef.current && reverbWetGainRef.current) {
      if (audioEffects.reverb) {
        reverbDryGainRef.current.gain.value = 0.7;
        reverbWetGainRef.current.gain.value = 0.3;
      } else {
        reverbDryGainRef.current.gain.value = 1;
        reverbWetGainRef.current.gain.value = 0;
      }
    }
  }, [audioEffects.reverb]);

  // Handle micro speed adjustment in real-time
  useEffect(() => {
    if (isPlaying && originalSourceRef.current && enhancedSourceRef.current) {
      const effectiveSpeed = audioEffects.slowMotion ? 0.5 : microSpeed;
      originalSourceRef.current.playbackRate.value = effectiveSpeed;
      enhancedSourceRef.current.playbackRate.value = effectiveSpeed;
    }
  }, [microSpeed, audioEffects.slowMotion, isPlaying]);

  // Update time during playback
  useEffect(() => {
    let animationFrame: number;
    
    if (isPlaying) {
      const updateTime = () => {
        const effectiveSpeed = audioEffects.slowMotion ? 0.5 : microSpeed;
        const elapsed = audioContextRef.current!.currentTime - startTimeRef.current + pauseTimeRef.current;
        setCurrentTime(elapsed);
        
        const effectiveDuration = processedAudio.buffer.duration / effectiveSpeed;
        
        if (elapsed >= effectiveDuration) {
          setIsPlaying(false);
          setCurrentTime(0);
          pauseTimeRef.current = 0;
        } else {
          animationFrame = requestAnimationFrame(updateTime);
        }
      };
      animationFrame = requestAnimationFrame(updateTime);
    }
    
    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isPlaying, processedAudio.buffer.duration, microSpeed, audioEffects.slowMotion]);

  const togglePlayback = () => {
    if (!audioContextRef.current || !originalGainRef.current || !enhancedGainRef.current || !effectsChainRef.current) return;

    if (isPlaying) {
      // Pause playback
      if (originalSourceRef.current) {
        originalSourceRef.current.stop();
        originalSourceRef.current = null;
      }
      if (enhancedSourceRef.current) {
        enhancedSourceRef.current.stop();
        enhancedSourceRef.current = null;
      }
      pauseTimeRef.current = currentTime;
      setIsPlaying(false);
    } else {
      // Start/resume playback with both sources
      const ctx = audioContextRef.current;
      const effects = effectsChainRef.current;
      
      const effectiveSpeed = audioEffects.slowMotion ? 0.5 : microSpeed;
      
      // Create and connect original source
      const originalSource = ctx.createBufferSource();
      originalSource.buffer = originalAudio.buffer;
      originalSource.playbackRate.value = effectiveSpeed;
      originalSource.connect(originalGainRef.current);
      
      // Create and connect enhanced source with effects chain
      const enhancedSource = ctx.createBufferSource();
      enhancedSource.buffer = processedAudio.buffer;
      enhancedSource.playbackRate.value = effectiveSpeed;
      
      // Connect through effects chain
      enhancedSource.connect(effects.compressor);
      effects.compressor.connect(effects.noiseGate);
      effects.noiseGate.connect(effects.lowShelf);
      effects.lowShelf.connect(effects.midPeak);
      effects.midPeak.connect(effects.highShelf);
      effects.highShelf.connect(effects.stereoWidener);
      
      // Add reverb effect
      if (reverbConvolverRef.current && reverbDryGainRef.current && reverbWetGainRef.current && reverbMergerRef.current) {
        effects.stereoWidener.connect(reverbDryGainRef.current);
        effects.stereoWidener.connect(reverbConvolverRef.current);
        reverbConvolverRef.current.connect(reverbWetGainRef.current);
        reverbDryGainRef.current.connect(reverbMergerRef.current);
        reverbWetGainRef.current.connect(reverbMergerRef.current);
        
        // Add 8D panner
        if (pannerRef.current) {
          reverbMergerRef.current.connect(pannerRef.current);
          pannerRef.current.connect(enhancedGainRef.current);
        } else {
          reverbMergerRef.current.connect(enhancedGainRef.current);
        }
      } else {
        effects.stereoWidener.connect(enhancedGainRef.current);
      }
      
      // Handle playback end
      const onEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        pauseTimeRef.current = 0;
      };
      
      originalSource.onended = onEnded;
      
      // Start both sources at the same time from the pause position
      startTimeRef.current = ctx.currentTime - pauseTimeRef.current;
      originalSource.start(0, pauseTimeRef.current);
      enhancedSource.start(0, pauseTimeRef.current);
      
      originalSourceRef.current = originalSource;
      enhancedSourceRef.current = enhancedSource;
      setIsPlaying(true);
    }
  };

  const handleVersionChange = (version: 'original' | 'enhanced') => {
    if (!originalGainRef.current || !enhancedGainRef.current || !audioContextRef.current) return;
    
    setCurrentVersion(version);
    
    // Seamless crossfade between versions using gain nodes
    const fadeTime = 0.05; // 50ms crossfade for smooth transition
    const now = audioContextRef.current.currentTime;
    
    if (version === 'original') {
      // Fade to original
      originalGainRef.current.gain.cancelScheduledValues(now);
      enhancedGainRef.current.gain.cancelScheduledValues(now);
      originalGainRef.current.gain.setValueAtTime(originalGainRef.current.gain.value, now);
      enhancedGainRef.current.gain.setValueAtTime(enhancedGainRef.current.gain.value, now);
      originalGainRef.current.gain.linearRampToValueAtTime(1, now + fadeTime);
      enhancedGainRef.current.gain.linearRampToValueAtTime(0, now + fadeTime);
    } else {
      // Fade to enhanced
      originalGainRef.current.gain.cancelScheduledValues(now);
      enhancedGainRef.current.gain.cancelScheduledValues(now);
      originalGainRef.current.gain.setValueAtTime(originalGainRef.current.gain.value, now);
      enhancedGainRef.current.gain.setValueAtTime(enhancedGainRef.current.gain.value, now);
      originalGainRef.current.gain.linearRampToValueAtTime(0, now + fadeTime);
      enhancedGainRef.current.gain.linearRampToValueAtTime(1, now + fadeTime);
    }
  };

  const downloadEnhanced = async () => {
    try {
      // If effects are active or micro speed is adjusted, render with effects
      let bufferToExport = processedAudio.buffer;
      
      const effectsActive = audioEffects.reverb || audioEffects.slowMotion || audioEffects.autoTune || microSpeed !== 1.0;
      
      if (effectsActive) {
        const ctx = new AudioContext();
        // Use micro speed for export
        const exportEffects = {
          ...audioEffects,
          playbackSpeed: audioEffects.slowMotion ? 0.5 : microSpeed
        };
        bufferToExport = await applyAudioEffects(ctx, processedAudio.buffer, exportEffects);
        await ctx.close();
      }
      
      // Encode the audio buffer in the selected format
      const blob = encodeAudioBuffer(bufferToExport, exportFormat);
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const extension = getFileExtension(exportFormat);
      const baseName = originalAudio.file.name.replace(/\.[^/.]+$/, '');
      link.download = `enhanced_${baseName}.${extension}`;
      link.click();
      
      // Clean up
      URL.revokeObjectURL(url);
      
      toast.success(`Download started as ${extension.toUpperCase()}!`);
      
      // Show info for MP3/FLAC if those formats were selected
      if (exportFormat === 'mp3' || exportFormat === 'flac') {
        toast.info(`Note: ${exportFormat.toUpperCase()} encoding requires additional libraries. File exported as WAV.`);
      }
    } catch (error) {
      toast.error('Failed to download file');
      console.error('Download error:', error);
    }
  };

  const saveToBackend = async () => {
    if (!actor || !identity) {
      toast.error('Please log in to save your mastered track');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(processedAudio.url);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      const externalBlob = ExternalBlob.fromBytes(uint8Array);
      
      const modelType = (() => {
        if (editableMetadata.danceability > 0.6) {
          return { __kind__: 'shwmjc' as const, shwmjc: null };
        } else {
          return { __kind__: 'default' as const, default: null };
        }
      })();

      await actor.storeAudioMetadata(
        externalBlob,
        originalAudio.file.name,
        BigInt(editableMetadata.bpm),
        editableMetadata.pitch,
        editableMetadata.chordKey,
        editableMetadata.lufs,
        editableMetadata.danceability,
        processedAudio.buffer.duration,
        modelType
      );

      toast.success('Track saved successfully!');
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save track. You may have already saved a track.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMetadataChange = (field: keyof AudioMetadata, value: string | number) => {
    setEditableMetadata(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEffectToggle = (effect: keyof Omit<AudioEffects, 'playbackSpeed'>) => {
    setAudioEffects(prev => ({
      ...prev,
      [effect]: !prev[effect]
    }));
  };

  const handlePlaybackSpeedChange = (speed: PlaybackSpeed) => {
    setAudioEffects(prev => ({
      ...prev,
      playbackSpeed: speed,
      slowMotion: false // Disable slow motion when changing speed
    }));
    setMicroSpeed(speed); // Sync micro speed with preset speed
    
    // Restart playback if currently playing
    if (isPlaying) {
      togglePlayback(); // Pause
      setTimeout(() => togglePlayback(), 100); // Resume with new speed
    }
  };

  const handleMicroSpeedChange = (value: number[]) => {
    const newSpeed = value[0];
    setMicroSpeed(newSpeed);
    // Micro speed changes are applied in real-time via useEffect
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const effectiveSpeed = audioEffects.slowMotion ? 0.5 : microSpeed;
  const effectiveDuration = processedAudio.buffer.duration / effectiveSpeed;

  return (
    <div className="space-y-6">
      {/* Playback Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Music2 className="w-5 h-5 text-primary" />
            Mastering Complete
          </CardTitle>
          <CardDescription>
            Compare your original and enhanced audio - seamless A/B switching
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs value={currentVersion} onValueChange={(v) => handleVersionChange(v as 'original' | 'enhanced')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="original">Original</TabsTrigger>
              <TabsTrigger value="enhanced">Enhanced</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Button
                size="lg"
                onClick={togglePlayback}
                className="gap-2"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </Button>
              
              <div className="text-sm text-muted-foreground">
                {formatTime(currentTime)} / {formatTime(effectiveDuration)}
              </div>
            </div>

            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-100"
                style={{ width: `${(currentTime / effectiveDuration) * 100}%` }}
              />
            </div>
          </div>

          {/* Export Format Selection */}
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center gap-2">
              <FileAudio className="w-4 h-4 text-primary" />
              <Label htmlFor="export-format" className="text-sm font-medium">
                Export Format
              </Label>
            </div>
            <Select value={exportFormat} onValueChange={(value) => setExportFormat(value as ExportFormat)}>
              <SelectTrigger id="export-format" className="w-full">
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wav">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">WAV (Uncompressed)</span>
                    <span className="text-xs text-muted-foreground">Highest quality, larger file size</span>
                  </div>
                </SelectItem>
                <SelectItem value="mp3">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">MP3 (Compressed)</span>
                    <span className="text-xs text-muted-foreground">Smaller file size, good quality</span>
                  </div>
                </SelectItem>
                <SelectItem value="flac">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">FLAC (Lossless)</span>
                    <span className="text-xs text-muted-foreground">Compressed but lossless quality</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            {(exportFormat === 'mp3' || exportFormat === 'flac') && (
              <p className="text-xs text-muted-foreground">
                Note: {exportFormat.toUpperCase()} encoding requires additional libraries. Files will be exported as WAV format.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={downloadEnhanced} variant="default" className="gap-2">
              <Download className="w-4 h-4" />
              Download as {exportFormat.toUpperCase()}
            </Button>
            {identity && (
              <Button onClick={saveToBackend} variant="outline" className="gap-2" disabled={isSaving}>
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Save to Account
              </Button>
            )}
            <Button onClick={onReset} variant="outline" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Start Over
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Audio Effects and Playback Speed */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Audio Effects & Playback Speed
          </CardTitle>
          <CardDescription>
            Apply real-time effects and adjust playback speed without interrupting audio
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Effect Toggles */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <Radio className="w-5 h-5 text-primary" />
                <div>
                  <Label htmlFor="reverb-toggle" className="font-medium cursor-pointer">
                    Reverb
                  </Label>
                  <p className="text-xs text-muted-foreground">Add spatial depth</p>
                </div>
              </div>
              <Switch
                id="reverb-toggle"
                checked={audioEffects.reverb}
                onCheckedChange={() => handleEffectToggle('reverb')}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <Waves className="w-5 h-5 text-primary" />
                <div>
                  <Label htmlFor="eightd-toggle" className="font-medium cursor-pointer">
                    8D Audio
                  </Label>
                  <p className="text-xs text-muted-foreground">Spatial panning effect</p>
                </div>
              </div>
              <Switch
                id="eightd-toggle"
                checked={audioEffects.eightD}
                onCheckedChange={() => handleEffectToggle('eightD')}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-primary" />
                <div>
                  <Label htmlFor="slowmotion-toggle" className="font-medium cursor-pointer">
                    Slow Motion
                  </Label>
                  <p className="text-xs text-muted-foreground">0.5x playback speed</p>
                </div>
              </div>
              <Switch
                id="slowmotion-toggle"
                checked={audioEffects.slowMotion}
                onCheckedChange={() => {
                  setAudioEffects(prev => ({
                    ...prev,
                    slowMotion: !prev.slowMotion,
                    playbackSpeed: !prev.slowMotion ? 0.5 : 1
                  }));
                  if (!audioEffects.slowMotion) {
                    setMicroSpeed(0.5);
                  } else {
                    setMicroSpeed(1.0);
                  }
                  if (isPlaying) {
                    togglePlayback();
                    setTimeout(() => togglePlayback(), 100);
                  }
                }}
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <Mic className="w-5 h-5 text-primary" />
                <div>
                  <Label htmlFor="autotune-toggle" className="font-medium cursor-pointer">
                    Auto-Tune
                  </Label>
                  <p className="text-xs text-muted-foreground">Pitch correction</p>
                </div>
              </div>
              <Switch
                id="autotune-toggle"
                checked={audioEffects.autoTune}
                onCheckedChange={() => handleEffectToggle('autoTune')}
              />
            </div>
          </div>

          <Separator />

          {/* Playback Speed Control */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">Playback Speed Presets</Label>
              <p className="text-sm text-muted-foreground mt-1">
                Quick speed adjustments - changes are preserved in exported files
              </p>
            </div>
            <div className="grid grid-cols-5 gap-3">
              {([0.5, 1, 1.25, 1.5, 2] as PlaybackSpeed[]).map((speed) => (
                <Button
                  key={speed}
                  variant={Math.abs(microSpeed - speed) < 0.01 ? 'default' : 'outline'}
                  onClick={() => handlePlaybackSpeedChange(speed)}
                  className="w-full"
                  disabled={audioEffects.slowMotion && speed !== 0.5}
                >
                  {speed}x
                </Button>
              ))}
            </div>
            {audioEffects.slowMotion && (
              <p className="text-xs text-muted-foreground">
                Slow Motion is active. Disable it to change playback speed.
              </p>
            )}
          </div>

          <Separator />

          {/* Micro Speed Adjustment */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                <div>
                  <Label className="text-base font-semibold">Micro Speed Adjustment</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Fine-grained tempo control (0.9x–1.1x) - adjusts in real-time
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-primary">
                  {microSpeed.toFixed(2)}x
                </div>
                <div className="text-xs text-muted-foreground">
                  Playback Speed
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <Slider
                min={0.9}
                max={1.1}
                step={0.01}
                value={[microSpeed]}
                onValueChange={handleMicroSpeedChange}
                disabled={audioEffects.slowMotion}
                className="py-4"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0.9x (Slower)</span>
                <span>1.0x (Normal)</span>
                <span>1.1x (Faster)</span>
              </div>
            </div>
            
            {audioEffects.slowMotion && (
              <p className="text-xs text-muted-foreground">
                Micro speed adjustment is disabled while Slow Motion is active.
              </p>
            )}
            
            {!audioEffects.slowMotion && (
              <p className="text-xs text-muted-foreground">
                Adjust the slider to fine-tune playback speed. Changes apply instantly without pausing playback.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mastering Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            Mastering Controls
          </CardTitle>
          <CardDescription>
            Adjust mastering parameters in real-time without interrupting playback
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MasteringControlsPanel
            controls={masteringControls}
            onChange={onMasteringControlsChange}
          />
        </CardContent>
      </Card>

      {/* Waveform Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            Waveform Comparison
          </CardTitle>
          <CardDescription>
            Visual representation of original vs enhanced audio
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WaveformVisualizer
            originalData={processedAudio.originalWaveformData}
            processedData={processedAudio.waveformData}
            currentTime={currentTime}
            duration={effectiveDuration}
            isPlaying={isPlaying}
            currentVersion={currentVersion}
          />
        </CardContent>
      </Card>

      {/* Audio Metadata and LUFS */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-primary" />
              Track Metadata
            </CardTitle>
            <CardDescription>
              Live audio analysis and characteristics
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Song Pitch</p>
                <p className="text-2xl font-bold">{editableMetadata.pitch}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">BPM</p>
                <p className="text-2xl font-bold">{editableMetadata.bpm}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Chord Key</p>
                <p className="text-2xl font-bold">{editableMetadata.chordKey}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Danceability</p>
                <p className="text-2xl font-bold">{Math.round(editableMetadata.danceability * 100)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>LUFS Meter</CardTitle>
            <CardDescription>Perceived loudness measurement</CardDescription>
          </CardHeader>
          <CardContent>
            <LUFSMeter 
              lufs={editableMetadata.lufs}
              isPlaying={isPlaying}
            />
          </CardContent>
        </Card>
      </div>

      {/* Editable Metadata Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-primary" />
            Edit Track Metadata
          </CardTitle>
          <CardDescription>
            Manually adjust metadata values for export and saving
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="pitch">Song Pitch</Label>
              <Input
                id="pitch"
                type="text"
                value={editableMetadata.pitch}
                onChange={(e) => handleMetadataChange('pitch', e.target.value)}
                placeholder="e.g., D3"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Enter pitch notation (e.g., C#4, Db3, A2)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bpm">BPM (Beats Per Minute)</Label>
              <Input
                id="bpm"
                type="number"
                min="40"
                max="240"
                value={editableMetadata.bpm}
                onChange={(e) => handleMetadataChange('bpm', parseInt(e.target.value) || 0)}
                placeholder="e.g., 120"
              />
              <p className="text-xs text-muted-foreground">
                Typical range: 60-180 BPM
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="chordKey">Chord Key</Label>
              <Input
                id="chordKey"
                type="text"
                value={editableMetadata.chordKey}
                onChange={(e) => handleMetadataChange('chordKey', e.target.value)}
                placeholder="e.g., Am, C Major"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Enter key signature (e.g., C, Am, F# Minor)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="danceability">
                Danceability: {Math.round(editableMetadata.danceability * 100)}%
              </Label>
              <Slider
                id="danceability"
                min={0}
                max={100}
                step={1}
                value={[editableMetadata.danceability * 100]}
                onValueChange={(values) => handleMetadataChange('danceability', values[0] / 100)}
                className="py-4"
              />
              <p className="text-xs text-muted-foreground">
                How suitable the track is for dancing (0-100%)
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
