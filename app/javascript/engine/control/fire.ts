import {
  baseTerrainType, Coordinate, Direction, featureType, sponsonType, terrainType, weatherType
} from "../../utilities/commonTypes";
import { los, losHexPath } from "../../utilities/los";
import { hexDistance, normalDir } from "../../utilities/utilities";
import MoveAction from "../actions/MoveAction";
import Counter from "../Counter";
import Feature from "../Feature";
import Game from "../Game";
import { GameActionPath } from "../GameAction";
import Hex from "../Hex";
import Map from "../Map";
import Unit from "../Unit";
import { dataForSpotting } from "./spotting";
import { StateSelection } from "./state/BaseState";

export function leadershipRange(game: Game): number | false {
  const init = game.fireState.initialSelection[0]
  let leadership = -1
  for (const sel of game.fireState.selection) {
    const unit = sel.counter.unit
    if (unit.leader && sel.x === init.x && sel.y === init.y) {
      if (unit.currentLeadership > leadership) { leadership = unit.currentLeadership }
    }
  }
  return leadership < 0 ? false : leadership
}

export function canMultiSelectFire(game: Game, x: number, y: number, unit: Unit): boolean {
  if (unit.targetedRange || unit.isVehicle || unit.incendiary) { return false }
  if (unit.areaFire) { return false }
  if (unit.canCarrySupport && unit.parent) { return false }
  if (unit.leader) { return true }
  if (unit.uncrewedSW && unit.parent) { return true }
  if (unit.children.length > 0 && !unit.children[0].targetedRange &&
      (unit.children[0].isNormal || unit.children[0].isTired || (unit.children[0].isActivated &&
       unit.isActivated))) { return true }
  const counters = game.scenario.map.countersAt(new Coordinate(x, y))
  for (const c of counters) {
    if (c.hasUnit && c.unit.id !== unit.id && c.unit.leader) { return true }
  }
  return false
}

export function canToggleSponson(unit: Unit, sponson: boolean): boolean {
  if (!unit.sponson) { return false }
  if (sponson && (unit.jammed || unit.weaponDestroyed)) {
    return false
  } else if (!sponson && (unit.sponsonJammed || unit.sponsonDestroyed)) {
    return false
  }
  return true
}

export function rapidFire(game: Game): boolean {
  for (const sel of game.fireState.selection) {
    if (sel.counter.unit.sponson && game.fireState.sponson) {
      return false
    } else {
      if (!sel.counter.unit.rapidFire && !sel.counter.unit.leader) { return false }
    }
  }
  return true
}

export function sortReactionTargets(game: Game) {
  const action = game.lastSignificantAction as MoveAction
  if (action && ["move", "rush"].includes(action.type)) {
    game.fireState.targetSelection.sort((a, b) => {
      let ai = -1
      let bi = -1
      for (let i = 0; i < action.path.length; i++) {
        const path = action.path[i]
        if (a.x === path.x && a.y == path.y) { ai = i }
        if (b.x === path.x && b.y == path.y) { bi = i }
      }
      return ai - bi
    })
  }
}

export function areaFire(game: Game) {
  const init = game.fireState.initialSelection[0]
  if (init.counter.unit.sponson && game.fireState.sponson) {
    if (init.counter.unit.sponson.type !== sponsonType.Flame) { return false }
  } else {
    if (init.counter.unit.areaFire) { return true }
    if (init.counter.unit.targetedRange) { return false }
  }
  return true
}

export function unTargetSelectExceptChain(game: Game, x: number, y: number) {
  const hexes = [new Coordinate(x, y)]

  let check = true
  let count = 0
  while(check) {
    if (count++ > 999) {
      console.log("aborting possible infinite loop in unTargetSelectExceptChain")
      break
    }
    check = false
    for (const sel of game.fireState.targetSelection) {
      let hexCheck = false
      for (const hex of hexes) {
        if (hex.x === sel.x && hex.y === sel.y) {
          hexCheck = true
          break
        }
      }
      if (!hexCheck) {
        let minDist = 99
        for (const hex of hexes) {
          const dist = hexDistance(hex, new Coordinate(sel.x, sel.y))
          if (dist < minDist) { minDist = dist }
        }
        if (minDist === 1) {
          hexes.push(new Coordinate(sel.x, sel.y))
          check = true
          break
        }
      }
    }
  }
  const units = game.scenario.map.allUnits
  for (const u of units) {
    check = false
    for (const h of hexes) {
      const hex = u.hex as Coordinate
      if (h.x === hex.x && h.y === hex.y) {
        check = true
        break
      }
    }
    if (!check && u.unit.targetSelected) { game.scenario.map.targetSelect(u.unit) }
  }
}

export function refreshTargetSelection(game: Game) {
  const targets = []
  const coords = []
  const units = game.scenario.map.allUnits
  for (const u of units) {
    const hex = u.hex as Coordinate
    if (u.unit.targetSelected) {
      targets.push({ x: hex.x, y: hex.y, id: u.unit.id, name: u.unit.name, counter: u })
      let check = false
      for (const c of coords) {
        if (c.x === hex.x && c.y === hex.y) { check = true; break }
      }
      if (!check) { coords.push(new Coordinate(hex.x, hex.y)) }
    }
  }
  game.fireState.targetSelection = targets
  game.fireState.targetHexes = coords
}

export function fireHindranceAll(
  game: Game, source: StateSelection[], targetHexes: Coordinate[],
): boolean | number {
  let hindrance = -1
  for (let i = 0; i < source.length; i++) {
    const sel = source[i]
    for (let j = 0; j < targetHexes.length; j++) {
      const targ = targetHexes[j]
      const check = los(game.scenario.map, new Coordinate(sel.x, sel.y), targ)
      if (check !== true && check !== false && Number(check.value) > hindrance) {
        hindrance = Number(check.value)
      }
      if (check === true && hindrance < 0) { hindrance = 0 }
    }
  }
  return hindrance < 0 ? false : hindrance
}

export function fireHindrance(
  game: Game, source: StateSelection[], to: Coordinate
): number {
  let hindrance = -1
  for (let i = 0; i < source.length; i++) {
    const sel = source[i]
    const check = los(game.scenario.map, new Coordinate(sel.x, sel.y), to)
    if (check !== true && check !== false && Number(check.value) > hindrance) {
      hindrance = Number(check.value)
    }
    if (check === true && hindrance < 0) { hindrance = 0 }
  }
  return hindrance < 0 ? 0 : hindrance
}

export function firepower(
  game: Game, source: StateSelection[], target: Unit, to: Coordinate, sponson: boolean, wire: boolean[]
): { fp: number, why: string[] } {
  const why: string[] = []
  let fp = 0
  for (let i = 0; i < source.length; i++) {
    const sel = source[i]
    const sunit = sel.counter.unit
    const dist = hexDistance(new Coordinate(sel.x, sel.y), to)
    if (sponson && sunit.sponson) {
      if (sunit.sponson.range >= dist) { fp += sunit.sponson.firepower}
    } else {
      const leadership = (sunit.targetedRange || sunit.offBoard) && !sunit.isVehicle ? 0 :
        leadershipAt(game, new Coordinate(sel.x, sel.y), sunit.playerNation)
      if (sunit.currentRange >= dist || sunit.offBoard) {
        fp += sunit.currentFirepower / (wire[i] ? 2 : 1) + leadership
      }
    }
  }
  why.push(`base firepower ${fp}`)
  if (source.length === 1) {
    const sunit = source[0].counter.unit
    if (sunit.antiTank && (target.canCarrySupport)) {
      fp = Math.floor(fp/2)
      why.push("- halved: antitank vs. soft target")
    }
    if (target.armored && (sunit.fieldGun || (sunit.areaFire && !sunit.antiTank)) && !sunit.incendiary) {
      fp = Math.floor(fp/2)
      why.push("- halved: high-explosive vs. armor")
    }
    if (sunit.isImmobilized && (!sunit.turreted || sponson)) {
      fp = Math.floor(fp/2)
      why.push("- halved: vehicle immobilized")
    }
    if (sunit.turreted && sunit.isTurretJammed && !sponson) {
      fp = Math.floor(fp/2)
      why.push("- halved: turret jammed")
    }
  }
  return { fp, why }
}

export function leadershipAt(game: Game, at: Coordinate, player: string): number {
  const counters = game.scenario.map.countersAt(at)
  let leadership = 0
  for (const c of counters) {
    if (!c.hasUnit) { continue }
    const unit = c.unit
    if (unit.leader && unit.playerNation === player) {
      if (unit.currentLeadership > leadership) { leadership = unit.currentLeadership }
    }
  }
  return leadership
}

export function untargetedModifiers(
  game: Game, source: StateSelection[], targets: StateSelection[], path: GameActionPath[],
  reaction: boolean,
): { mod: number, why: string[] } {
  const why: string[] = []
  let mod = 0
  let lthalf = true
  let adj = true
  let elev = -1
  let tired = false
  let rapid = false
  let intense = false
  const map = game.scenario.map
  const first = targets[0].counter.hex as Coordinate
  for (let i = 0; i < source.length; i++) {
    const sel = source[i]
    const sunit = sel.counter.unit
    for (let j = 0; j < targets.length; j++) {
      const targ = targets[j]
      const from = new Coordinate(sel.x, sel.y)
      const to = new Coordinate(targ.x, targ.y)
      const dist = hexDistance(from, to)
      if (dist > sunit.currentRange/2 && !sunit.leader) { lthalf = false }
      if (dist > 1) { adj = false }
      const check = (map.hexAt(to) as Hex).elevation - (map.hexAt(from) as Hex).elevation
      if (check === 0 && elev < 0) { elev = 0 }
      if (check > 0) { elev = 1}
      if (sunit.isTired) { tired = true }
      if (sunit.isActivated) { intense = true }
      if (j > 0 && !rapid) {
        if (to.x !== first.x || to.y !== first.y) { rapid = true }
      }
    }
  }
  if (adj) {
    mod -= 3
    why.push("- minus 3 for adjacent")
  } else if (lthalf) {
    mod -= 1
    why.push("- minus 1 for half range or less")
  }
  if (elev > 0 ) {
    mod += 1
    why.push("- plus 1 for firing uphill")
  }
  if (elev < 0 ) {
    mod -= 1
    why.push("- minus 1 for firing downhill")
  }
  if (tired) {
    mod += 1
    why.push("- plus 1 for tired")
  }
  if (reaction) {
    mod -= 1
    why.push("- minus 1 for reaction fire")
  }
  if (rapid) {
    mod += 1
    why.push("- plus 1 for rapid fire")
  }
  if (intense) {
    mod += 2
    why.push("- plus 2 intensive fire")
  }
  if (source[0].counter.unit.turreted && path.length > 1) {
    mod += 1
    why.push("- plus 1 for moving the turret")
  }
  if ([weatherType.Rain, weatherType.Sand, weatherType.Dust].includes(map.currentWeather)) {
    mod += 1
    why.push("- plus 1 for current weather")
  }
  if ([weatherType.Snow, weatherType.Fog].includes(map.currentWeather)) {
    mod += 2
    why.push("- plus 2 for current weather")
  }
  if (map.night) {
    mod += 1
    why.push("- plus 1 for night")
  }
  return { mod, why }
}

export function rangeMultiplier(
  map: Map, source: Counter, target: Coordinate, sponson: boolean, turretMoved: boolean,
  reaction: boolean
): { mult: number, why: string[] } {
  const why: string[] = []
  let mult = source.unit.noBonus ? 3 : 4
  why.push(`- base multiplier ${mult}`)
  if (source.unit.offBoard) {
    mult = 5
    why[why.length - 1] = "- base multiplier 5 (radio)"
    const leadership = source.unit.parent?.leadership ? source.unit.parent.leadership : undefined
    if (leadership && !source.unit.noBonus) {
      mult -= leadership
      why.push(`- minus leadership ${leadership}`)
    }
    if (source.unit.noBonus) {
      mult = 4
      why[why.length - 1] = "- base multiplier 4 (air strike)"
    }
  } else if (!source.unit.noBonus && source.unit.crewed) {
    const handling = source.unit.parent?.gunHandling ? source.unit.parent.gunHandling : undefined
    if (handling) {
      mult -= handling
      why.push(`- minus gun handling ${handling}`)
    }
  }
  if (source.unit.turreted && !sponson) {
    if (source.unit.isTurretJammed) {
      mult += 1
      why.push("- plus 1 for jammed turret")
    }
  } else {
    if (source.unit.isImmobilized) {
      mult += 1
      why.push("- plus 1 for immobilized")
    }
  }
  if (source.unit.eliteCrew) {
    mult -= source.unit.eliteCrew
    if (source.unit.eliteCrew > 0) { why.push("- minus 1 for elite crew") }
    if (source.unit.eliteCrew < 0) { why.push("- plus 1 for green crew") }
  }
  const eFrom = (map.hexAt(source.hex as Coordinate) as Hex).elevation
  const eTo = (map.hexAt(target) as Hex).elevation
  if (eFrom > eTo && !source.unit.offBoard) {
    if (source.unit.areaFire) {
      mult += 1
      why.push("- plus 1 for different elevation")
    } else {
      mult -= 1
      why.push("- minus 1 for firing downhill")
    }
  }
  if (eFrom < eTo && !source.unit.offBoard) {
      mult += 1
      why.push("- plus 1 for firing uphill")
  }
  if (source.unit.isActivated) {
      mult += 1
      why.push("- plus 1 for intensive fire")
  }
  if (reaction) {
      mult -= 1
      why.push("- minus 1 for reaction fire")
  }
  if (source.unit.isTired) {
      mult += 1
      why.push("- plus 1 for tired")
  }
  if (turretMoved) {
      mult += 1
      why.push("- plus 1 for moving the turret")
  }
  if ([weatherType.Rain, weatherType.Sand, weatherType.Dust].includes(map.currentWeather)) {
    mult += 1
    why.push("- plus 1 for current weather")
  }
  if ([weatherType.Snow, weatherType.Fog].includes(map.currentWeather)) {
    mult += 2
    why.push("- plus 2 for current weather")
  }
  if (map.night) {
    mult += 1
    why.push("- plus 1 for night")
  }
  if (map.game && sponson && source.unit.sponsonSpotting) {
    const data = dataForSpotting(map.game, source.unit.sponsonSpotting)
    if (target.x === data?.target.x && target.y === data.target.y) {
      mult -= data.level
      why.push(`- minus ${data.level} for spotting`)
    }
  }
  if (map.game && !sponson && source.unit.spotting) {
    const data = dataForSpotting(map.game, source.unit.spotting)
    if (target.x === data?.target.x && target.y === data.target.y) {
      mult -= data.level
      why.push(`- minus ${data.level} for spotting`)
    }
  }
  if (mult < 1) { mult = 1 }
  return { mult, why }
}

export function armorAtArc(
  game: Game, target: Unit, from: Coordinate, to: Coordinate, turret: boolean
): [string, number] {
  if (!target.rotates || !target.armored) { return ["none", -1] }
  const armor = turret ? target.turretArmor as number[] : target.hullArmor as number[]
  const arc = hitFromArc(game, target, from, to, turret)
  return [["front", "side", "back"][arc], armor[arc]]
}

export function armorHitModifiers(
  game: Game, source: Unit, target: Unit, from: Coordinate, to: Coordinate, turret: boolean
): { mod: number, why: string[] } {
  const why: string[] = []
  let mod = 0
  if (hitFromArc(game, target, from, to, turret) === 1 && !turret) {
    mod -= 2
    why.push("- minus 2 for targeting side of hull")
  }
  if (target.isImmobilized || target.isAbandoned) {
    mod -= 2
    why.push(`- minus 2 for target immobilized`)
  }
  const dist = hexDistance(from, to)
  if (dist < 2 ) {
    mod -= 3
    why.push("- minus 3 for point-blank range")
  } else if (dist <= Math.floor(source.currentRange/2) ) {
    mod -= 1
    why.push("- minus 1 for half range or less")
  }
  return { mod, why }
}

export function moraleModifiers(
  game: Game, target: Unit, from: Coordinate[], to: Coordinate, incendiary: boolean
): { mod: number, why: string[] } {
  const why: string[] = []
  let mod = -target.currentMorale
  // Calculated live as part of current morale, but display help slightly differently
  why.push(`- minus morale ${target.currentMorale + (target.pinned ? 1 : 0)}`)
  if (!target.leader) {
    const leadership = leadershipAt(game, to, target.playerNation)
    if (leadership > 0) {
      mod -= leadership
      why.push(`- minus leadership ${leadership}`)
    }
  }
  if (!incendiary) {
    const cover = fireCover(game, from, to)
    if (cover > 0) {
      mod -= cover
      why.push(`- minus cover ${cover}`)
    }
  }
  if (target.pinned) {
    why.push(`- plus 1 for being pinned`)
  }
  return { mod, why }
}

export function inRange(game: Game, to: Coordinate, sponson?: boolean): boolean {
  let leaderRange = true
  let leaderOnly = true
  for (const sel of game.fireState.selection) {
    const unit = sel.counter.unit
    const from = sel.counter.hex as Coordinate
    if (from.x === to.x && from.y === to.y) { return false }
    if (los(game.scenario.map, from, to) === false) { return false }
    if (!unit.leader) {
      const dist = hexDistance(from, to)
      if (sponson && unit.sponson) {
        // No sponson min range
        if (unit.currentRange < dist && unit.sponson.range < dist) { return false }
      } else {
        if (unit.currentRange < dist) { return false }
        if ((unit.minimumRange ?? 0) > dist) { return false }
      }
      if (!inFiringArc(game, sel.counter, to)) { return false }
      leaderOnly = false
    } else {
      if (unit.currentRange < hexDistance(from, to)) { leaderRange = false }
    }
  }
  return leaderOnly ? leaderRange : true
}

function fireCover(
  game: Game, from: Coordinate[], to: Coordinate
): number {
  const map = game.scenario.map
  let cover = 0
  const counters = map.countersAt(to)
  let check = false
  for (const c of counters) {
    if (c.hasFeature) {
      if (c.feature.type === featureType.Foxhole) {
        cover = c.feature.cover as number
        check = true
      } else if (c.feature.type === featureType.Bunker) {
        let minCover = 99
        for (const fc of from) {
          if (fc.x === to.x && fc.y === to.y) {
            const cover = (c.feature.coverSides as number[])[2]
            if (cover < minCover) { minCover = cover }
          } else {
            const dir = hitFromArc(game, c.feature, fc, to, false)
            const cover = (c.feature.coverSides as number[])[dir]
            if (cover < minCover) { minCover = cover }
          }
        }
        cover = minCover
        check = true
      }
    }
  }
  if (!check) {
    const toHex = map.hexAt(to) as Hex
    const terrain = toHex.terrain
    cover = !terrain.cover ? 0 : terrain.cover
    let minCover = 99
    let found = false
    for (const c of from) {
      if (c.x !== to.x || c.y !== to.y) {
        const fromHex = map.hexAt(c) as Hex
        const [min, check] = edgeCover(map, toHex, fromHex)
        if (check) { found = true }
        if (min < minCover) { minCover = min }
      }
    }
    if (found) { cover += minCover }
  }
  return cover
}

function edgeCover(
  map: Map, from: Hex, to: Hex
): [number, boolean] {
  let check = false
  let minCover = 99
  const path = losHexPath(map, from, to)
  const hex0 = path[0].edgeHex
  if (hex0) {
    if (path[0].long === false) {
      if (hex0.border) {
        if (hex0.borderEdges?.includes(path[0].edge ?? 1)) {
          const coverCheck = hex0.terrain.borderAttr.cover
          check = true
          if (coverCheck < minCover) { minCover = coverCheck }
        }
      }
    } else {
      const left = normalDir((path[0].edge ?? 1) - 1)
      const right = normalDir(left - 1)
      const leftLoc = hex0.coord
      const sHex = map.neighborAt(leftLoc, left)
      const rHex = map.neighborAt(leftLoc, path[0].edge as Direction)
      let leftCheck = 0
      let rightCheck = 0
      if (hex0.borderEdges?.includes(left)) {
        leftCheck = hex0.terrain.borderAttr.cover
      } else if (sHex?.borderEdges?.includes(normalDir(left + 3))) {
        leftCheck = sHex.terrain.borderAttr.cover
      }
      if (rHex?.borderEdges?.includes(right)) {
        rightCheck = rHex.terrain.borderAttr.cover
      } else if (sHex?.borderEdges?.includes(normalDir(right + 3))) {
        rightCheck = sHex.terrain.borderAttr.cover
      }
      if (!map.hexAt(hex0.coord)) {
        if (rightCheck < minCover) { minCover = rightCheck }
        if (minCover > 0) { check = true }
      } else if (!rHex) {
        if (leftCheck < minCover) { minCover = leftCheck }
        if (minCover > 0) { check = true }
      } else {
        const cover = leftCheck > rightCheck ? rightCheck : leftCheck
        if (cover < minCover) { minCover = cover }
        if (minCover > 0) { check = true }
      }
    }
  }
  if (path[1].hex?.border && path[1].hex.borderEdges?.includes(normalDir((path[0].edge ?? 1) + 3))) {
    const coverCheck = path[1].hex.terrain.borderAttr.cover
    check = true
    if (coverCheck < minCover) { minCover = coverCheck }
  }
  return [minCover, check]
}

export function hitFromArc(
  game: Game, target: Unit | Feature, from: Coordinate, to: Coordinate, turret: boolean
): 0 | 1 | 2 {
  const map = game.scenario.map
  const start = new Coordinate(map.xOffset(from.x, from.y), map.yOffset(from.y))
  const end = new Coordinate(map.xOffset(to.x, to.y), map.yOffset(to.y))
  const dx = start.x - end.x
  const dy = end.y - start.y
  const facing = turret && !target.isFeature ? (target as Unit).turretFacing : target.facing
  let a = (Math.atan2(-dy,-dx) * 180 / Math.PI + facing * 60) % 360
  if (a < 0) { a += 360 }
  if (a > 29.99 && a < 90.01) { return 0 }
  if (a > 209.99 && a < 270.01) { return 2 }
  return 1
}

function inFiringArc(game: Game, counter: Counter, to: Coordinate): boolean {
  if (!counter.unit.rotates || counter.unit.rotatingVehicleMount) { return true }
  const map = game.scenario.map
  const from = counter.hex as Coordinate
  const start = new Coordinate(map.xOffset(from.x, from.y), map.yOffset(from.y))
  const end = new Coordinate(map.xOffset(to.x, to.y), map.yOffset(to.y))
  const dx = start.x - end.x
  const dy = end.y - start.y
  const last = game.fireState.lastPath
  let facing = (counter.unit.turreted && !game.fireState.sponson ? last?.turret : counter.unit.facing) ?? 1
  if (counter.unit.backwardsMount) { facing = normalDir(facing + 3) }
  let a = (Math.atan2(dy,dx) * 180 / Math.PI + facing * 60) % 360
  if (a < 0) { a += 360 }
  if (a > 29.99 && a < 90.01) { return true }
  return false
}

export function fireStartTarget(
  map: Map, loc: Coordinate, vehicle: boolean, incendiary: boolean, vehicle_incendiary: boolean
): number {
    let check = 2
    const hex = map.hexAt(loc) as Hex
    if (hex.building || [
      terrainType.Forest, terrainType.Brush, terrainType.Grain, terrainType.Orchard, terrainType.Palm,
    ].includes(hex.baseTerrain) ) { check = 3 }
    if ([baseTerrainType.Desert, baseTerrainType.Beach].includes(map.baseTerrain) &&
        hex.baseTerrain === terrainType.Open) {
      check = 1
    }
    if (hex.baseTerrain === terrainType.Sand) { check = 1 }
    if ([baseTerrainType.Mud, baseTerrainType.Snow].includes(map.baseTerrain) && !vehicle) {
      return 0
    }
    if ([
      terrainType.Water, terrainType.Shallow, terrainType.Marsh, terrainType.Soft
    ].includes(hex.baseTerrain) && !vehicle) {
      return 0
    }
    if (vehicle) { check = 4 }
    if (incendiary) { check += 2 }
    if (vehicle && vehicle_incendiary) { check += 2 }
    if (map.game?.scenario.specialRules.includes("extra_fire")) { check += 2 }
    return check
}
