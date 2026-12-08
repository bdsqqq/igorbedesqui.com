/** Test-only globals the specs inject into pages through `addInitScript`/`evaluate`. */
export {};

declare global {
  interface SurfaceSample {
    opacity: number;
    scale: number;
    transformScale: number;
  }
  interface SurfaceFrame extends SurfaceSample {
    kind: string | null;
    phase: string;
    count: number;
  }
  interface SurfaceImageFrame {
    time: number;
    width: number;
    height: number;
    x: number;
    y: number;
    complete: boolean;
    naturalWidth: number;
  }
  interface SurfaceRecord {
    kind: string | null;
    phase: string;
    samples: SurfaceSample[];
    animations: {
      type: string;
      duration: number | string | CSSNumericValue | undefined;
      keyframes: ComputedKeyframe[];
    }[];
  }

  interface CopyLayerSample {
    opacity: number;
    scale: number;
    blur: number;
    center: number[];
  }
  interface CopyFrame {
    success: boolean;
    effects: {
      duration: number | string | CSSNumericValue | undefined;
      keyframes: ComputedKeyframe[];
    }[];
    samples: CopyLayerSample[][];
  }

  interface Window {
    __migrationClipboard: string[];
    clipboardEvidence: { writes: string[]; reject: boolean };
    copyFrames: CopyFrame[];
    denyCopy?: boolean;
    __surfaceTrigger: HTMLElement;
    __surfaceProbe?: {
      records: SurfaceRecord[];
      frames: SurfaceFrame[];
      images: SurfaceImageFrame[];
      reopen: boolean;
      stop: () => void;
    };
  }
}
