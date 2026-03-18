export type MasteringModelType = 'default' | 'shwmjc' | 'custom';

export type MasteringIntensity = 'low' | 'medium' | 'high' | 'highest';
export type StereoWidening = 'narrow' | 'standard' | 'wide' | 'widest';
export type NoiseReduction = 'low' | 'medium' | 'high' | 'highest';
export type ExportFormat = 'wav' | 'mp3' | 'flac';
export type PlaybackSpeed = 0.5 | 1 | 1.25 | 1.5 | 2;

export interface MasteringControls {
  intensity: MasteringIntensity;
  stereoWidening: StereoWidening;
  noiseReduction: NoiseReduction;
}

export interface AudioEffects {
  reverb: boolean;
  eightD: boolean;
  slowMotion: boolean;
  autoTune: boolean;
  playbackSpeed: number;
}

export interface AudioFile {
  file: File;
  url: string;
  buffer: AudioBuffer;
  duration: number;
}

export interface AudioMetadata {
  bpm: number;
  pitch: string;
  chordKey: string;
  danceability: number;
  lufs: number;
}

export interface ProcessedAudio {
  buffer: AudioBuffer;
  url: string;
  metadata: AudioMetadata;
  waveformData: Float32Array;
  originalWaveformData: Float32Array;
}
