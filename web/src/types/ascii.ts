export interface AsciiPortraitData {
  cols: number;
  rows: number;
  cellAspect: number;
  imageWidth: number;
  imageHeight: number;
  gradient: string;
  chars: string[];
  colorsHex: string[];
  brightness: number[][];
}

export type SectionId =
  | "opening"
  | "eyes"
  | "memory"
  | "heart"
  | "message"
  | "final";
