export class FrameScheduler {
  private rafId = 0;
  private continuous = false;
  private disposed = false;
  private lastTs = 0;

  private video: HTMLVideoElement | null = null;
  private videoCallbackId = 0;

  constructor(
    private readonly onFrame: (dt: number) => void,
    private readonly onVideoFrame: () => void,
  ) {}

  invalidate() {
    if (this.disposed) return;
    this.schedule();
  }

  setContinuous(on: boolean) {
    if (this.continuous === on) return;
    this.continuous = on;
    this.lastTs = 0;
    if (on) this.schedule();
  }

  watchVideo(video: HTMLVideoElement | null) {
    this.unwatchVideo();
    if (!video) return;
    this.video = video;
    const tick = () => {
      if (this.disposed || this.video !== video) return;
      this.onVideoFrame();
      this.invalidate();
      this.videoCallbackId = video.requestVideoFrameCallback(tick);
    };
    this.videoCallbackId = video.requestVideoFrameCallback(tick);
  }

  private unwatchVideo() {
    if (this.video && this.videoCallbackId) {
      this.video.cancelVideoFrameCallback(this.videoCallbackId);
    }
    this.video = null;
    this.videoCallbackId = 0;
  }

  private schedule() {
    if (this.rafId || this.disposed) return;
    this.rafId = requestAnimationFrame((ts) => {
      this.rafId = 0;
      if (this.disposed) return;
      const dt = this.lastTs ? (ts - this.lastTs) / 1000 : 0;
      this.lastTs = this.continuous ? ts : 0;
      this.onFrame(dt);
      if (this.continuous) this.schedule();
    });
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.unwatchVideo();
  }
}
