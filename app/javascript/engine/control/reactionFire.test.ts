import { Coordinate, featureType, unitType } from "../../utilities/commonTypes"
import Unit from "../Unit"
import { describe, expect, test, vi } from "vitest"
import organizeStacks from "../support/organizeStacks"
import select from "./select"
import { reactionAvailableCoords, reactionFireCheck, reactionFireHexes } from "./reactionFire"
import StackingActionError from "../actions/StackingActionError"
import Feature from "../Feature"
import {
  createBlankGame, createFireGame, testGInf, testGLdr, testGMG, testGTank, testGTruck, testRGun,
  testRInf, testRMG, testRTank, testRTD,
} from "./testHelpers"
import InitiativeState, { initiativeCheck } from "./state/InitiativeState"
import FireState from "./state/FireState"
import MoveState from "./state/MoveState"
import { breakdownCheck } from "./state/BreakdownState"
import MoraleCheckState from "./state/MoraleCheckState"
import ReactionState from "./state/ReactionState"
import { checkPhase } from "../support/gamePhase"
import { fireHelpText } from "../support/help"
import ShortMoveState from "./state/ShortMoveState"

describe("reaction fire attacks", () => {
  test("reaction fire after fire", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.turretFacing = 1
    unit.facing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "target1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 4, y: 2 },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(2)
    expect(available[0].marker.type).toBe("tracked_hull")
    expect(available[1].unit.id).toBe("test1")

    select(map, {
      counter: map.countersAt(new Coordinate(4, 2))[0],
      target: { type: "map", xy: new Coordinate(4, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German PzKpfw 35(t) at E3; targeting roll: " +
      "target 15, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")

    checkPhase(game, false)
    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(reactionFireCheck(game, false)).toBe(false)
    expect(initiativeCheck(game)).toBe(false)
  })

  test("reaction fire after move", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(1)
    expect(counters1[0].unit.ghost).toBe(true)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(1)
    expect(counters2[0].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(3)
    expect(available[0].unit.id).toBe("test1")
    expect(available[1].unit.id).toBe("test1")
    expect(available[2].unit.id).toBe("test1")

    select(map, {
      counter: map.countersAt(new Coordinate(1, 2))[0],
      target: { type: "map", xy: new Coordinate(1, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at B3; targeting roll: target 3, " +
      "rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(reactionFireCheck(game, false)).toBe(false)
    expect(initiativeCheck(game)).toBe(false)
  })

  test("reaction fire after move out of LOS", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "f" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRInf)
    other.id = "other1"
    const oloc = new Coordinate(2, 0)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)
  })

  test("reaction fire after move no LOS", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "f" }, { t: "f" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRInf)
    other.id = "other1"
    const oloc = new Coordinate(2, 0)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(false)
  })

  test("reaction fire after fire after initiative flip", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.turretFacing = 1
    unit.facing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "target1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(1)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 4, y: 2 },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(2)
    expect(available[0].marker.type).toBe("tracked_hull")
    expect(available[1].unit.id).toBe("test1")

    select(map, {
      counter: map.countersAt(new Coordinate(4, 2))[0],
      target: { type: "map", xy: new Coordinate(4, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German PzKpfw 35(t) at E3; targeting roll: " +
      "target 15, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(reactionFireCheck(game, false)).toBe(false)
    expect(initiativeCheck(game)).toBe(false)
  })

  test("reaction fire after move after initiative flip", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)

    expect(game.currentInitiativePlayer).toBe(2)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentInitiativePlayer).toBe(1)
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(1)
    expect(counters1[0].unit.ghost).toBe(true)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(1)
    expect(counters2[0].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(3)
    expect(available[0].unit.id).toBe("test1")
    expect(available[1].unit.id).toBe("test1")
    expect(available[2].unit.id).toBe("test1")

    select(map, {
      counter: map.countersAt(new Coordinate(1, 2))[0],
      target: { type: "map", xy: new Coordinate(1, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at B3; targeting roll: target 3, " +
      "rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(reactionFireCheck(game, false)).toBe(false)
    expect(initiativeCheck(game)).toBe(false)
  })

  test("reaction fire mid move", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)

    game.setGameState(new FireState(game, true))
    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(1)
    expect(counters1[0].unit.ghost).toBe(true)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(1)
    expect(counters2[0].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])

    select(map, {
      counter: map.countersAt(new Coordinate(2, 2))[0],
      target: { type: "map", xy: new Coordinate(2, 2) }
    }, () => {})
    const ghost = counters2[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)")
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)
  })

  test("team ghosts are correct", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.split()
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.selected).toBe(true)

    game.setGameState(new FireState(game, true))

    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(1)
    expect(counters1[0].unit.ghost).toBe(true)
    expect(counters1[0].unit.type).toBe(unitType.Team)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(1)
    expect(counters2[0].unit.ghost).toBe(true)
    expect(counters2[0].unit.type).toBe(unitType.Team)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])

    select(map, {
      counter: map.countersAt(new Coordinate(1, 2))[0],
      target: { type: "map", xy: new Coordinate(1, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at B3; targeting roll: target 3, " +
      "rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
    expect(game.moraleChecksNeeded).toStrictEqual([])
  })

  test("multiple units moving", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(new Coordinate(4, 2), unit2)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(unit2.selected).toBe(true)

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)

    game.setGameState(new FireState(game, true))
    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(2)
    expect(counters1[0].unit.ghost).toBe(true)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(2)
    expect(counters2[0].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])

    select(map, {
      counter: map.countersAt(new Coordinate(2, 2))[0],
      target: { type: "map", xy: new Coordinate(2, 2) }
    }, () => {})
    const ghost = counters2[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle, Rifle at C3; targeting roll: " +
        "target 6, rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)")
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
      { unit: unit2, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)
  })

  test("multiple units moving, plus extra targeting", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)
    const unit2 = new Unit(testGInf).split()
    unit2.id = "test2"
    map.addCounter(new Coordinate(4, 2), unit2)
    const unit3 = new Unit(testGInf).split()
    unit3.id = "test3"
    map.addCounter(new Coordinate(2, 2), unit3)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(unit2.selected).toBe(true)

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)

    game.setGameState(new FireState(game, true))
    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(2)
    expect(counters1[0].unit.ghost).toBe(true)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(3)
    expect(counters2[0].unit.ghost).toBe(undefined)
    expect(counters2[1].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])

    select(map, {
      counter: map.countersAt(new Coordinate(2, 2))[1],
      target: { type: "map", xy: new Coordinate(2, 2) }
    }, () => {})
    const ghost = counters2[1].unit
    expect(ghost.targetSelected).toBe(true)
    expect(unit3.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle, Rifle, Rifle at C3; targeting " +
        "roll: target 6, rolled 100 [d10x10: 10 x 10]: hit; " +
        "roll for effect: target 10, rolled 20 [2d10: 10 + 10]: passed (critical)")
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit3, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
      { unit: unit, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
      { unit: unit2, from: [new Coordinate(0, 2)], to: new Coordinate(2, 2), incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)
  })

  test("reaction fire doesn't include broken/unfireable mgs", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(3, 2), unit)
    map.select(unit)

    const other1 = new Unit(testRInf)
    other1.id = "target1"
    const oloc = new Coordinate(2, 2)
    map.addCounter(oloc, other1)
    const other2 = new Unit(testRInf)
    other2.id = "target2"
    other2.break(game)
    const oloc2 = new Coordinate(2, 1)
    map.addCounter(oloc2, other2)
    const other3 = new Unit(testRInf)
    other3.id = "target3"
    other3.break(game)
    const oloc3 = new Coordinate(2, 0)
    map.addCounter(oloc3, other3)
    const other4 = new Unit(testRMG)
    other4.id = "target3MG"
    map.addCounter(oloc3, other4)
    const other5 = new Unit(testRInf)
    other5.id = "target4"
    other5.baseRange = 0
    const oloc4 = new Coordinate(2, 3)
    map.addCounter(oloc4, other5)
    const other6 = new Unit(testRMG)
    other6.jammed = true
    other6.id = "target4MG"
    map.addCounter(oloc4, other6)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    expect(reactionAvailableCoords(game).length).toBe(1)
    expect(reactionAvailableCoords(game)[0].x).toBe(2)
    expect(reactionAvailableCoords(game)[0].y).toBe(2)
  })

  test("reaction fire doesn't include guns/tank destroyers that don't have arc", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(0, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const other1 = new Unit(testRInf)
    other1.id = "target1"
    const oloc = new Coordinate(2, 2)
    map.addCounter(oloc, other1)
    const other2 = new Unit(testRGun)
    other2.id = "target2"
    other2.facing = 4
    map.addCounter(oloc, other2)
    const other3 = new Unit(testRTD)
    other3.id = "target3"
    other3.facing = 4
    const oloc2 = new Coordinate(3, 2)
    map.addCounter(oloc2, other3)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()

    Math.random = original

    expect(reactionFireCheck(game)).toBe(false)
    expect(reactionAvailableCoords(game).length).toBe(0)
  })

  test("reaction fire doesn't include units in contact", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(3, 2), unit)
    map.select(unit)

    const other1 = new Unit(testRInf)
    other1.id = "target1"
    const oloc = new Coordinate(2, 2)
    map.addCounter(oloc, other1)
    const other2 = new Unit(testRInf)
    other2.id = "target2"
    const oloc2 = new Coordinate(2, 0)
    map.addCounter(oloc2, other2)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(oloc2, unit2)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    expect(reactionAvailableCoords(game).length).toBe(1)
    expect(reactionAvailableCoords(game)[0].x).toBe(2)
    expect(reactionAvailableCoords(game)[0].y).toBe(2)
  })

  test("ghosts for dropping are correct", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 6
    map.addCounter(new Coordinate(4, 2), unit)
    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    map.addCounter(new Coordinate(4, 2), unit2)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 1)
    map.addCounter(oloc, other)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.dropping = true

    select(map, {
      counter: map.countersAt(new Coordinate(4, 2))[1],
      target: { type: "map", xy: new Coordinate(4, 2) }
    }, () => {})
    expect(unit2.selected).toBe(false)
    expect(unit2.dropSelected).toBe(true)

    game.moveState.dropping = false
    game.moveState.move(1, 2)
    game.moveState.move(0, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)

    game.setGameState(new FireState(game, true))
    let counters = map.countersAt(new Coordinate(3, 2))
    expect(counters.length).toBe(2)
    expect(counters[0].unit.ghost).toBe(true)
    expect(counters[0].unit.name).toBe("Rifle")
    expect(counters[1].unit.ghost).toBe(true)
    expect(counters[1].unit.name).toBe("MG 08/15")
    counters = map.countersAt(new Coordinate(2, 2))
    expect(counters.length).toBe(2)
    expect(counters[0].unit.ghost).toBe(undefined)
    expect(counters[0].unit.name).toBe("MG 08/15")
    expect(counters[1].unit.ghost).toBe(true)
    expect(counters[1].unit.name).toBe("Rifle")
    counters = map.countersAt(new Coordinate(1, 2))
    expect(counters.length).toBe(1)
    expect(counters[0].unit.ghost).toBe(true)

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
      { x: 0, y: 2, facing: undefined, turret: undefined },
    ])
  })

  test("ghosts for loading are correct", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 5
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)
    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))

    game.moveState.move(3, 2)
    game.moveState.loadToggle()

    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(unit2.selected).toBe(false)
    expect(unit2.loadedSelected).toBe(true)

    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(breakdownCheck(game)).toBe(false)
    expect(initiativeCheck(game)).toBe(true)
    expect(reactionFireCheck(game)).toBe(false)

    game.setGameState(new InitiativeState(game))

    expect(initiativeCheck(game)).toBe(false)
    expect(reactionFireCheck(game)).toBe(false)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)

    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)

    game.setGameState(new FireState(game, true))
    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(1)
    expect(counters1[0].unit.ghost).toBe(true)
    expect(counters1[0].unit.name).toBe("Rifle")
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(2)
    expect(counters2[0].unit.ghost).toBe(true)
    expect(counters2[0].unit.name).toBe("Rifle")
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.name).toBe("MG 08/15")
    const counters3 = map.countersAt(new Coordinate(1, 2))
    expect(counters3.length).toBe(2)
    expect(counters3[0].unit.ghost).toBe(undefined)
    expect(counters3[0].unit.name).toBe("Rifle")
    expect(counters3[1].unit.ghost).toBe(undefined)
    expect(counters3[1].unit.name).toBe("MG 08/15")

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 3, y: 2, facing: undefined, turret: undefined },
      { x: 2, y: 2, facing: undefined, turret: undefined },
      { x: 1, y: 2, facing: undefined, turret: undefined },
    ])
  })

  test("hit, morale check shorts move for unit", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    const eloc = new Coordinate(1, 2)
    map.victoryHexes.push({ x: eloc.x, y: eloc.y, player: 1 })
    expect(map.victoryAt(eloc)).toBe(1)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(map.victoryAt(eloc)).toBe(2)

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(1)
    expect(counters[0].unit.ghost).toBe(true)

    select(map, {
      counter: map.countersAt(fireHex)[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)
    expect(map.victoryAt(eloc)).toBe(2)

    game.setGameState(new MoraleCheckState(game))
    const counters2 = map.countersAt(fireHex)
    expect(counters2.length).toBe(2)
    expect(counters2[0].marker.type).toBe("spotting")
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.selected).toBe(true)

    expect(game.shortCheckNeeded.hit).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    const counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    expect(map.victoryAt(eloc)).toBe(1)

    expect(game.shortCheckNeeded.hit).toBe(false)
  })

  test("hit, morale check shorts rush for unit", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 6
    unit.activate()
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    const eloc = new Coordinate(1, 2)
    map.victoryHexes.push({ x: eloc.x, y: eloc.y, player: 1 })
    expect(map.victoryAt(eloc)).toBe(1)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    expect(map.victoryAt(eloc)).toBe(2)

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(1)
    expect(counters[0].unit.ghost).toBe(true)

    select(map, {
      counter: map.countersAt(fireHex)[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)
    expect(map.victoryAt(eloc)).toBe(2)

    game.setGameState(new MoraleCheckState(game))
    const counters2 = map.countersAt(fireHex)
    expect(counters2.length).toBe(2)
    expect(counters2[0].marker.type).toBe("spotting")
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.selected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    const counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    expect(map.victoryAt(eloc)).toBe(1)
  })

  test("hit, morale check shorts move for unit, but not dropped unit", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit1 = new Unit(testGInf)
    unit1.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit1)
    map.select(unit1)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(loc, unit2)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(unit1.selected).toBe(true)
    expect(unit2.selected).toBe(true)
    game.moveState.move(3, 2)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false

    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()
    expect(game.lastAction?.stringValue).toBe("German Rifle, Rifle moved from E3 to B3, Rifle stopped at D3")

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(1)
    expect(counters[0].unit.ghost).toBe(true)

    select(map, {
      counter: map.countersAt(fireHex)[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit1, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)

    game.setGameState(new MoraleCheckState(game))
    const counters2 = map.countersAt(fireHex)
    expect(counters2.length).toBe(2)
    expect(counters2[0].marker.type).toBe("spotting")
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.selected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    const counter = game.findCounterById(unit1.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
  })

  test("hit, morale check, rolls back dropped mg", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 7
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    map.addCounter(loc, unit2)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.dropToggle()
    expect(unit2.dropSelected).toBe(true)
    expect(game.moveState.addActions.length).toBe(1)
    game.moveState.move(1, 1)
    game.gameState?.finish()

    let counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(1)
    expect(counter?.hex?.y).toBe(1)
    expect(counter?.unit.children.length).toBe(0)
    counter = game.findCounterById(unit2.id)
    expect(counter?.hex?.x).toBe(1)
    expect(counter?.hex?.y).toBe(2)
    expect(counter?.unit.parent).toBe(undefined)

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)

    select(map, {
      counter: counters[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)

    game.setGameState(new MoraleCheckState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    expect(counter?.unit.children[0].id).toBe("test2")
    counter = game.findCounterById(unit2.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    expect(counter?.unit.parent?.id).toBe("test1")
  })

  test("hit, morale check, rolls back loaded mg", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.baseMovement += 2
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    const loc2 = new Coordinate(1, 2)
    try {
      map.addCounter(loc2, unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.loadToggle()
    expect(unit2.loadedSelected).toBe(true)
    expect(game.moveState.addActions.length).toBe(1)
    game.gameState?.finish()

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(1)
    expect(counters[0].unit.ghost).toBe(true)

    select(map, {
      counter: map.countersAt(fireHex)[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)

    game.setGameState(new MoraleCheckState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    let counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)

    counter = game.findCounterById(unit2.id)
    expect(counter?.hex?.x).toBe(1)
    expect(counter?.hex?.y).toBe(2)
  })

  test("hit, morale check shorts move for unit, triggers short move state", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(loc, unit2)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(false)
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.gameState?.finish()

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(2)
    expect(counters[0].unit.ghost).toBe(true)

    select(map, {
      counter: map.countersAt(fireHex)[0],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[0].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Rifle, Rifle at C3; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 10, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
      { unit: unit2, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    expect(initiativeCheck(game)).toBe(false)

    game.setGameState(new MoraleCheckState(game))
    const counters2 = map.countersAt(fireHex)
    expect(counters2.length).toBe(3)
    expect(counters2[0].marker.type).toBe("spotting")
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.selected).toBe(true)

    expect(game.shortCheckNeeded.hit).toBe(true)
    expect(game.shortCheckNeeded.short).toBe(false)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.shortCheckNeeded.hit).toBe(true)
    expect(game.shortCheckNeeded.short).toBe(true)
    expect(game.shortCheckNeeded.ids.length).toBe(0)

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit breaks, move short at C3")
    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit2, from: [new Coordinate(0, 2)], to: fireHex, incendiary: false, critical: true },
    ])

    game.setGameState(new MoraleCheckState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.stringValue).toBe(
      "German morale check for Rifle (2d10): target 16, rolled 20 [2d10: 10 + 10], no effect")
    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(game.shortCheckNeeded.hit).toBe(true)
    expect(game.shortCheckNeeded.short).toBe(true)
    expect(game.shortCheckNeeded.ids.length).toBe(1)

    const counters3 = map.countersAt(fireHex)
    expect(counters3.length).toBe(2)

    game.setGameState(new ShortMoveState(game))
    game.gameState?.finish()

    const counters4 = map.countersAt(fireHex)
    expect(counters4.length).toBe(3)
  })

  test("ghost directions are correct, and vehicle is removed", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.facing = 1
    unit.turretFacing = 2
    map.addCounter(new Coordinate(4, 2), unit)

    const eloc = new Coordinate(1, 1)
    map.victoryHexes.push({ x: eloc.x, y: eloc.y, player: 1 })
    expect(map.victoryAt(eloc)).toBe(1)

    const other = new Unit(testRTank)
    other.id = "other1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)
    map.select(unit)

    expect(unit.facing).toBe(1)
    expect(unit.turretFacing).toBe(2)

    game.setGameState(new MoveState(game))
    expect(game.moveState.path.length).toBe(1)
    expect(game.moveState.path[0]).toStrictEqual({ x: 4, y: 2, facing: 1, turret: 2 })
    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.moveState.path[1]).toStrictEqual({ x: 3, y: 2, facing: 1, turret: 2 })
    game.moveState.move(2, 2)
    expect(game.moveState.path.length).toBe(3)
    expect(game.moveState.path[2]).toStrictEqual({ x: 2, y: 2, facing: 1, turret: 2 })
    game.moveState.rotate(2)
    expect(game.moveState.path.length).toBe(4)
    expect(game.moveState.path[3]).toStrictEqual({ x: 2, y: 2, facing: 2, turret: 3 })
    game.moveState.move(1, 1)
    expect(game.moveState.path.length).toBe(5)
    expect(game.moveState.path[4]).toStrictEqual({ x: 1, y: 1, facing: 2, turret: 3 })
    game.gameState?.finish()
    expect(unit.facing).toBe(2)
    expect(unit.turretFacing).toBe(3)
    expect(map.victoryAt(eloc)).toBe(2)

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters1 = map.countersAt(new Coordinate(3, 2))
    expect(counters1.length).toBe(2)
    expect(counters1[0].unit.ghost).toBe(true)
    expect(counters1[0].hasMarker).toBe(true)
    expect(counters1[1].unit.ghost).toBe(true)
    expect(counters1[1].unit.name).toBe("PzKpfw 35(t)")
    expect(counters1[1].unit.facing).toBe(1)
    expect(counters1[1].unit.turretFacing).toBe(2)
    const counters2 = map.countersAt(new Coordinate(2, 2))
    expect(counters2.length).toBe(2)
    expect(counters2[0].unit.ghost).toBe(true)
    expect(counters2[0].hasMarker).toBe(true)
    expect(counters2[1].unit.ghost).toBe(true)
    expect(counters2[1].unit.name).toBe("PzKpfw 35(t)")
    expect(counters2[1].unit.facing).toBe(2)
    expect(counters2[1].unit.turretFacing).toBe(3)
    const counters3 = map.countersAt(new Coordinate(1, 1))
    expect(counters3.length).toBe(2)
    expect(counters3[0].unit.ghost).toBe(undefined)
    expect(counters3[0].hasMarker).toBe(true)
    expect(counters3[1].unit.ghost).toBe(undefined)
    expect(counters3[1].unit.name).toBe("PzKpfw 35(t)")
    expect(counters3[1].unit.facing).toBe(2)
    expect(counters3[1].unit.turretFacing).toBe(3)

    select(map, {
      counter: map.countersAt(new Coordinate(2, 2))[0],
      target: { type: "map", xy: new Coordinate(2, 2) }
    }, () => {})
    const ghost = counters2[1].unit
    expect(ghost.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German PzKpfw 35(t) at C3; targeting roll: " +
        "target 6, rolled 100 [d10x10: 10 x 10]: hit; hit location roll: 10 [d10] (hull); " +
        "penetration roll (front): target 8, " +
        "rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed")
    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(unit.isWreck).toBe(true)

    const counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    expect(map.victoryAt(eloc)).toBe(1)
  })

  test("loaded units are dropped short", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.turretFacing = 2
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(loc, unit2)

    const other = new Unit(testRTank)
    other.id = "other1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.rotate(2)
    game.moveState.move(1, 1)
    game.moveState.finish()

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    map.select(other)
    game.setGameState(new FireState(game, true))

    const tloc = new Coordinate(2, 2)
    select(map, {
      counter: map.countersAt(tloc)[0],
      target: { type: "map", xy: tloc }
    }, () => {})

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German Opel Blitz at C3; targeting roll: " +
        "target 6, rolled 100 [d10x10: 10 x 10]: hit, vehicle destroyed"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      {
        critical: false, from: [tloc], incendiary: false, to: tloc, unit: unit2,
      }
    ])
    expect(unit.isWreck).toBe(true)

    const counter = game.findCounterById(unit.id)
    expect(counter?.hex?.x).toBe(2)
    expect(counter?.hex?.y).toBe(2)
    const counter2 = game.findCounterById(unit2.id)
    expect(counter2?.hex?.x).toBe(2)
    expect(counter2?.hex?.y).toBe(2)
  })

  test("hit shorts move for unit with proper orientation", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.facing = 1
    unit.turretFacing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other = new Unit(testRTank)
    other.id = "other1"
    other.facing = 4
    other.turretFacing = 4
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.rotate(2)
    game.gameState?.finish()

    expect(unit.facing).toBe(2)
    expect(unit.turretFacing).toBe(2)

    game.setGameState(new InitiativeState(game))

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    const fireHex = new Coordinate(2, 2)

    map.select(other)
    game.setGameState(new FireState(game, true))
    const counters = map.countersAt(fireHex)
    expect(counters.length).toBe(2)
    expect(counters[1].unit.ghost).toBe(true)
    expect(counters[1].unit.id).toBe("test1")
    expect(counters[1].unit.facing).toBe(1)
    expect(counters[1].unit.turretFacing).toBe(1)

    select(map, {
      counter: map.countersAt(fireHex)[1],
      target: { type: "map", xy: fireHex }
    }, () => {})
    const ghost = counters[1].unit
    expect(ghost.targetSelected).toBe(true)
    expect(fireHelpText(game, fireHex, counters[1].unit, true)).toStrictEqual([
      "attack rolls:",
      "-> targeting roll [d10x10]: 6 (86%)",
      "range: 2",
      "multiplier: 3",
      "- base multiplier 4",
      "- minus 1 for reaction fire",
      "",
      "-> roll to hit turret [d10]: 1-3",
      "otherwise hull hit",
      "",
      "-> turret penetration roll (2d10): 8 (72%)",
      "firepower: 24",
      "base to hit: 7",
      "armor factor (front): 2",
      "- minus 1 for half range or less",
      "",
      "-> hull penetration roll (2d10): 8 (72%)",
      "firepower: 24",
      "base to hit: 7",
      "armor factor (front): 2",
      "- minus 1 for half range or less",
      "",
      "[hold down shift to hide]"
    ])

    vi.spyOn(Math, "random").mockReturnValue(0.3)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.sequence).toBe(4)
    expect(game.lastAction?.data.fire_data?.moveSeq).toBe(2)
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet T-34 M40 at A3 fired at German PzKpfw 35(t) at C3; " +
      "targeting roll: target 6, rolled 16 [d10x10: 4 x 4]: hit; hit location roll: 4 [d10] (hull); " +
      "penetration roll (front): target 8, rolled 8 [2d10: 4 + 4]: tie, vehicle immobilized, move short at C3"
    )

    expect(unit.facing).toBe(1)
    expect(unit.turretFacing).toBe(1)
  })

  test("reaction fire triggers correct sniper", () => {
    const game = createFireGame()
    game.axisSniper = new Feature({
      id: "sniper-2", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
    })
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const uloc = new Coordinate(4, 2)
    map.addCounter(uloc, unit)
    map.select(unit)

    const other = new Unit(testRInf)
    other.id = "target1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.sniperNeeded).toStrictEqual([])

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    map.select(other)

    game.setGameState(new FireState(game, true))

    select(map, {
      counter: map.countersAt(uloc)[0],
      target: { type: "map", xy: uloc }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.sniperNeeded).toStrictEqual([
      { unit: other, loc: oloc },
    ])
  })

  test("reaction fire doesn't switch player", () => {
    const game = createFireGame()
    game.axisSniper = new Feature({
      id: "sniper-2", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
    })
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const uloc = new Coordinate(4, 2)
    map.addCounter(uloc, unit)
    map.select(unit)

    const other = new Unit(testRInf)
    other.id = "target1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.sniperNeeded).toStrictEqual([])

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    map.select(other)

    game.setGameState(new FireState(game, true))

    select(map, {
      counter: map.countersAt(uloc)[0],
      target: { type: "map", xy: uloc }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.sniperNeeded).toStrictEqual([
      { unit: other, loc: oloc },
    ])

    // starting here

    expect(game.currentPlayer).toBe(1)
  })

  test("reaction fire doesn't trigger other sniper", () => {
    const game = createFireGame()
    game.alliedSniper = new Feature({
      id: "sniper-1", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
    })
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const uloc = new Coordinate(4, 2)
    map.addCounter(uloc, unit)
    map.select(unit)

    const other = new Unit(testRInf)
    other.id = "target1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.sniperNeeded = []

    game.setGameState(new InitiativeState(game))

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    expect(game.currentPlayer).toBe(2)
    game.gameState?.finish()
    expect(game.currentPlayer).toBe(1)

    Math.random = original

    map.select(other)

    game.setGameState(new FireState(game, true))

    select(map, {
      counter: map.countersAt(uloc)[0],
      target: { type: "map", xy: uloc }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.sniperNeeded).toStrictEqual([])
  })

  test("rapid firing at multiple firing hexes", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const firing1 = new Unit(testGInf)
    firing1.id = "firing1"
    const floc1 = new Coordinate(2, 2)
    map.addCounter(floc1, firing1)
    const firing2 = new Unit(testGLdr)
    firing2.id = "firing2"
    map.addCounter(floc1, firing2)
    const firing3 = new Unit(testGInf)
    firing3.id = "firing3"
    const floc2 = new Coordinate(3, 2)
    map.addCounter(floc2, firing3)

    const reaction1 = new Unit(testRInf)
    reaction1.id = "reaction1"
    const rloc = new Coordinate(2, 0)
    map.addCounter(rloc, reaction1)
    const reaction2 = new Unit(testRMG)
    reaction2.id = "reaction2"
    map.addCounter(rloc, reaction2)
    organizeStacks(map)
    map.select(firing1)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(floc1)[1],
      target: { type: "map", xy: floc1 }
    }, () => {})
    expect(firing2.selected).toBe(true)

    select(map, {
      counter: map.countersAt(floc2)[0],
      target: { type: "map", xy: floc2 }
    }, () => {})
    expect(firing3.selected).toBe(true)

    select(map, {
      counter: map.countersAt(rloc)[0],
      target: { type: "map", xy: rloc }
    }, () => {})
    expect(reaction1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.fireState.finish()

    expect(game.actions[0].stringValue).toBe(
      "German Rifle, Leader at C3 and German Rifle at D3 fired at Soviet Rifle at C1; " +
        "target 8, rolled 2 [2d10: 1 + 1]: miss"
    )

    game.setGameState(new InitiativeState(game))
    game.gameState?.finish()
    expect(game.actions[1].stringValue).toBe(
      "German initiative check target 11, rolled 2 [2d10: 1 + 1]: failed, initiative flipped"
    )

    select(map, {
      counter: map.countersAt(rloc)[1],
      target: { type: "map", xy: rloc }
    }, () => {})
    expect(reaction2.selected).toBe(true)

    game.setGameState(new FireState(game, true))

    select(map, {
      counter: map.countersAt(floc1)[0],
      target: { type: "map", xy: floc1 }
    }, () => {})
    expect(firing1.targetSelected).toBe(true)
    expect(firing2.targetSelected).toBe(true)

    select(map, {
      counter: map.countersAt(floc2)[0],
      target: { type: "map", xy: floc2 }
    }, () => {})
    expect(firing1.targetSelected).toBe(true)
    expect(firing2.targetSelected).toBe(true)
    expect(firing3.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.fireState.finish()
    Math.random = original

    expect(game.actions[2].stringValue).toBe(
      "reaction fire: Soviet DP-27 at C1 fired at German Rifle at D3, " +
        "German Rifle, Leader at C3; at D3: target 14, rolled 20 [2d10: 10 + 10]: hit; " +
        "at C3: target 14, rolled 20 [2d10: 10 + 10]: hit"
    )
  })

  test("rapid firing at multiple moving hexes hits", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const moving = new Unit(testGInf)
    moving.id = "firing1"
    map.addCounter(new Coordinate(1, 2), moving)

    const reaction1 = new Unit(testRInf)
    reaction1.id = "reaction1"
    const rloc = new Coordinate(2, 0)
    map.addCounter(rloc, reaction1)
    const reaction2 = new Unit(testRMG)
    reaction2.id = "reaction2"
    map.addCounter(rloc, reaction2)
    organizeStacks(map)
    map.select(moving)

    game.setGameState(new MoveState(game))
    game.moveState.move(2, 2)
    game.moveState.move(3, 2)
    game.moveState.finish()

    expect(game.actions[0].stringValue).toBe("German Rifle moved from B3 to D3")

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)

    game.setGameState(new InitiativeState(game))
    game.gameState?.finish()
    expect(game.actions[1].stringValue).toBe(
      "German initiative check target 11, rolled 2 [2d10: 1 + 1]: failed, initiative flipped"
    )

    select(map, {
      counter: map.countersAt(rloc)[1],
      target: { type: "map", xy: rloc }
    }, () => {})
    expect(reaction2.selected).toBe(true)

    game.setGameState(new FireState(game, true))

    const tloc1 = new Coordinate(2, 2)
    select(map, {
      counter: map.countersAt(tloc1)[0],
      target: { type: "map", xy: tloc1 }
    }, () => {})
    const ghost = map.countersAt(tloc1)[0]
    expect(ghost.unit.ghost).toBe(true)
    expect(ghost.unit.targetSelected).toBe(true)

    const tloc2 = new Coordinate(3, 2)
    select(map, {
      counter: map.countersAt(tloc2)[0],
      target: { type: "map", xy: tloc2 }
    }, () => {})
    expect(ghost.unit.targetSelected).toBe(true)
    expect(moving.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.fireState.finish()
    Math.random = original

    expect(game.actions[2].stringValue).toBe(
      "reaction fire: Soviet DP-27 at C1 fired at German Rifle at C3, " +
        "German Rifle at D3; at C3: target 13, rolled 20 [2d10: 10 + 10]: hit; " +
        "at D3: target 13, rolled 20 [2d10: 10 + 10]: hit"
    )

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: moving, critical: false, from: [rloc], to: tloc1, incendiary: false }
    ])
  })

  test("rapid firing at multiple moving hexes breaks weapon", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const moving = new Unit(testGInf)
    moving.id = "firing1"
    map.addCounter(new Coordinate(1, 2), moving)

    const reaction1 = new Unit(testRInf)
    reaction1.id = "reaction1"
    const rloc = new Coordinate(2, 0)
    map.addCounter(rloc, reaction1)
    const reaction2 = new Unit(testRMG)
    reaction2.id = "reaction2"
    map.addCounter(rloc, reaction2)
    organizeStacks(map)
    map.select(moving)

    game.setGameState(new MoveState(game))
    game.moveState.move(2, 2)
    game.moveState.move(3, 2)
    game.moveState.finish()

    expect(game.actions[0].stringValue).toBe("German Rifle moved from B3 to D3")

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)

    game.setGameState(new InitiativeState(game))
    game.gameState?.finish()
    expect(game.actions[1].stringValue).toBe(
      "German initiative check target 11, rolled 2 [2d10: 1 + 1]: failed, initiative flipped"
    )

    select(map, {
      counter: map.countersAt(rloc)[1],
      target: { type: "map", xy: rloc }
    }, () => {})
    expect(reaction2.selected).toBe(true)

    game.setGameState(new FireState(game, true))

    const tloc1 = new Coordinate(3, 2)
    select(map, {
      counter: map.countersAt(tloc1)[0],
      target: { type: "map", xy: tloc1 }
    }, () => {})
    expect(moving.targetSelected).toBe(true)

    const tloc2 = new Coordinate(2, 2)
    select(map, {
      counter: map.countersAt(tloc2)[0],
      target: { type: "map", xy: tloc2 }
    }, () => {})
    const ghost = map.countersAt(tloc2)[0]
    expect(ghost.unit.ghost).toBe(true)
    expect(ghost.unit.targetSelected).toBe(true)
    expect(moving.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.fireState.finish()
    Math.random = original

    expect(game.actions[2].stringValue).toBe(
      "reaction fire: Soviet DP-27 at C1 fired at German Rifle at C3, " +
        "German Rifle at D3; at C3: target 13, rolled 2 [2d10: 1 + 1]: miss, DP-27 broken; " +
        "at D3: target 13, rolled 2 [2d10: 1 + 1]: miss, DP-27 broken"
    )

    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(reaction2.jammed).toBe(true)
  })

  test("reaction fire for guns", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.turretFacing = 1
    unit.facing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other1 = new Unit(testRInf)
    other1.id = "target1"
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other1)
    const other2 = new Unit(testRGun)
    other2.id = "target2"
    other2.facing = 4
    map.addCounter(oloc, other2)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.setGameState(new InitiativeState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[1],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other2.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 4, y: 2 },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(4)
    expect(available[0].marker.type).toBe("tracked_hull")
    expect(available[1].unit.id).toBe("test1")
    expect(available[2].unit.id).toBe("target1")
    expect(available[3].unit.id).toBe("target2")

    select(map, {
      counter: map.countersAt(new Coordinate(4, 2))[0],
      target: { type: "map", xy: new Coordinate(4, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet 45mm M-42 at A3 fired at German PzKpfw 35(t) at E3; targeting roll: " +
      "target 15, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
  })

  test("reaction intensive fire for guns", () => {
    const game = createFireGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.turretFacing = 1
    unit.facing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const other1 = new Unit(testRInf)
    other1.id = "target1"
    other1.activate()
    const oloc = new Coordinate(0, 2)
    map.addCounter(oloc, other1)
    const other2 = new Unit(testRGun)
    other2.id = "target2"
    other2.facing = 4
    other2.activate()
    map.addCounter(oloc, other2)
    organizeStacks(map)

    game.setGameState(new FireState(game, false))
    select(map, {
      counter: map.countersAt(oloc)[0],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other1.targetSelected).toBe(true)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    game.setGameState(new InitiativeState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(reactionFireCheck(game)).toBe(true)

    game.setGameState(new ReactionState(game))
    select(map, {
      counter: map.countersAt(oloc)[1],
      target: { type: "map", xy: oloc }
    }, () => {})
    expect(other2.selected).toBe(true)

    game.setGameState(new FireState(game, true))
    const state = game.fireState

    expect(reactionFireHexes(game)).toStrictEqual([
      { x: 4, y: 2 },
    ])
    const available = state.activeCounters
    expect(available.length).toBe(4)
    expect(available[0].marker.type).toBe("tracked_hull")
    expect(available[1].unit.id).toBe("test1")
    expect(available[2].unit.id).toBe("target1")
    expect(available[3].unit.id).toBe("target2")

    select(map, {
      counter: map.countersAt(new Coordinate(4, 2))[0],
      target: { type: "map", xy: new Coordinate(4, 2) }
    }, () => {})
    expect(unit.targetSelected).toBe(true)

    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.gameState?.finish()
    Math.random = original

    expect(game.lastAction?.type).toBe("reaction_intensive_fire")
    expect(game.lastAction?.stringValue).toBe(
      "reaction fire: Soviet 45mm M-42 at A3 fired at German PzKpfw 35(t) at E3; targeting roll: " +
      "target 20, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken")
  })
});
