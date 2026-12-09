import { Coordinate, Direction, FeatureType, featureType, hexOpenType, roadType, terrainType, unitType } from "../../../utilities/commonTypes";
import { stackLimit } from "../../../utilities/utilities";
import Game from "../../Game";
import GameAction from "../../GameAction";
import Hex from "../../Hex";
import { ReinforcementItem } from "../../Scenario";
import Unit from "../../Unit";
import { hideObserved } from "../decoy";
import { deployHex } from "../deploy";
import BaseState, { stateType } from "./BaseState";

export default class DeployState extends BaseState {
  turn: number;
  key: string;

  needsDirection: boolean;
  location: Coordinate | undefined;
  direction: Direction | undefined;

  constructor(game: Game, turn: number, key: string) {
    super(game, stateType.Deploy, game.currentPlayer)
    this.needsDirection = false
    this.turn = turn
    this.key = key
    game.refreshCallback(game)
  }

  get actionInProgress(): boolean {
    return false
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  openHex(x: number, y: number) {
    if (this.needsDirection) {
      return hexOpenType.Closed
    }
    const hex = this.map.hexAt(new Coordinate(x, y)) as Hex
    const uf = this.player === 1 ?
      this.game.scenario.alliedReinforcements[this.turn][this.key].counter :
      this.game.scenario.axisReinforcements[this.turn][this.key].counter
    const unit = uf as Unit
    if (!unit.isFeature && unit.decoy) {
      for (const c of this.map.countersAt(hex.coord)) {
        if (c.hasFeature && c.feature.type === featureType.Mines) { return hexOpenType.Closed }
        if (c.hasUnit && !this.samePlayer(c.unit)) { return hexOpenType.Closed }
      }
      for (const h of this.map.hexNeighbors(hex.coord)) {
        if (!h) { continue }
        for (const c of this.map.countersAt(h.coord)) {
          if (c.hasUnit && !this.samePlayer(c.unit)) { return hexOpenType.Closed }
        }
      }
    }
    if (!hex.terrain.move && !hex.road && !hex.railroad) { return false }
    if (!hex.terrain.vehicle && !(hex.road && hex.roadType !== roadType.Path) && !uf.isFeature &&
        unit.isVehicle) {
      if (hex.baseTerrain !== terrainType.Shallow || uf.isFeature || !unit.amphibious) {
        if (!(hex.baseTerrain === terrainType.Forest && !uf.isFeature && unit.isHorse)) {
          return hexOpenType.Closed
        }
      }
    }
    if (hex.terrain.gun === false && !uf.isFeature && (uf.type === unitType.Gun)) { return false }
    if (uf.isFeature) {
      if (!hex.terrain.vehicle) { return hexOpenType.Closed }
      if ([featureType.Bunker, featureType.Foxhole].includes(uf.type as FeatureType)) {
        if (hex.river) { return hexOpenType.Closed }
        if ([
              terrainType.Sand, terrainType.Shallow, terrainType.Marsh, terrainType.Rough, terrainType.Soft
            ].includes(hex.baseTerrain)) {
          return hexOpenType.Closed
        }
      }
      for (const f of this.map.countersAt(hex.coord)) {
        if (f.hasFeature) { return hexOpenType.Closed }
      }
      if ((uf.type === featureType.Mines || uf.type === featureType.Wire)) {
        if (hex.river) { return hexOpenType.Closed }
        if ([terrainType.Shallow, terrainType.Marsh, terrainType.Soft].includes(hex.baseTerrain)) {
          return hexOpenType.Closed
        }
        if (this.map.victoryNationAt(hex.coord)) { return hexOpenType.Closed }
        if (this.map.escapeNationAt(hex.coord)) { return hexOpenType.Closed }
      }
    } else {
      if (unit.size + this.map.sizeAt(hex.coord) > stackLimit) {
        return hexOpenType.Closed
      }
    }
    for (const c of this.map.countersAt(hex.coord)) {
      if (c.hasFeature && c.feature.type === featureType.Fire) { return hexOpenType.Closed }
    }
    const ts = `${this.turn}`
    if (!this.map.alliedSetupHexes || !this.map.axisSetupHexes) { return hexOpenType.Closed }
    const hexes = this.player === 1 ? this.map.alliedSetupHexes[ts] : this.map.axisSetupHexes[ts]
    if (deployHex(hexes, x, y)) {
      let rc = hexOpenType.Open
      const list = this.map.units[hex.coord.y][hex.coord.x]
      const last = list[list.length - 1] as Unit
      if (unit.crewed) {
        if ((last && !last.isFeature && !last.decoy) &&
            ((last.canTow && last.size >= (unit.towSize ?? 0)) || last.canHandle)) {
          rc = hexOpenType.Open
        } else {
          rc = hexOpenType.Red
        }
      } else if (unit.uncrewedSW) {
        if ((last && !last.isFeature && !last.decoy) && last.canCarrySupport &&
            !(last.leader && unit.baseMovement < 0)) {
          rc = hexOpenType.Open
        } else {
          if (unit.decoy && last && last.decoy && last.canCarrySupport) {
            rc = hexOpenType.Open
          } else {
            rc = hexOpenType.Red
          }
        }
      }
      return rc
    }
    return hexOpenType.Closed
  }

  toHex(x: number, y: number) {
    this.location = new Coordinate(x, y)
  }

  dir(dir: Direction) {
    this.direction = dir
  }

  get counter(): ReinforcementItem {
    return this.player === 1 ?
      this.game.scenario.alliedReinforcements[this.turn][this.key] :
      this.game.scenario.axisReinforcements[this.turn][this.key]
  }

  get canSplit(): boolean {
    if (this.counter.x > this.counter.used && !this.counter.counter.isFeature &&
        this.counter.counter.type === unitType.Squad) {
      return true
    }
    return false
  }

  get canJoin(): boolean {
    if (this.counter.x > this.counter.used + 1 && !this.counter.counter.isFeature &&
        (this.counter.counter as Unit).isSplit) {
      return true
    }
    return false
  }

  split() {
    const name = hideObserved(this.game, this.counter.counter) ? "" : this.counter.counter.name
    this.game.executeAction(new GameAction({
      user: this.game.currentUser, player: this.player,
      data: {
        action: "deploy_split_squad", old_initiative: this.game.initiative,
        deploy: [{ turn: this.turn, key: this.key, id: "", name }]
      }
    }, this.game), false)
    this.game.refreshCallback(this.game)
  }

  join() {
    const name = hideObserved(this.game, this.counter.counter) ? "" : this.counter.counter.name
    this.game.executeAction(new GameAction({
      user: this.game.currentUser, player: this.player,
      data: {
        action: "deploy_join_squad", old_initiative: this.game.initiative,
        deploy: [{
          turn: this.turn, key: `${this.key.substring(0, this.key.length - 1)}s`, id: "", name
        }]
      }
    }, this.game), false)
    this.game.refreshCallback(this.game)
  }

  finish() {
    if (!this.location) { return }
    const name = hideObserved(this.game, this.counter.counter) ?
      this.counter.counter.typeName : this.counter.counter.name
    const id = `uf-${this.game.actions.length}`
    const action = new GameAction({
      user: this.game.currentUser,
      player: this.player,
      data: {
        action: "deploy", old_initiative: this.game.initiative,
        path: [{ x: this.location.x, y: this.location.y, facing: this.direction }],
        deploy: [{ turn: this.turn, key: this.key, id, name }]
      }
    }, this.game)
    // Only clears state and "finishes" if all counters deployed
    this.game.executeAction(action, false)
    if (this.counter.x === this.counter.used) {
      this.game.cancelAction()
    }
  }
}
