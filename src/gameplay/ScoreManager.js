export class ScoreManager {
  static calculateScore({ litLamps, collectibles, elapsedSeconds, flameStability }) {
    const lampPoints = litLamps * 120;
    const relicPoints = collectibles * 350;
    const timeBonus = Math.max(0, Math.round(1500 - elapsedSeconds * 1.5));
    const flameBonus = Math.round(flameStability * 5);
    return lampPoints + relicPoints + timeBonus + flameBonus;
  }
}
