/**
 * Background music controller playing the user's uploaded MP3 across all sections.
 * Never autoplays without user interaction.
 */
class RomanticAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private isMuted = false;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.audio) {
      this.audio = new Audio("/audio/background-2027.mp3");
      this.audio.loop = true;
      this.audio.preload = "auto";
      this.audio.volume = 0.55;
      this.audio.muted = this.isMuted;
    }
    return this.audio;
  }

  public start(): void {
    const audio = this.ensureAudio();
    if (!audio) return;
    audio.muted = this.isMuted;
    if (!this.isPlaying) {
      const p = audio.play();
      if (p !== undefined) {
        p.then(() => {
          this.isPlaying = true;
        }).catch(() => {
          this.isPlaying = false;
        });
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.audio) {
      this.audio.muted = muted;
    }
  }

  public toggleMute(): boolean {
    const audio = this.ensureAudio();
    if (!this.isPlaying && audio) {
      this.isMuted = false;
      audio.muted = false;
      this.start();
      return false;
    }
    this.isMuted = !this.isMuted;
    if (audio) {
      audio.muted = this.isMuted;
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public dispose(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = "";
      this.audio = null;
    }
    this.isPlaying = false;
  }
}

export const romanticAudio = new RomanticAudioEngine();
