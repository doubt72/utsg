import { Coordinate, unitType } from "../../utilities/commonTypes";
import { formatDieResult, formatNation, formatTarget } from "../../utilities/graphics";
import { otherPlayer } from "../../utilities/utilities";
import Game from "../Game";
import { GameActionData, GameActionDiceResult, GameActionUnit } from "../GameAction";
import Unit from "../Unit";
import BaseAction from "./BaseAction";

export default class SniperAction extends BaseAction {
  diceResult: GameActionDiceResult;
  target: GameActionUnit[]

  constructor(data: GameActionData, game: Game, index: number) {
    super(data, game, index)

    this.validate(data.data.target as GameActionUnit[])
    this.validate(data.data.dice_result as GameActionDiceResult[])

    this.diceResult = (data.data.dice_result as GameActionDiceResult[])[0]
    this.target = (data.data.target as GameActionUnit[])
  }

  get type(): string { return "sniper" }

  get htmlValue(): string {
    const nation = formatNation(this.game, otherPlayer(this.player))
    const roll = this.diceResult.result
    const check = this.player === 1 ? this.game.axisSniper?.sniperRoll ?? 0 :
      this.game.alliedSniper?.sniperRoll ?? 0
    return `${nation} sniper check: target ${formatTarget(check)}, rolled ${formatDieResult(roll)}, ${
      roll.result > check ? "no effect" : "sniper hit"
    }`
  }

  get undoPossible() {
    return false
  }

  mutateGame(): void {
    this.game.sniperNeeded = []
    const anims = []
    const roll = this.diceResult.result
    const check = this.player === 1 ? this.game.axisSniper?.sniperRoll ?? 0 :
      this.game.alliedSniper?.sniperRoll ?? 0
    if (roll.result <= check) {
      const loc = new Coordinate(this.target[0].x, this.target[0].y)
      this.game.observeNeeded.push(loc)
      for (const t of this.target) {
        const unit = this.game.findUnitById(t.id) as Unit
        let found = false
        for (const a of anims) {
          if (a.loc.x === loc.x && a.loc.y === loc.y) { found = true; break }
        }
        if (!found) { anims.push({ loc, type: "sniper" })}
        if (!unit.decoy) {
          this.game.addMoraleCheck({ unit, from: [loc], to: loc, incendiary: false, critical: false })
        }
      }
    }
    this.game.moraleChecksNeeded.sort((a, b) => {
      const aVal = a.unit.type === unitType.Leader ? 1 : 0
      const bVal = b.unit.type === unitType.Leader ? 1 : 0
      if (aVal === bVal) { return 0 }
      return aVal > bVal ? 1 : -1
    })
    if (this.game.moraleChecksNeeded.length < 1) { this.game.resetCurrentPlayer() }
    this.game.closeOverlay = true
    this.game.addActionAnimations(anims)
  }
}
