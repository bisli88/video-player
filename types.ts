
export interface VideoFile {
  url: string;
  name: string;
  id: string; // Generated from name + size for persistence
}

export enum HUDState {
  HIDDEN = 'hidden',
  VISIBLE = 'visible'
}

export interface PlayerSettings {
  playbackRate: number;
  volume: number;
  brightness: number;
  currentTime: number;
}
