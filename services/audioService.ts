

type AudioListener = (playing: boolean) => void;

export class AudioService {
  private static audio: HTMLAudioElement | null = null;
  private static listeners: AudioListener[] = [];
  private static isPlaying = false;

  static subscribe(listener: AudioListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private static notify() {
    this.listeners.forEach(l => l(this.isPlaying));
  }

  static play(src: string) {
    this.stop();

    this.audio = new Audio(src);
    this.audio.onended = () => {
      this.isPlaying = false;
      this.notify();
    };

    this.audio.play()
      .then(() => {
        this.isPlaying = true;
        this.notify();
      })
      .catch(e => console.error("Audio playback failed:", e));
  }

  static stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    this.isPlaying = false;
    this.notify();
  }

  static preview(src: string) {
    this.stop(); // Stop any current audio
    this.play(src);
  }
}
