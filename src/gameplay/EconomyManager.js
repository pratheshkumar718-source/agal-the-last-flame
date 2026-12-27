import { COIN_REWARDS } from '../utils/Constants.js';
import { getCharacterDef, getCosmeticDef } from '../player/CharacterRegistry.js';

/**
 * Manages Light Coins, one-time achievement rewards (anti-farming),
 * and permanent character + cosmetic unlocks.
 */
export class EconomyManager {
  constructor(gameState, eventBus) {
    this.state = gameState;
    this.eventBus = eventBus;
  }

  awardOnce(rewardKey, amount, reason) {
    if (!rewardKey || amount <= 0) return false;
    if (this.state.awardedRewards.has(rewardKey)) return false;

    this.state.awardedRewards.add(rewardKey);
    this.state.lightCoins += amount;
    this.state.sessionCoinsEarned += amount;
    this.eventBus.emit('coins:earned', {
      key: rewardKey,
      amount,
      reason,
      balance: this.state.lightCoins
    });
    return true;
  }

  awardLampLit(townId, lampId, isHidden = false) {
    if (isHidden) {
      this.awardOnce(`hidden:${townId}:${lampId}`, COIN_REWARDS.HIDDEN_LAMP, 'Hidden Lamp Discovered');
    } else {
      this.awardOnce(`lamp:${townId}:${lampId}`, COIN_REWARDS.LAMP, 'Lamp Illuminated');
    }
  }

  awardPuzzleSolved(townId, puzzleId) {
    this.awardOnce(`puzzle:${townId}:${puzzleId}`, COIN_REWARDS.PUZZLE, 'Lamp Network Restored');
  }

  awardMissionComplete(townId, missionId) {
    this.awardOnce(`mission:${townId}:${missionId}`, COIN_REWARDS.MISSION, 'Town Mission Completed');
  }

  awardTownComplete(townId) {
    this.awardOnce(`town:${townId}`, COIN_REWARDS.TOWN_COMPLETE, 'Town Restored');
  }

  awardHiddenChallenge(townId) {
    this.awardOnce(`challenge:${townId}`, COIN_REWARDS.HIDDEN_CHALLENGE, 'Hidden Challenge Completed');
  }

  unlockCharacter(charId) {
    const def = getCharacterDef(charId);
    if (!def) return { ok: false, reason: 'Character not found.' };
    if (this.state.unlockedCharacters.has(def.id)) {
      this.state.selectedCharacterId = def.id;
      return { ok: true, alreadyOwned: true };
    }
    if (this.state.lightCoins < def.cost) {
      return { ok: false, reason: `Need ${def.cost - this.state.lightCoins} more Light Coins.` };
    }
    this.state.lightCoins -= def.cost;
    this.state.unlockedCharacters.add(def.id);
    this.state.selectedCharacterId = def.id;
    this.eventBus.emit('character:unlocked', def);
    return { ok: true, def };
  }

  selectCharacter(charId) {
    if (!this.state.unlockedCharacters.has(charId)) return false;
    this.state.selectedCharacterId = charId;
    this.eventBus.emit('character:selected', getCharacterDef(charId));
    return true;
  }

  unlockOrSelectCosmetic(cosmeticId) {
    const def = getCosmeticDef(cosmeticId);
    if (!def) return { ok: false };
    if (this.state.unlockedCosmetics.has(def.id)) {
      this.state.selectedCosmeticId = def.id;
      return { ok: true };
    }
    if (this.state.lightCoins < def.cost) {
      return { ok: false, reason: `Need ${def.cost - this.state.lightCoins} more Light Coins.` };
    }
    this.state.lightCoins -= def.cost;
    this.state.unlockedCosmetics.add(def.id);
    this.state.selectedCosmeticId = def.id;
    return { ok: true, def };
  }
}
