/**
 * Runtime quality governor for the 3D projects cylinder.
 * Never changes quality mid-gesture; drops dimming overlay and cover DPR
 * only if p95 frame time exceeds 24ms across two separate interactions.
 */

export interface ProjectsQualityState {
  dimmingEnabled: boolean;
  lowDpr: boolean;
}

export class ProjectsQualityGovernor {
  private badInteractions = 0;
  private downgraded = false;
  private samples: number[] = [];

  get state(): ProjectsQualityState {
    return {
      dimmingEnabled: !this.downgraded,
      lowDpr: this.downgraded,
    };
  }

  recordFrame(dtMs: number): void {
    if (this.downgraded || dtMs <= 0 || dtMs > 250) return;
    this.samples.push(dtMs);
  }

  endInteraction(): ProjectsQualityState {
    if (this.downgraded || this.samples.length < 8) {
      this.samples = [];
      return this.state;
    }

    const sorted = this.samples.slice().sort((a, b) => a - b);
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    const p95 = sorted[p95Idx];
    this.samples = [];

    if (p95 > 24) {
      this.badInteractions += 1;
      if (this.badInteractions >= 2) {
        this.downgraded = true;
      }
    } else {
      this.badInteractions = 0;
    }

    return this.state;
  }
}
