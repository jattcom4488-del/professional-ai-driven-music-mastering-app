import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { MasteringControls, MasteringIntensity, StereoWidening, NoiseReduction } from '../types/audio';

interface MasteringControlsPanelProps {
  controls: MasteringControls;
  onChange: (controls: MasteringControls) => void;
}

export default function MasteringControlsPanel({ controls, onChange }: MasteringControlsPanelProps) {
  const handleIntensityChange = (value: string) => {
    onChange({ ...controls, intensity: value as MasteringIntensity });
  };

  const handleStereoWideningChange = (value: string) => {
    onChange({ ...controls, stereoWidening: value as StereoWidening });
  };

  const handleNoiseReductionChange = (value: string) => {
    onChange({ ...controls, noiseReduction: value as NoiseReduction });
  };

  return (
    <div className="space-y-8">
      {/* Mastering Intensity */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">Mastering Intensity</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Controls compression ratio and overall processing strength
          </p>
        </div>
        <RadioGroup value={controls.intensity} onValueChange={handleIntensityChange}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="low" id="intensity-low" />
              <Label htmlFor="intensity-low" className="cursor-pointer flex-1">Low</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="medium" id="intensity-medium" />
              <Label htmlFor="intensity-medium" className="cursor-pointer flex-1">Medium</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="high" id="intensity-high" />
              <Label htmlFor="intensity-high" className="cursor-pointer flex-1">High</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="highest" id="intensity-highest" />
              <Label htmlFor="intensity-highest" className="cursor-pointer flex-1">Highest</Label>
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* Stereo Widening */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">Stereo Widening</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Adjusts the width of the stereo field
          </p>
        </div>
        <RadioGroup value={controls.stereoWidening} onValueChange={handleStereoWideningChange}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="narrow" id="stereo-narrow" />
              <Label htmlFor="stereo-narrow" className="cursor-pointer flex-1">Narrow</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="standard" id="stereo-standard" />
              <Label htmlFor="stereo-standard" className="cursor-pointer flex-1">Standard</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="wide" id="stereo-wide" />
              <Label htmlFor="stereo-wide" className="cursor-pointer flex-1">Wide</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="widest" id="stereo-widest" />
              <Label htmlFor="stereo-widest" className="cursor-pointer flex-1">Widest</Label>
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* Noise Reduction */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-semibold">Noise Reduction</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Controls the strength of noise gate and reduction
          </p>
        </div>
        <RadioGroup value={controls.noiseReduction} onValueChange={handleNoiseReductionChange}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="low" id="noise-low" />
              <Label htmlFor="noise-low" className="cursor-pointer flex-1">Low</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="medium" id="noise-medium" />
              <Label htmlFor="noise-medium" className="cursor-pointer flex-1">Medium</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="high" id="noise-high" />
              <Label htmlFor="noise-high" className="cursor-pointer flex-1">High</Label>
            </div>
            <div className="flex items-center space-x-2 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer">
              <RadioGroupItem value="highest" id="noise-highest" />
              <Label htmlFor="noise-highest" className="cursor-pointer flex-1">Highest</Label>
            </div>
          </div>
        </RadioGroup>
      </div>
    </div>
  );
}
