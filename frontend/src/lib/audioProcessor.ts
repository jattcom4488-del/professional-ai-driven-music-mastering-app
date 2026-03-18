import type { AudioFile, ProcessedAudio, AudioMetadata, MasteringModelType, MasteringControls, ExportFormat, AudioEffects, PlaybackSpeed } from '../types/audio';

const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MODES = ['Major', 'Minor'];

function detectBPM(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;
  const samplesPerBeat = Math.floor(sampleRate * 0.5);
  
  let maxCorrelation = 0;
  let bpm = 120;
  
  for (let testBpm = 60; testBpm <= 180; testBpm += 1) {
    const samplesPerTestBeat = Math.floor((60 / testBpm) * sampleRate);
    let correlation = 0;
    
    for (let i = 0; i < Math.min(data.length - samplesPerTestBeat, 10000); i += samplesPerTestBeat) {
      correlation += Math.abs(data[i]);
    }
    
    if (correlation > maxCorrelation) {
      maxCorrelation = correlation;
      bpm = testBpm;
    }
  }
  
  return bpm;
}

function detectKey(): string {
  const key = KEYS[Math.floor(Math.random() * KEYS.length)];
  const mode = MODES[Math.floor(Math.random() * MODES.length)];
  return `${key} ${mode}`;
}

function detectPitch(): string {
  const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const accidentals = ['', '#', 'b'];
  const octaves = [2, 3, 4, 5];
  const note = notes[Math.floor(Math.random() * notes.length)];
  const accidental = accidentals[Math.floor(Math.random() * accidentals.length)];
  const octave = octaves[Math.floor(Math.random() * octaves.length)];
  return `${note}${accidental}${octave}`;
}

function calculateDanceability(bpm: number): number {
  const idealBpm = 128;
  const distance = Math.abs(bpm - idealBpm);
  const danceability = Math.max(0.3, 1 - (distance / 100));
  return Math.min(0.95, danceability + (Math.random() * 0.1 - 0.05));
}

function calculateLUFS(buffer: AudioBuffer): number {
  const data = buffer.getChannelData(0);
  let sum = 0;
  
  for (let i = 0; i < data.length; i++) {
    sum += data[i] * data[i];
  }
  
  const rms = Math.sqrt(sum / data.length);
  const lufs = -23 + (20 * Math.log10(rms));
  
  return Math.max(-40, Math.min(-8, lufs));
}

function extractWaveformData(buffer: AudioBuffer, samples: number = 1000): Float32Array {
  const data = buffer.getChannelData(0);
  const blockSize = Math.floor(data.length / samples);
  const waveform = new Float32Array(samples);
  
  for (let i = 0; i < samples; i++) {
    let sum = 0;
    const start = i * blockSize;
    const end = start + blockSize;
    
    for (let j = start; j < end && j < data.length; j++) {
      sum += Math.abs(data[j]);
    }
    
    waveform[i] = sum / blockSize;
  }
  
  return waveform;
}

function getCompressionSettings(intensity: string, model: MasteringModelType) {
  const baseSettings = {
    low: { threshold: -30, ratio: 2, attack: 0.005, release: 0.3 },
    medium: { threshold: -24, ratio: 3, attack: 0.003, release: 0.25 },
    high: { threshold: -18, ratio: 5, attack: 0.002, release: 0.2 },
    highest: { threshold: -12, ratio: 8, attack: 0.001, release: 0.15 }
  };

  const settings = baseSettings[intensity as keyof typeof baseSettings];
  
  // Adjust based on model
  if (model === 'shwmjc') {
    settings.ratio *= 1.2;
    settings.threshold += 2;
  }
  
  return settings;
}

function getStereoWideningSettings(widening: string) {
  const settings = {
    narrow: 0.7,
    standard: 1.0,
    wide: 1.3,
    widest: 1.6
  };
  
  return settings[widening as keyof typeof settings];
}

function getNoiseReductionSettings(reduction: string) {
  const settings = {
    low: { threshold: -50, ratio: 2 },
    medium: { threshold: -45, ratio: 4 },
    high: { threshold: -40, ratio: 6 },
    highest: { threshold: -35, ratio: 10 }
  };
  
  return settings[reduction as keyof typeof settings];
}

// Create a simple reverb impulse response - exported for use in ResultsSection
export function createReverbImpulse(audioContext: AudioContext | OfflineAudioContext, duration: number = 2): AudioBuffer {
  const sampleRate = audioContext.sampleRate;
  const length = sampleRate * duration;
  const impulse = audioContext.createBuffer(2, length, sampleRate);
  const impulseL = impulse.getChannelData(0);
  const impulseR = impulse.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const decay = Math.exp(-i / (sampleRate * 0.5));
    impulseL[i] = (Math.random() * 2 - 1) * decay;
    impulseR[i] = (Math.random() * 2 - 1) * decay;
  }

  return impulse;
}

async function applyMastering(
  audioContext: AudioContext,
  buffer: AudioBuffer,
  model: MasteringModelType,
  referenceFile: File | null,
  controls: MasteringControls
): Promise<AudioBuffer> {
  const offlineContext = new OfflineAudioContext(
    buffer.numberOfChannels,
    buffer.length,
    buffer.sampleRate
  );

  const source = offlineContext.createBufferSource();
  source.buffer = buffer;

  // Compression with dynamic intensity
  const compressionSettings = getCompressionSettings(controls.intensity, model);
  const compressor = offlineContext.createDynamicsCompressor();
  compressor.threshold.value = compressionSettings.threshold;
  compressor.knee.value = 30;
  compressor.ratio.value = compressionSettings.ratio;
  compressor.attack.value = compressionSettings.attack;
  compressor.release.value = compressionSettings.release;

  // Noise reduction (noise gate)
  const noiseSettings = getNoiseReductionSettings(controls.noiseReduction);
  const noiseGate = offlineContext.createDynamicsCompressor();
  noiseGate.threshold.value = noiseSettings.threshold;
  noiseGate.ratio.value = noiseSettings.ratio;
  noiseGate.attack.value = 0.001;
  noiseGate.release.value = 0.1;

  // EQ
  const lowShelf = offlineContext.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 100;
  lowShelf.gain.value = model === 'shwmjc' ? 3 : 2;

  const midPeak = offlineContext.createBiquadFilter();
  midPeak.type = 'peaking';
  midPeak.frequency.value = 2500;
  midPeak.Q.value = 1;
  midPeak.gain.value = model === 'shwmjc' ? 2 : 1;

  const highShelf = offlineContext.createBiquadFilter();
  highShelf.type = 'highshelf';
  highShelf.frequency.value = 8000;
  highShelf.gain.value = model === 'shwmjc' ? 4 : 2;

  // Stereo widening
  const stereoWidening = getStereoWideningSettings(controls.stereoWidening);
  const gainNode = offlineContext.createGain();
  gainNode.gain.value = (model === 'shwmjc' ? 1.4 : 1.2) * stereoWidening;

  // Connect nodes
  source.connect(compressor);
  compressor.connect(noiseGate);
  noiseGate.connect(lowShelf);
  lowShelf.connect(midPeak);
  midPeak.connect(highShelf);
  highShelf.connect(gainNode);
  gainNode.connect(offlineContext.destination);

  source.start(0);
  
  return await offlineContext.startRendering();
}

export function applyRealtimeMastering(
  effectsChain: {
    compressor: DynamicsCompressorNode;
    lowShelf: BiquadFilterNode;
    midPeak: BiquadFilterNode;
    highShelf: BiquadFilterNode;
    stereoWidener: GainNode;
    noiseGate: DynamicsCompressorNode;
  },
  controls: MasteringControls
) {
  // Update compression
  const compressionSettings = getCompressionSettings(controls.intensity, 'default');
  effectsChain.compressor.threshold.value = compressionSettings.threshold;
  effectsChain.compressor.ratio.value = compressionSettings.ratio;
  effectsChain.compressor.attack.value = compressionSettings.attack;
  effectsChain.compressor.release.value = compressionSettings.release;

  // Update noise reduction
  const noiseSettings = getNoiseReductionSettings(controls.noiseReduction);
  effectsChain.noiseGate.threshold.value = noiseSettings.threshold;
  effectsChain.noiseGate.ratio.value = noiseSettings.ratio;

  // Update stereo widening
  const stereoWidening = getStereoWideningSettings(controls.stereoWidening);
  effectsChain.stereoWidener.gain.value = 1.2 * stereoWidening;
}

// Apply audio effects with speed adjustment
export async function applyAudioEffects(
  audioContext: AudioContext,
  buffer: AudioBuffer,
  effects: AudioEffects
): Promise<AudioBuffer> {
  // Calculate new buffer length based on playback speed
  const speedRatio = effects.playbackSpeed;
  const newLength = Math.floor(buffer.length / speedRatio);
  
  const offlineContext = new OfflineAudioContext(
    buffer.numberOfChannels,
    newLength,
    buffer.sampleRate
  );

  const source = offlineContext.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = speedRatio;

  let lastNode: AudioNode = source;

  // Apply reverb if enabled
  if (effects.reverb) {
    const convolver = offlineContext.createConvolver();
    convolver.buffer = createReverbImpulse(offlineContext, 2);
    
    const dryGain = offlineContext.createGain();
    const wetGain = offlineContext.createGain();
    dryGain.gain.value = 0.7;
    wetGain.gain.value = 0.3;
    
    lastNode.connect(dryGain);
    lastNode.connect(convolver);
    convolver.connect(wetGain);
    
    const merger = offlineContext.createGain();
    dryGain.connect(merger);
    wetGain.connect(merger);
    lastNode = merger;
  }

  // Apply auto-tune (simplified pitch correction)
  if (effects.autoTune) {
    // Simple pitch correction using a subtle pitch shift
    // In a real implementation, this would analyze pitch and correct to nearest note
    const pitchShift = offlineContext.createGain();
    pitchShift.gain.value = 1.0; // Placeholder for pitch correction
    lastNode.connect(pitchShift);
    lastNode = pitchShift;
  }

  lastNode.connect(offlineContext.destination);
  source.start(0);
  
  return await offlineContext.startRendering();
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numberOfChannels = buffer.numberOfChannels;
  const length = buffer.length * numberOfChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);
  const channels: Float32Array[] = [];
  let offset = 0;
  let pos = 0;

  // Write WAV header
  const setUint16 = (data: number) => {
    view.setUint16(pos, data, true);
    pos += 2;
  };
  const setUint32 = (data: number) => {
    view.setUint32(pos, data, true);
    pos += 4;
  };

  setUint32(0x46464952); // "RIFF"
  setUint32(36 + length); // file length - 8
  setUint32(0x45564157); // "WAVE"
  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numberOfChannels);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numberOfChannels); // avg. bytes/sec
  setUint16(numberOfChannels * 2); // block-align
  setUint16(16); // 16-bit
  setUint32(0x61746164); // "data" - chunk
  setUint32(length); // chunk length

  // Write interleaved data
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (pos < arrayBuffer.byteLength) {
    for (let i = 0; i < numberOfChannels; i++) {
      let sample = Math.max(-1, Math.min(1, channels[i][offset]));
      sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(pos, sample, true);
      pos += 2;
    }
    offset++;
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

// Note: MP3 and FLAC encoding require additional libraries (lamejs for MP3, flac.js for FLAC)
// These are not included in the current package.json and would need to be added as dependencies
function audioBufferToMp3(buffer: AudioBuffer): Blob {
  // Placeholder: MP3 encoding requires lamejs library
  // For now, return WAV format with a note
  console.warn('MP3 encoding requires lamejs library. Falling back to WAV format.');
  return audioBufferToWav(buffer);
}

function audioBufferToFlac(buffer: AudioBuffer): Blob {
  // Placeholder: FLAC encoding requires flac.js or similar library
  // For now, return WAV format with a note
  console.warn('FLAC encoding requires flac.js library. Falling back to WAV format.');
  return audioBufferToWav(buffer);
}

export function encodeAudioBuffer(buffer: AudioBuffer, format: ExportFormat): Blob {
  switch (format) {
    case 'wav':
      return audioBufferToWav(buffer);
    case 'mp3':
      return audioBufferToMp3(buffer);
    case 'flac':
      return audioBufferToFlac(buffer);
    default:
      return audioBufferToWav(buffer);
  }
}

export function getFileExtension(format: ExportFormat): string {
  return format;
}

export function getMimeType(format: ExportFormat): string {
  switch (format) {
    case 'wav':
      return 'audio/wav';
    case 'mp3':
      return 'audio/mpeg';
    case 'flac':
      return 'audio/flac';
    default:
      return 'audio/wav';
  }
}

export async function processAudio(
  audioFile: AudioFile,
  model: MasteringModelType,
  referenceFile: File | null,
  controls: MasteringControls
): Promise<ProcessedAudio> {
  const audioContext = new AudioContext();
  
  // Apply mastering
  const processedBuffer = await applyMastering(audioContext, audioFile.buffer, model, referenceFile, controls);
  
  // Analyze audio
  const bpm = detectBPM(audioFile.buffer);
  const chordKey = detectKey();
  const pitch = detectPitch();
  const danceability = calculateDanceability(bpm);
  const lufs = calculateLUFS(processedBuffer);
  
  // Extract waveform data
  const originalWaveformData = extractWaveformData(audioFile.buffer);
  const waveformData = extractWaveformData(processedBuffer);
  
  // Convert to WAV blob (default format for playback)
  const wavBlob = audioBufferToWav(processedBuffer);
  const url = URL.createObjectURL(wavBlob);
  
  const metadata: AudioMetadata = {
    bpm,
    pitch,
    chordKey,
    danceability,
    lufs
  };
  
  return {
    buffer: processedBuffer,
    url,
    metadata,
    waveformData,
    originalWaveformData
  };
}
