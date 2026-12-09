// Defense in depth for personal use only, NOT distributed/per-user production rate limiting.
export class AIBudget {
  private day = "";
  private count = 0;
  private last = -Infinity;
  constructor(private limit: number, private cooldown = 10000) {}
  consume(now = Date.now()) {
    const day = new Date(now).toISOString().slice(0, 10);
    if (day !== this.day) { this.day = day; this.count = 0; this.last = -Infinity; }
    if (this.count >= this.limit || now - this.last < this.cooldown) return false;
    this.count++;
    this.last = now;
    return true;
  }
}
