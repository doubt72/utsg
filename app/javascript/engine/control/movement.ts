import { Coordinate, Direction, hexOpenType, HexOpenType, roadType } from "../../utilities/commonTypes"
import { hexDistance, normalDir } from "../../utilities/utilities"
import MoveAction from "../actions/MoveAction"
import Counter from "../Counter"
import Game from "../Game"
import { gameActionAddActionType } from "../GameAction"
import Hex from "../Hex"
import Map from "../Map"
import Unit from "../Unit"
import MoveState from "./state/MoveState"

export function mapSelectMovement(game: Game, roadMove: boolean): number {
  const map = game.scenario.map
  const road = allAlongRoad(map)
  const selection = game.moveState.selection[0].counter
  const next = selection.children[0]
  const allRoad = road && roadMove && !selection.unit.isWheeled &&
                  !(next && next.unit.crewed) ? 1 : 0
  let move = selection.unit.currentMovement as number
  if (game.moveState.rushing) { move = Math.floor(move / 2) }
  move += allRoad
  if (selection.unit.canCarrySupport) {
    let minLdrMove = 99
    let minInfMove = 99
    let nonDecoyInf = false
    let nonDecoyLdr = false
    for(const sel of game.moveState.selection) {
      let check = false
      if (game.moveState.addActions) {
        for (const add of game.moveState.addActions) {
          if (add.type === gameActionAddActionType.Drop && add.id === sel.id) {
            check = true
            continue
          }
        }
      }
      if (check) { continue }
      const u = sel.counter.unit
      let iMove = u.currentMovement as number
      if (game.moveState.rushing) { iMove = Math.floor(iMove / 2) }
      if (u.children.length > 0) {
        const child = u.children[0]
        if (child.crewed) { iMove = child.baseMovement }
        if (child.uncrewedSW) { iMove += child.baseMovement }
        if (child.uncrewedSW && u.leader) { iMove -= 2 }
      }
      if (u.canCarrySupport && !u.leader && iMove < minInfMove) { minInfMove = iMove }
      if (u.leader && iMove < minLdrMove) { minLdrMove = iMove }
      if (u.leader) {
        if (!u.decoy) { nonDecoyLdr = true }
      } else {
        if (!u.decoy) { nonDecoyInf = true }
      }
    }
    if (minLdrMove === 99 || (!nonDecoyLdr && nonDecoyInf)) {
      move = minInfMove + allRoad
    } else {
      minInfMove += 1
      move = (minInfMove < minLdrMove ? minInfMove : minLdrMove) + allRoad
    }
  }
  if (allRoad === 1 && move === 1) { return 0 }
  return move
}

export function movementPastCost(map: Map, target: Unit): number {
  const game = map.game
  const move = game?.moveState as MoveState
  const length = move.path.length
  let pastCost = 0
  move.addActions.forEach(a => pastCost += a.cost)
  for (let i = 0; i < length - 1; i++) {
    const p1 = move.path[i]
    const p2 = move.path[i+1]
    const loc1 = new Coordinate(p1.x, p1.y)
    const loc2 = new Coordinate(p2.x, p2.y)
    const counters = map.countersAt(loc2)
    for (const c of counters) {
      if (c.hasFeature && c.feature.currentMovement === "A") { return target.currentMovement }
    }
    pastCost += movementCost(map, loc1, loc2, target, i)
  }
  return pastCost
}

export function movementCost(
  map: Map, from: Coordinate, to: Coordinate, target: Unit, index: number = -1
): number {
  const hexFrom = map.hexAt(from) as Hex;
  if (from.x === to.x && from.y === to.y) {  // When rotating in place
    if (hexFrom.road) {
      if (target.isVehicle && hexFrom.roadType !== roadType.Path) { return 1 }
    }
    // all of these casts should have already been checked before we get here
    return hexFrom.terrain.move as number
  }
  for (const f of map.countersAt(from)) {
    if (f.hasFeature && f.feature.currentMovement === "A") { return 99 }
  }
  const hexTo = map.hexAt(to) as Hex;
  const terrFrom = hexFrom.terrain
  const terrTo = hexTo.terrain
  let cost = terrTo.move as number
  const dir = map.relativeDirection(from, to) as Direction
  if (!terrTo.move && dir && alongRailroad(hexFrom, hexTo, dir)) { cost = 2 }
  const roadMove = dir ? alongRoad(hexFrom, hexTo, dir) : false
  if (target.isWheeled && roadMove) {
    cost = 0.5
  } else if (target.isTracked && roadMove) {
    cost = 1
  } else if (dir && alongRoad(
        hexFrom, hexTo, dir, target.infantryTarget || (target.isCavalry && target.name === "Bicycle"
      ))) {
    cost = 1
  }
  if (allAlongRoad(map, index) && (map.game?.moveState.path.length ?? 0) > 1 && !roadMove) {
    if (!target.isVehicle || hexFrom.roadType !== roadType.Path) {
      if (terrFrom.move && terrTo.move && terrFrom.move > terrTo.move && hexFrom.road) {
        cost = terrFrom.move
      }
    }
  }
  if (hexFrom.border && dir && hexFrom.borderEdges?.includes(dir)) {
    cost += terrFrom.borderMove as number
  }
  if (hexTo.border && dir && hexTo.borderEdges?.includes(normalDir(dir+3))) {
    cost += terrTo.borderMove as number
  }
  if (hexFrom.river && dir && !alongStream(hexFrom, hexTo, dir) && !roadMove) {
    cost += hexFrom.terrain.outMove
  }
  if (hexTo.river && dir && !alongStream(hexFrom, hexTo, dir) && !roadMove) {
    cost += hexTo.terrain.inMove
  }
  if (dir && alongStream(hexFrom, hexTo, dir)) {
    cost += hexTo.terrain.alongMove
  }
  if (dir && hexTo.elevation > hexFrom.elevation) {
    cost += 1
  }
  if (dir && target.rotates && normalDir(dir + 3) === map.game?.moveState.lastPath?.facing) {
    cost *= 2
  }
  return cost
}

export function showLaySmoke(game: Game): boolean {
  const move = game.moveState
  if (!move) { return false }
  if (move.loading || move.dropping) { return false }
  let smoke = false
  for (const s of move.selection) {
    if (s.counter.unit.smokeCapable && !s.counter.unit.targetedRange && !s.counter.unit.offBoard &&
        !s.counter.unit.parent) {
      smoke = true
      break
    }
  }
  if (!smoke) { return false }
  if (movementPastCost(
    game.scenario.map, move.selection[0].counter.unit) >= mapSelectMovement(game, false) - 1
  ) {
    return false
  }
  return true
}

export function showDropMove(game: Game): boolean {
  const state = game.moveState
  if (state.loading || state.smoke) { return false }
  return dropUnitCounters(game).length > 0
}

export function showLoadMove(game: Game): boolean {
  const move = game.moveState
  if (!move.selection || move.smoke || move.dropping) { return false }
  for (const s of move.selection) {
    if (canLoadUnit(game, s.counter.unit, move.selection.length > 1)) { return true }
  }
  return false
}

export function showLoadedDisambiguate(game: Game): boolean {
  let count = 0
  const move = game.moveState
  if (!move.selection || move.smoke || move.dropping) { return false }
  for (const s of move.selection) {
    const lCount = loadUnitCounters(game, s.counter.unit, move.selection.length > 1).length
    if (lCount > count) { count = lCount }
  }
  return count > 1
}

export function canBeLoaded(game: Game, target: Unit): boolean {
  let unit = game.moveState.loader?.unit as Unit
  if (!unit) { unit = game.moveState.selection[0].counter.unit as Unit }
  const path = game.moveState.path
  if (target.crewed && path && path.length > 1) { return false }
  if (target.crewed && game.moveState.rushing) { return false }
  const extra = target.uncrewedSW ? target.baseMovement : 0
  const move = game.moveState.rushing ? Math.floor(unit.currentMovement/2) : unit.currentMovement
  return unit.canCarry(target) && movementPastCost(game.scenario.map, unit) <= move - 1 + extra
}

export function canLoadUnit(game: Game, unit: Unit, multi: boolean): boolean {
  return loadUnitCounters(game, unit, multi).length > 0
}

export function loadUnitCounters(game: Game, unit: Unit, multi: boolean): Counter[] {
  const rc: Counter[] = []
  const lastPath = game.moveState.lastPath
  if (!lastPath || unit.decoy) { return [] }
  const counters = game.scenario.map.countersAt(new Coordinate(lastPath.x, lastPath.y))
  for (const c of counters) {
    if (c.hasFeature || c.unit.selected || c.unit.loadedSelected) { continue }
    const path = game.moveState.path
    if (c.unit.crewed && path && path.length > 1) { continue }
    if (c.unit.crewed && game.moveState.rushing) { continue }
    if (c.unit.parent || c.unit.decoy) { continue }
    const extra = c.unit.uncrewedSW ? c.unit.baseMovement : 0
    const move = game.moveState.rushing ? Math.floor(unit.currentMovement/2) : unit.currentMovement
    if (unit.canCarry(c.unit, !multi) && movementPastCost(game.scenario.map, unit) <= move - 1 + extra) {
      if (!c.unit.loadedSelected) { rc.push(c) }
    }
  }
  return rc
}

export function dropUnitCounters(game: Game): Counter[] {
  const selection = game.moveState.selection
  const inf: Counter[] = []
  const loaded: Counter[] = []

  if (!selection || selection.length < 2) { return [] }

  for (const s of selection) {
    const unit = s.counter.unit
    if (unit.dropSelected) { continue }
    if (unit.canCarrySupport && !unit.parent) {
      if (game.moveState.path.length === 1) { continue }
      if (mapSelectMovement(game, true) <= movementPastCost(game.scenario.map, unit)) { continue }
      inf.push(s.counter)
    }
    if (unit.parent && mapSelectMovement(game, true) > movementPastCost(game.scenario.map, unit.parent)) {
      if (!unit.decoy && !unit.parent.decoy) { loaded.push(s.counter) }
    }
  }
  const rc: Counter[] = []
  if (inf.length > 1) {
    for (const i of inf) { rc.push(i) }
  }
  for (const l of loaded) { rc.push(l) }
  return rc
}

export function alongRoad(from: Hex, to: Hex, dir: Direction, pathOk: boolean = false): boolean {
  if (from.coord.x === to.coord.x && from.coord.y === to.coord.y && to.road) { return true }
  if (!from.road || !to.road || !rotateRoads(to)?.includes(normalDir(dir + 3)) ||
      !rotateRoads(from)?.includes(dir)) {
    return false
  }
  if (pathOk) { return true }
  if (from.roadType === roadType.Path || to.roadType === roadType.Path) {
    return false
  }
  return true
}

export function alongRailroad(from: Hex, to: Hex, dir: Direction,): boolean {
  if (from.coord.x === to.coord.x && from.coord.y === to.coord.y) { return true }
  if (!from.railroad || !to.railroad || !to.railroadDirections || !from.railroadDirections) {
    return false
  }
  for (const trr of to.railroadDirections) {
    for (const frr of from.railroadDirections) {
      if (trr.includes(normalDir(dir + 3)) && frr.includes(dir)) {
        return true
      }
    }
  }
  return false
}

export function alongStream(from: Hex, to: Hex, dir: Direction): boolean {
  if (!from.river || !to.river || !to.riverDirections?.includes(normalDir(dir + 3)) ||
      !from.riverDirections?.includes(dir)) {
    return false
  }
  return true
}

export function smokeOpenHex(map: Map, from: Coordinate, to: Coordinate, selection: Unit): HexOpenType {
  const distance = hexDistance(from, to)
  const past = movementPastCost(map, selection)
  const move = mapSelectMovement(map.game as Game, false)
  if (distance < 2 && move > past + 1) { return 2 }
  return hexOpenType.Closed
}

export function showMoveEscape(game: Game): boolean {
  if (!game.gameState) { return false }
  if (game.currentPlayer === 1 && !game.scenario.specialRules.includes("allied_escape")) { return false }
  if (game.currentPlayer === 2 && !game.scenario.specialRules.includes("axis_escape")) { return false }
  const lp = game.moveState.lastPath
  const loc = new Coordinate(lp.x, lp.y)
  const unit = game.moveState.selection[0].counter.unit
  const past = movementPastCost(game.scenario.map, unit)
  const move = mapSelectMovement(game, false)

  if (past >= move) { return false }
  if (unit.currentMovement === 0) { return false }
  if (unit.decoy) { return false }
  for (const e of game.scenario.map.escapeHexes) {
    if (e.x === loc.x && e.y === loc.y && game.currentPlayer === e.player) { return true }
  }
  return false
}

export function rollbackAddActions(
  map: Map, from: Coordinate, to: Coordinate, id: string,
): void {
  map.moveUnit(from, to, id)
  if (!map.game) { return }
  let move: MoveAction | undefined = undefined
  for (let i = map.game.lastActionIndex; i >= 0; i--) {
    const action = map.game.actions[i]
    if (action.type === "move" || action.type === "rush") { move = action as MoveAction; break }
  }
  if (!move) { return }
  let index = 0
  for (let i = 0; i < move.path.length; i++) {
    const path = move.path[i]
    if (path.x === to.x && path.y === to.y) { index = i; break }
  }
  for (const a of move.addAction) {
    if (a.index > index) {
      if (a.type === gameActionAddActionType.VP) {
        map.toggleVP(new Coordinate(a.x, a.y))
      } else if (a.type === gameActionAddActionType.Load && a.parent_id === id) {
        map.dropUnit(to, new Coordinate(a.x, a.y), a.id as string)
      } else if (a.type === gameActionAddActionType.Drop && a.parent_id === id) {
        map.loadUnit(new Coordinate(a.x, a.y), to, a.id as string, id)
      } else if (a.type === gameActionAddActionType.Smoke) {
        // Not supported; smoke stays (we don't account for this for reaction fire anyway)
        // ...This is so complicated it would take refactoring of add actions to keep track of
        // smoke amounts to roll back; reaction fire complications are closer to being insane

        // By rule/fiat, just going to say: smoke lays just happen before reaction fire regardless
      }
    }
  }
}

function allAlongRoad(map: Map, index: number = -1): boolean {
  const game = map.game as Game
  if (game.moveState.addActions.filter(a => a.cost > 0).length > 0) { return false }
  const length = index >= 0 ? index + 1 : game.moveState.path.length
  for (let i = 0; i < length - 1; i++) {
    const p1 = game.moveState.path[i]
    const p2 = game.moveState.path[i+1]
    const loc1 = new Coordinate(p1.x, p1.y)
    const loc2 = new Coordinate(p2.x, p2.y)
    if (!alongRoad(
      map.hexAt(loc1) as Hex, map.hexAt(loc2) as Hex, map.relativeDirection(loc1, loc2) as Direction
    )) {
      return false
    }
  }
  return true
}

function rotateRoads(hex: Hex) {
  if (!hex.roadDirections) { return undefined }
  return hex.roadDirections.map(d => normalDir(d + (hex.roadRotation ?? 0)))
}
