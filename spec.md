# Professional AI Driven Music Mastering App

## Overview
A professional music mastering application that allows users to upload audio files and enhance them using simulated AI mastering techniques powered by the Web Audio API.

## Core Features

### Audio Upload and Processing
- Support for MP3 and WAV file uploads
- Simulated AI mastering engine using Web Audio API that applies:
  - Dynamic range compression
  - EQ adjustments
  - Stereo widening
  - Noise reduction
- Real-time processing with visual feedback

### Audio Analysis and Visualization
- Real-time LUFS meter displaying perceived loudness during playback
- Song metadata detection and display:
  - BPM (beats per minute)
  - Pitch detection (e.g., D#3)
  - Chord key identification (e.g., C)
  - Danceability percentage (e.g., 39%)
- Live track metadata display in Results/Processing section beneath LUFS meter and waveform
- Waveform visualizer showing side-by-side comparison of original and processed audio

### Editable Metadata Controls
- Manual metadata editing controls in the Results section under the live metadata display:
  - **Song Pitch**: Text input field defaulting to detected pitch value (e.g., "D3")
  - **BPM**: Numeric input field defaulting to detected BPM value (e.g., 129)
  - **Chord Key**: Text input field defaulting to detected key value (e.g., "Am")
  - **Danceability**: Percentage slider (0-100%) defaulting to detected danceability value
- Real-time updates of displayed metadata values without interrupting audio playback
- Manual edits sync with audio processing state for saving and exporting

### AI Model Selection
- Three mastering model options:
  - **AudioREM Default**: Low dynamic range, low energy processing
  - **AudioREM SHWMJC**: Mid dynamic range, higher energy processing
  - **Custom Reference Upload**: User uploads reference track to guide enhancement
- Toggle between models before processing

### Mastering Control Groups
- **Mastering Intensity**: Selectable options (Low, Medium, High, Highest) that dynamically adjust compression levels
- **Stereo Widening**: Selectable options (Standard, Narrow, Wide, Widest) that control stereo field processing
- **Noise Reduction**: Selectable options (Low, Medium, High, Highest) that adjust noise reduction strength
- All controls interact with existing Web Audio API effects in real-time
- Seamless playback maintained during control adjustments without audio interruption

### Audio Effects and Playback Controls
- **One-Click Effect Toggles**: Independent toggles for:
  - **Slow Motion**: Adjusts playback rate for slow-motion effect
  - **Reverb**: Applies reverb using ConvolverNode with impulse samples
  - **8D Audio**: Creates spatial audio effect by modulating stereo panning over time
  - **Auto-Tune**: Applies pitch correction using detected key information for natural tone correction
- **Playback Speed Control**: Speed adjustment options (0.5x, 1x, 1.25x, 1.5x, 2x) that modify playback rate
- **Micro Speed Adjustment**: Fine-grained tempo control meter in Results section with:
  - Range from 0.9x to 1.1x in 0.01 increments
  - Real-time speed adjustment without pausing playback
  - Live display of active playback speed value (e.g., "Playback: 1.03x")
  - Dynamic Web Audio playback rate updates
  - Synchronized waveform, LUFS meter, and visualizer updates during speed changes
- All effects and speed changes apply in real-time without interrupting audio playback
- Effects can be enabled or disabled independently during playback

### Download Format Selection
- Format selection controls in the Results section allowing users to choose output format:
  - **WAV**: Uncompressed high-quality format
  - **MP3**: Compressed format with quality options
  - **FLAC**: Lossless compressed format
- Format selection via dropdown or radio buttons
- Dynamic download button text reflecting chosen format (e.g., "Download as WAV", "Download as MP3", "Download as FLAC")
- Audio encoding handled client-side using Web Audio API and corresponding encoding libraries
- Downloaded files preserve all active effect settings, modified playback speed, and micro speed adjustments

### Playback and Export
- Audio player with seamless A/B comparison functionality between original and enhanced versions
- Seamless switching between versions without pausing or restarting playback
- Synchronized audio buffers maintaining playback continuity during version toggling
- Live waveform and LUFS meter updates during seamless switching
- Download functionality supporting multiple formats (WAV, MP3, FLAC) with updated metadata
- Playback controls for both versions
- Export maintains seamless playback and A/B comparison experience
- All active effects, speed modifications, and micro speed adjustments are preserved in exported audio

### User Interface
- Dark DAW-style interface with deep purple and gray color scheme
- Responsive design for desktop and mobile
- Modern typography and sleek layout
- Processing state indicators
- Clear results display with seamless version switching
- Continuous visualization updates during A/B comparison
- Consistent dark-themed styling for all control groups, metadata editing controls, format selection, effect toggles, and micro speed adjustment meter
- Effect toggles, speed controls, and micro speed adjustment integrated into Results section interface
- Real-time effect controls and micro speed adjustments without playback interruption

### Branding Elements
- Tagline: "Sound Your Best Everywhere. No matter where your audience is, ensure your sound stands out on all channels."
- Footer text: "Every Beat, Every Note: Mastered with Love."

## Technical Requirements
- All audio processing handled in frontend using Web Audio API
- No backend audio processing required
- Audio files processed entirely client-side
- Real-time audio analysis and visualization
- Seamless audio buffer switching without context reinitialization
- Synchronized playback between original and processed audio streams
- Dynamic control adjustment without audio interruption
- Metadata editing without playback interruption
- Multi-format audio encoding (WAV, MP3, FLAC) using client-side libraries
- Format selection without interrupting playback or processing
- Real-time audio effects processing using Web Audio API nodes:
  - Slow motion via playback rate adjustment
  - Reverb via ConvolverNode with impulse response samples
  - 8D Audio via automated PannerNode modulation
  - Auto-tune via pitch correction algorithms using detected key
- Speed control and micro speed adjustment preservation in exported audio files
- Real-time micro speed adjustment synchronization with visualizers and meters
- App content language: English
