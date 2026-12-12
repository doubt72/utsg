import { Coordinate } from "../../utilities/commonTypes";
import { formatNation } from "../../utilities/graphics";
import Game from "../Game";
import { GameActionData } from "../GameAction";
import BaseAction from "./BaseAction";

export default class FinishDeployAction extends BaseAction {
  constructor(data: GameActionData, game: Game, index: number) {
    super(data, game, index)
  }

  get type(): string { return "finish_deploy" }

  get htmlValue(): string {
    return `${formatNation(this.game, this.player)} player finished deployment`
  }

  get undoPossible() { return true }

  checkForObservation(nation: string, loc: Coordinate) {
    for (const c of this.map.countersAt(loc)) {
      if (c.hasFeature || c.hasMarker) { continue }
      if (c.unit.playerNation !== nation) {
        this.game.observeNeeded.push(loc)
      }
    }
  }

  mutateGame(): void {
    for (const c of this.map.allCounters) {
      if (c.hasFeature || c.hasMarker) { continue }
      const unit = c.unit
      if (unit.crewed || unit.uncrewedSW) { continue }
      const loc = c.hex as Coordinate
      this.checkForObservation(unit.playerNation, loc)
      for (const h of this.map.hexNeighbors(loc)) {
        if (h) { this.checkForObservation(unit.playerNation, h.coord) }
      }
    }
  }

  undo(): void {
    // Does nothing
  }
}
