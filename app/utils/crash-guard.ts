// Stops a renderer that crashes as soon as it loads from being reloaded forever.
export default class CrashGuard {
  private crashes: number[] = [];

  constructor(
    private max = 3,
    private periodMs = 60 * 1000
  ) {}

  // Records a crash and tells whether the renderer may be reloaded
  allow(now = Date.now()): boolean {
    this.crashes = this.crashes.filter((time) => now - time < this.periodMs);
    this.crashes.push(now);
    return this.crashes.length <= this.max;
  }
}
