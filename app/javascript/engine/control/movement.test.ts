import {
  baseTerrainType, Coordinate, featureType, hexOpenType, markerType,
} from "../../utilities/commonTypes"
import Unit from "../Unit"
import { describe, expect, test, vi } from "vitest"
import {
  showLaySmoke, showLoadMove, showDropMove, mapSelectMovement, movementPastCost,
  showMoveEscape
} from "./movement"
import select from "./select"
import { gameActionAddActionType } from "../GameAction"
import StackingActionError from "../actions/StackingActionError"
import organizeStacks from "../support/organizeStacks"
import IllegalActionError from "../actions/IllegalActionError"
import {
  createBlankGame, createMoveGame, testGBike, testGCrew, testGGun, testGHorse, testGInf, testGLdr, testGMG,
  testGMotorcycle,
  testGTank, testGTruck, testHedgehog, testJapSNLF, testMine, testMineAP, testMineAT, testRInf, testRMG, testRTank,
  testSmoke, testWire
} from "./testHelpers"
import Feature from "../Feature"
import MoveState from "./state/MoveState"
import { stateType } from "./state/BaseState"

describe("movement", () => {
  test("movement along road", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.player).toBe(2)
    expect(game.gameState?.type).toBe(stateType.Move)
    expect(game.gameState?.selection[0].id).toBe("test1")

    expect(game.moveState.path[0].x).toBe(4)
    expect(game.moveState.path[0].y).toBe(2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.smoke).toBe(false)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
  })

  test("movement along path", () => {
    const game = createMoveGame([
      [{ t: "o" }, { t: "o" }, { t: "o", b: "f", be: [4] }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
        { t: "f", r: { d: [1, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "f" }, { t: "o" }],
      [
        { t: "o" },
        { t: "o", s: { d: [4, 6], t: "t" } },
        { t: "o", s: { d: [1, 5], t: "t" } },
        { t: "o" }, { t: "o" }
      ],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.moveState.player).toBe(2)
    expect(game.moveState.type).toBe(stateType.Move)
    expect(game.moveState.selection[0].id).toBe("test1")

    expect(game.moveState.path[0].x).toBe(4)
    expect(game.moveState.path[0].y).toBe(2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.smoke).toBe(false)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
  })

  test("movement along road over river", () => {
    const game = createMoveGame([
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
        { t: "o", s: { d: [3, 5] }, r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "f" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
  })

  test("movement along road over water", () => {
    const game = createMoveGame([
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
        { t: "w", r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
        { t: "o", r: { d: [1, 4]} },
      ],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "f" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
  })

  test("movement along railroad over river", () => {
    const game = createMoveGame([
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "o" }, { t: "o" }],
      [
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "o", s: { d: [3, 5] }, rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "f" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 5
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(2)
    expect(game.gameState?.openHex(2, 3)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(2)
    expect(game.gameState?.openHex(1, 3)).toBe(2)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
  })

  test("movement along railroad over water", () => {
    const game = createMoveGame([
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "w", rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
        { t: "o", rr: { d: [[1, 4]]} },
      ],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "f" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(2)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
  })

  test("tired movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.pin(game)
    expect(unit.baseMovement).toBe(4)
    expect(unit.currentMovement).toBe(0)
    unit.unpin()
    unit.tire()
    expect(unit.currentMovement).toBe(2)
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    let all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)

    game.executeUndo(false)
    all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isTired).toBe(true)
  })

  test("smoke", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.smokeToggle()

    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.smoke).toBe(true)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(2)
    expect(game.gameState?.openHex(3, 2)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    expect(game.moveState.addActions.length).toBe(0)
    game.moveState.move(3, 3)
    expect(showLaySmoke(game)).toBe(true)
    expect(game.moveState.smoke).toBe(true)
    expect(game.moveState.addActions.length).toBe(1)
    expect(map.units[3][3].filter(u => u.ghost).length).toBe(1)
    expect(game.moveState.path.length).toBe(1)

    game.moveState.smokeToggle()

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)
    expect(showLaySmoke(game)).toBe(false)

    game.gameState?.finish()
    expect(map.units[3][3].filter(u => u.ghost).length).toBe(0)

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(3)
    expect(all[1].feature.name).toBe("Smoke")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a smoke roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("double smoke", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const smoke = new Feature(testSmoke)
    smoke.id = "smoke1"
    map.addCounter(new Coordinate(3, 3), smoke)

    game.setGameState(new MoveState(game))
    game.moveState.smokeToggle()

    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.smoke).toBe(true)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(2)
    expect(game.gameState?.openHex(3, 2)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    expect(game.moveState.addActions.length).toBe(0)
    game.moveState.move(3, 3)
    expect(map.units[3][3].filter(u => u.ghost).length).toBe(1)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(map.units[3][3].filter(u => u.ghost).length).toBe(0)

    const counters = map.countersAt(new Coordinate(3, 3))
    expect(counters.length).toBe(1)
    expect(counters[0].feature.id).toBe("uf-0-0")
    expect(counters[0].feature.hindrance).toBe(6)
  })

  test("multi-select", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    unit.smokeCapable = false // any unit in stack is enough for smoke
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    unit2.baseMovement = 3
    map.addCounter(loc, unit2)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.moveState.doneSelect).toBe(false)
    expect(game.moveState.smoke).toBe(false)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(false)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)
    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)
    expect(showDropMove(game)).toBe(true)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(0, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(showDropMove(game)).toBe(false)

    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")
    expect(all[1].unit.isActivated).toBe(true)
  })

  test("can't move overstack or into enemy", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(loc, unit2)

    const unit3 = new Unit(testGInf)
    unit3.id = "test3"
    map.addCounter(new Coordinate(3, 3), unit3)

    const unit4 = new Unit(testRInf)
    unit4.id = "test4"
    map.addCounter(new Coordinate(3, 2), unit4)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(false)

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Enemy)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Overstack)
  })

  test("tank can't move into hedgehog", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.facing = 1
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const hh = new Feature(testHedgehog)
    hh.id = "hedgehog"
    map.addCounter(new Coordinate(3, 2), hh)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(1)
    expect(game.moveState.doneSelect).toBe(true)

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Closed)
  })

  test("infantry can move into hedgehog", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const hh = new Feature(testHedgehog)
    hh.id = "hedgehog"
    map.addCounter(new Coordinate(3, 2), hh)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(1)
    expect(game.moveState.doneSelect).toBe(true)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
  })

  test("can't move into blaze", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    map.addFire(new Coordinate(3, 3))

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)
  })

  test("can move into wreck", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit5 = new Unit(testRTank)
    unit5.wreck()
    unit5.id = "test5"
    map.addCounter(new Coordinate(4, 3), unit5)

    game.setGameState(new MoveState(game))

    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    expect(game.gameState?.selection.length).toBe(1)

    expect(game.gameState?.openHex(4, 3)).toBe(1)
  })

  test("multi-select drop-off", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    unit.smokeCapable = false // any unit in stack is enough for smoke
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    unit2.baseMovement = 3
    map.addCounter(loc, unit2)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.moveState.doneSelect).toBe(false)
    expect(game.moveState.smoke).toBe(false)
    expect(game.moveState.dropping).toBe(false)
    expect(game.moveState.loading).toBe(false)

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(false)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)
    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)
    expect(showDropMove(game)).toBe(true)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(0, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(showDropMove(game)).toBe(false)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")
  })

  test("multiselect with leader", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 2
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGLdr)
    unit2.id = "test2"
    map.addCounter(loc, unit2)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    // Check if dropping leader reduces total movement
    game.moveState.addActions.push({ x: 3, y: 2, type: gameActionAddActionType.Drop, cost: 0, id: "test2", index: 2 })
    expect(mapSelectMovement(game, false)).toBe(2)
    expect(mapSelectMovement(game, true)).toBe(3)
    // Undo
    game.moveState.addActions.pop()

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(0, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(showDropMove(game)).toBe(false)

    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Leader")
    expect(all[1].unit.isActivated).toBe(true)
  })

  test("carrying sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(2)

    expect(game.moveState.doneSelect).toBe(true)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    expect(showLaySmoke(game)).toBe(true)
    expect(showDropMove(game)).toBe(true)
    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(1)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("MG 08/15")
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("MG 08/15")
    expect(all[1].unit.isNormal).toBe(true)
  })

  test("pick up sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(showLoadMove(game)).toBe(true)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].cost).toBe(2)
    expect(game.moveState.addActions[0].id).toBe("test2")
    expect(game.moveState.addActions[0].parent_id).toBe("test1")
    game.moveState.loading = false

    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Rifle")
    expect(all[1].unit.name).toBe("MG 08/15")
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(0)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe(undefined)
    expect(all[1].unit.name).toBe("MG 08/15")
    expect(all[1].unit.isNormal).toBe(true)
  })

  test("can't pick up sw with no movement left", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    const loc2 = new Coordinate(1, 2)
    try {
      map.addCounter(loc2, unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }
    const unit3 = new Unit(testRMG)
    unit3.id = "test3"
    try {
      map.addCounter(loc2, unit3)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }
    const unit4 = new Unit(testRMG)
    unit4.id = "test4"
    const loc3 = new Coordinate(0, 2)
    try {
      map.addCounter(loc3, unit4)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(loc2.x, loc2.y)
    expect(showLoadMove(game)).toBe(true)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 1)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(1)

    game.moveState.move(loc3.x, loc3.y)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)
    expect(showLoadMove(game)).toBe(false)
  })

  test("leader carrying sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const unit = new Unit(testGLdr)
    unit.id = "test1"
    unit.baseMovement = 5
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    try {
      map.addCounter(loc, unit2)
    } catch(err) {
      // Warning expected for placing a unit leader can't carry
      expect(err instanceof StackingActionError).toBe(true)
    }
    organizeStacks(map)
    expect(unit.children.length).toBe(0)

    map.units[2][4].reverse()
    unit2.baseMovement = 0 // Reset so leader CAN carry
    organizeStacks(map)
    map.select(unit)
    expect(unit.children.length).toBe(1)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(2)

    expect(game.moveState.doneSelect).toBe(true)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Leader")
    expect(all[1].hex?.x).toBe(1)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("MG 08/15")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Leader")
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("MG 08/15")
  })

  test("leader may not pick up encumbered sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGLdr)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(showLoadMove(game)).toBe(false)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(0)
    game.moveState.loading = false
  })

  test("drop sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    // Testing drop at initial location and other locations
    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(map.units[2][4].filter(u => u.ghost).length).toBe(0)
    map.clearGhosts()

    // Reset to allow dropping at a different location
    game.moveState.addActions.pop()
    map.dropSelect(unit2)
    map.select(unit2)

    game.moveState.move(3, 2)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false

    expect(map.units[2][3].filter(u => u.ghost).length).toBe(1)

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(3)

    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("MG 08/15")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Rifle")
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Rifle")
    expect(all[1].unit.name).toBe("MG 08/15")
    expect(all[1].unit.isNormal).toBe(true)
  })

  test("move gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const loc = new Coordinate(3, 2)
    const unit = new Unit(testGCrew)
    unit.id = "test1"
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.path[0].facing).toBe(1)

    expect(mapSelectMovement(game, false)).toBe(2)
    expect(mapSelectMovement(game, true)).toBe(2)

    expect(showLaySmoke(game)).toBe(false)
    expect(showDropMove(game)).toBe(true)
    expect(showLoadMove(game)).toBe(false)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(4, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)

    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Open)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(game.moveState.path.length).toBe(3)
    expect(game.moveState.path[2].facing).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[1].unit.facing).toBe(2)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[1].unit.facing).toBe(1)
  })

  test("move gun into trees", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const loc = new Coordinate(3, 2)
    const unit = new Unit(testGCrew)
    unit.id = "test1"
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 2
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.path[0].facing).toBe(2)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 3)

    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(3)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(3)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
  })

  test("move gun into all move trees", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    const loc = new Coordinate(3, 2)
    const unit = new Unit(testGCrew)
    unit.id = "test1"
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 2
    unit2.baseMovement = 1
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(true)
    expect(game.moveState.path[0].facing).toBe(2)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.All)

    game.moveState.move(3, 3)

    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(3)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(3)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
  })

  test("can't pick up gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGCrew)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    // Can't load after moving
    game.moveState.move(3, 2)
    expect(showLoadMove(game)).toBe(false)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(0)
  })

  test("pick up gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGCrew)
    const loc = new Coordinate(3, 2)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1
    try {
      map.addCounter(loc, unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    unit.id = "test1"
    map.addCounter(loc, unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(true)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(1)
    game.moveState.loading = false

    expect(showLoadMove(game)).toBe(false)

    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Crew")
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("3.7cm Pak 36")
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Crew")
    expect(all[1].unit.isNormal).toBe(true)
  })

  test("drop gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(3, 2)

    const unit = new Unit(testGCrew)
    unit.id = "test1"
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1
    map.addCounter(loc, unit2)
    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)

    expect(map.units[2][3].filter(u => u.ghost).length).toBe(0)

    expect(mapSelectMovement(game, false)).toBe(2)
    expect(mapSelectMovement(game, true)).toBe(2)

    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Crew")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Crew")
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
  })

  test("picking up opponenet sw", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGMG)
    unit2.nation = "ussr"
    unit2.id = "test2"
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(showLoadMove(game)).toBe(true)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].cost).toBe(2)
    expect(game.moveState.addActions[0].id).toBe("test2")
    expect(game.moveState.addActions[0].parent_id).toBe("test1")
    game.moveState.loading = false

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Rifle")
    expect(all[1].unit.name).toBe("MG 08/15")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(0)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe(undefined)
    expect(all[1].unit.name).toBe("MG 08/15")
  })

  test("picking up opponenet gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGCrew)
    const loc = new Coordinate(3, 2)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.nation = "ussr"
    unit2.facing = 1
    try {
      map.addCounter(loc, unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    unit.id = "test1"
    map.addCounter(loc, unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(true)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(1)
    game.moveState.loading = false

    expect(showLoadMove(game)).toBe(false)

    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.parent?.name).toBe("Crew")
    expect(all[1].unit.name).toBe("3.7cm Pak 36")

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Crew")
  })

  test("snow movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    map.baseTerrain = baseTerrainType.Snow
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(3)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(2)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
  })

  test("stream movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(3, 4)
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(loc, unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(4, 4)).toBe(1)
    expect(game.gameState?.openHex(2, 4)).toBe(2)
    expect(game.gameState?.openHex(2, 3)).toBe(1)

    game.moveState.move(2, 4)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(1, 4)).toBe(1)
    expect(game.gameState?.openHex(3, 4)).toBe(hexOpenType.Open)
    expect(game.gameState?.openHex(2, 3)).toBe(2)

    game.moveState.move(1, 4)
    expect(game.gameState?.openHex(2, 4)).toBe(hexOpenType.Open)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(4)
  })

  test("fence movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(3, 0)
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(loc, unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(4, 0)).toBe(1)
    expect(game.gameState?.openHex(2, 0)).toBe(2)
    expect(game.gameState?.openHex(3, 1)).toBe(1)

    game.moveState.move(2, 0)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(1, 0)).toBe(1)
    expect(game.gameState?.openHex(3, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 1)).toBe(1)

    game.moveState.move(1, 0)
    expect(game.gameState?.openHex(1, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(0)
  })

  test("tank movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    unit.facing = 1
    unit.turretFacing = 1
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(5)
    expect(mapSelectMovement(game, true)).toBe(6)

    expect(game.moveState.path[0].facing).toBe(1)
    expect(game.moveState.path[0].turret).toBe(1)

    expect(showLaySmoke(game)).toBe(false)
    expect(showDropMove(game)).toBe(false)
    expect(showLoadMove(game)).toBe(false)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(0, 0)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Open)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(4)
    expect(game.moveState.path.length).toBe(3)
    expect(game.moveState.path[2].facing).toBe(4)
    expect(game.moveState.path[2].turret).toBe(4)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)

    game.moveState.rotate(2)
    expect(game.moveState.path.length).toBe(3)
    expect(game.moveState.path[2].facing).toBe(2)
    expect(game.moveState.path[2].turret).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 0)).toBe(1)
    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Open)
    expect(game.gameState?.openHex(2, 1)).toBe(hexOpenType.Closed)

    game.moveState.rotatingTurret = true
    game.moveState.rotate(6)
    game.moveState.rotatingTurret = false
    expect(game.moveState.path.length).toBe(4)
    expect(game.moveState.path[3].facing).toBe(2)
    expect(game.moveState.path[3].turret).toBe(6)

    game.moveState.rotate(1)
    expect(game.moveState.path.length).toBe(5)
    expect(game.moveState.path[4].facing).toBe(1)
    expect(game.moveState.path[4].turret).toBe(5)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(1, 1)).toBe(1)
    expect(game.gameState?.openHex(3, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.Closed)

    game.moveState.move(1, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(0, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    let all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].marker.facing).toBe(1)
    expect(all[1].hex?.x).toBe(1)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.facing).toBe(1)
    expect(all[1].unit.turretFacing).toBe(5)
    expect(all[1].unit.isActivated).toBe(true)

    game.executeUndo(false)
    all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].marker.facing).toBe(1)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.facing).toBe(1)
    expect(all[1].unit.turretFacing).toBe(1)
    expect(all[1].unit.isNormal).toBe(true)
  })

  test("truck movement", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 3
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 4
    map.addCounter(loc, unit2)

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"
    map.addCounter(loc, unit3)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(3)
    expect(mapSelectMovement(game, true)).toBe(3)
    expect(showLaySmoke(game)).toBe(false)
    expect(showDropMove(game)).toBe(true)
    expect(showLoadMove(game)).toBe(false)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(movementPastCost(map, unit)).toBe(0.5)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(movementPastCost(map, unit)).toBe(1.5)
    expect(game.moveState.path.length).toBe(3)
    expect(game.moveState.path[2].facing).toBe(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 1)
    expect(movementPastCost(map, unit)).toBe(2.5)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(5)
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[2].hex?.x).toBe(2)
    expect(all[2].hex?.y).toBe(1)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(1)
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(4)
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isNormal).toBe(true)
  })

  test("truck dropping gun pre-turn", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 4
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 4
    map.addCounter(loc, unit2)

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"
    map.addCounter(loc, unit3)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(4)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].facing).toBe(4)
    expect(game.moveState.addActions[0].cost).toBe(1)
    expect(map.units[2][3].filter(u => u.ghost).length).toBe(1)

    game.moveState.rotate(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.facing).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Crew")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("3.7cm Pak 36")
    expect(all[2].unit.parent).toBe(undefined)
    expect(all[2].unit.facing).toBe(4)
    expect(all[2].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(1)
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(4)
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isNormal).toBe(true)
  })

  test("truck dropping gun post-turn", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 4
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 4
    map.addCounter(loc, unit2)

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"
    map.addCounter(loc, unit3)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(4)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].facing).toBe(5)
    expect(game.moveState.addActions[0].cost).toBe(1)
    expect(map.units[2][3].filter(u => u.ghost).length).toBe(1)
    expect(game.gameState?.openHex(2, 1)).toBe(1)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.facing).toBe(2)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("Crew")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("3.7cm Pak 36")
    expect(all[2].unit.parent).toBe(undefined)
    expect(all[2].unit.facing).toBe(5)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(1)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(4)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
  })

  test("truck dropping infantry", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 4
    map.addCounter(loc, unit)

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 4
    map.addCounter(loc, unit2)

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"
    map.addCounter(loc, unit3)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(4)
    expect(mapSelectMovement(game, true)).toBe(4)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[2],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].facing).toBe(undefined)
    expect(game.moveState.addActions[0].cost).toBe(1)
    expect(map.units[2][3].filter(u => u.ghost).length).toBe(1)
    expect(game.gameState?.openHex(2, 1)).toBe(1)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(1)
    expect(all[0].unit.facing).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(5)
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent).toBe(undefined)
    expect(all[2].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(1)
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(4)
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isNormal).toBe(true)
  })

  test("truck loading gun", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 4

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"

    try {
      map.addCounter(loc, unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }
    map.addCounter(loc, unit)
    map.addCounter(loc, unit3)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(4)
    expect(mapSelectMovement(game, true)).toBe(4)

    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.loading = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].facing).toBe(1)
    expect(game.moveState.addActions[0].cost).toBe(1)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(5)
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[2].hex?.x).toBe(2)
    expect(all[2].hex?.y).toBe(1)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("3.7cm Pak 36")
    expect(all[0].unit.children.length).toBe(0)
    expect(all[0].unit.facing).toBe(1)
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(1)
    expect(all[1].unit.name).toBe("Opel Blitz")
    expect(all[1].unit.parent).toBe(undefined)
    expect(all[1].unit.facing).toBe(1)
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isNormal).toBe(true)
  })

  test("truck loading infantry", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const loc = new Coordinate(4, 2)

    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.facing = 1
    unit.baseMovement = 4

    const unit2 = new Unit(testGGun)
    unit2.id = "test2"
    unit2.facing = 1

    const unit3 = new Unit(testGCrew)
    unit3.id = "test3"

    map.addCounter(loc, unit3)
    map.addCounter(loc, unit)
    map.addCounter(loc, unit2)

    organizeStacks(map)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(mapSelectMovement(game, false)).toBe(4)
    expect(mapSelectMovement(game, true)).toBe(4)

    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.loading = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].facing).toBe(undefined)
    expect(game.moveState.addActions[0].cost).toBe(1)

    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(3, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(3, 2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 2)).toBe(0.5)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.rotate(2)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(true)
    expect(game.gameState?.openHex(2, 1)).toBe(1)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 1)
    expect(game.gameState?.rotateOpen).toBe(true)
    expect(game.gameState?.rotatePossible).toBe(false)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 0)).toBe(hexOpenType.Closed)

    game.gameState?.finish()

    let all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(1)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Opel Blitz")
    expect(all[0].unit.children.length).toBe(2)
    expect(all[0].unit.facing).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(2)
    expect(all[1].hex?.y).toBe(1)
    expect(all[1].unit.children.length).toBe(0)
    expect(all[1].unit.name).toBe("3.7cm Pak 36")
    expect(all[1].unit.parent?.name).toBe("Opel Blitz")
    expect(all[1].unit.facing).toBe(5)
    expect(all[1].unit.isActivated).toBe(true)
    expect(all[2].hex?.x).toBe(2)
    expect(all[2].hex?.y).toBe(1)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("Crew")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isActivated).toBe(true)

    game.executeUndo(false)

    all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.parent?.name).toBe(undefined)
    expect(all[0].unit.name).toBe("Crew")
    expect(all[0].unit.children.length).toBe(0)
    expect(all[0].unit.facing).toBe(1)
    expect(all[0].unit.isNormal).toBe(true)
    expect(all[1].hex?.x).toBe(4)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.children.length).toBe(1)
    expect(all[1].unit.name).toBe("Opel Blitz")
    expect(all[1].unit.parent).toBe(undefined)
    expect(all[1].unit.facing).toBe(1)
    expect(all[1].unit.isNormal).toBe(true)
    expect(all[2].hex?.x).toBe(4)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.children.length).toBe(0)
    expect(all[2].unit.name).toBe("3.7cm Pak 36")
    expect(all[2].unit.parent?.name).toBe("Opel Blitz")
    expect(all[2].unit.isNormal).toBe(true)
  })

  test("moving into wire", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)

    const feature = new Feature(testWire)
    feature.id = "wire"
    map.addCounter(new Coordinate(3, 2), feature)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("Wire")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].feature.name).toBe("Rifle")
  })

  test("moving out of wire", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)

    const feature = new Feature(testWire)
    feature.id = "wire"
    map.addCounter(new Coordinate(4, 2), feature)
    map.select(unit)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(4, 3)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.All)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(4)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("Wire")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].feature.name).toBe("Rifle")
  })

  test("moving into mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMine)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Rifle moved from E3 to D3, mine roll (2d10): target 12, rolled 20 [2d10: 10 + 10], hit"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a mine roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("mines target both horse and carried unit", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGHorse)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMine)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [tloc], to: tloc, incendiary: true, critical: false },
      { unit: unit2, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Horse moved from E3 to D3, mine roll (2d10): target 12, rolled 20 [2d10: 10 + 10], hit"
    )
  })

  test("mines remove bike and target carried unit", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGBike)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMine)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit2, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Bicycle moved from E3 to D3, vehicle destroyed by mines"
    )
  })

  test("moving into AP mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMineAP)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Rifle moved from E3 to D3, mine roll (2d10): target 12, rolled 20 [2d10: 10 + 10], hit"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AP Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a mine roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("moving into AT mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMineAT)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(game.lastAction?.stringValue).toBe(
      "German Rifle moved from E3 to D3, AT mines have no effect"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AT Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    game.executeUndo(false)
  })

  test("moving bicycle into AT mines has no effect", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGBike)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMineAT)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(game.lastAction?.stringValue).toBe(
      "German Bicycle moved from E3 to D3, AT mines have no effect"
    )

    const all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AT Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Bicycle")
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.name).toBe("Rifle")

    expect(game.eliminatedUnits.length).toBe(0)
  })

  test("moving horse into AT mines has no effect", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGHorse)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMineAT)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(game.lastAction?.stringValue).toBe(
      "German Horse moved from E3 to D3, AT mines have no effect"
    )

    const all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AT Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Horse")
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.name).toBe("Rifle")

    expect(game.eliminatedUnits.length).toBe(0)
  })

  test("moving motorcycles into AT mines destroys them", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGMotorcycle)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMineAT)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit2, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Dnepr M-72 moved from E3 to D3, vehicle destroyed by mines"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AT Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    expect(game.eliminatedUnits.length).toBe(1)
    expect(game.eliminatedUnits[0].name).toBe("Dnepr M-72")
  })

  test("moving motorcycles into AP mines destroys them", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGMotorcycle)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMineAP)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit2, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Dnepr M-72 moved from E3 to D3, vehicle destroyed by mines"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AP Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    expect(game.eliminatedUnits.length).toBe(1)
    expect(game.eliminatedUnits[0].name).toBe("Dnepr M-72")
  })

  test("moving truck into AP mines destroys them", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTruck)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    map.addCounter(floc, unit2)
    map.select(unit)

    const feature = new Feature(testMineAP)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([
      { unit: unit2, from: [tloc], to: tloc, incendiary: true, critical: false },
    ])

    expect(game.lastAction?.stringValue).toBe(
      "German Opel Blitz moved from E3 to D3, vehicle destroyed by mines"
    )

    const all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AP Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Opel Blitz")
    expect(all[1].unit.isWreck).toBe(true)
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.name).toBe("Rifle")

    expect(game.eliminatedUnits.length).toBe(1)
    expect(game.eliminatedUnits[0].name).toBe("Opel Blitz")
  })

  test("moving tank into AP mines has no effect", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMineAP)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)
    organizeStacks(map)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.gameState?.finish()

    expect(game.moraleChecksNeeded).toStrictEqual([])

    expect(game.lastAction?.stringValue).toBe(
      "German PzKpfw 35(t) moved from E3 to D3, AP mines have no effect"
    )

    const all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AP Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].marker.type).toBe("tracked_hull")
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.name).toBe("PzKpfw 35(t)")
  })

  test("vehicle moving into mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMine)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(unit.isWreck).toBe(true)

    expect(game.lastAction?.stringValue).toBe(
      "German PzKpfw 35(t) moved from E3 to D3, mine roll (2d10): target 13, " +
        "rolled 20 [2d10: 10 + 10], vehicle destroyed"
    )

    expect(game.fireStartCheckNeeded).toStrictEqual([{
      loc: new Coordinate(3, 2), vehicle: true, tank: true, incendiary: false,
      vehicle_incendiary: false, nation: "ger", player_nation: "ger",
    }])

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("PzKpfw 35(t)")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a mine roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("vehicle moving into AP mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMineAP)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(unit.isWreck).toBe(false)

    expect(game.lastAction?.stringValue).toBe(
      "German PzKpfw 35(t) moved from E3 to D3, AP mines have no effect"
    )

    const all = map.allCounters
    expect(all.length).toBe(3)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AP Minefield")
    expect(all[1].marker.type).toBe(markerType.TrackedHull)
    expect(all[2].hex?.x).toBe(3)
    expect(all[2].hex?.y).toBe(2)
    expect(all[2].unit.name).toBe("PzKpfw 35(t)")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a mine roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("vehicle moving into AT mines", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGTank)
    unit.id = "test1"
    const floc = new Coordinate(4, 2)
    map.addCounter(floc, unit)
    map.select(unit)

    const feature = new Feature(testMineAT)
    feature.id = "mine"
    const tloc = new Coordinate(3, 2)
    map.addCounter(tloc, feature)

    game.setGameState(new MoveState(game))

    expect(game.gameState?.openHex(3, 2)).toBe(hexOpenType.All)

    game.moveState.move(3, 2)
    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(4, 2)).toBe(hexOpenType.Closed)

    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.gameState?.finish()
    Math.random = original

    expect(game.moraleChecksNeeded).toStrictEqual([])
    expect(unit.isWreck).toBe(true)

    expect(game.lastAction?.stringValue).toBe(
      "German PzKpfw 35(t) moved from E3 to D3, mine roll (2d10): target 13, " +
        "rolled 20 [2d10: 10 + 10], vehicle destroyed"
    )

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.name).toBe("AT Minefield")
    expect(all[1].hex?.x).toBe(3)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("PzKpfw 35(t)")

    try {
      game.executeUndo(false)
    } catch(err) {
      // Can't roll back a mine roll
      expect(err instanceof IllegalActionError).toBe(true)
    }
  })

  test("movement triggers sniper", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    game.alliedSniper = new Feature({
      id: "sniper-1", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 8, o: { q: 3 }, ft: 1
    })
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    unit2.baseMovement = 3
    map.addCounter(loc, unit2)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.move(0, 2)
    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    const loc2 = new Coordinate(0, 2)
    expect(game.sniperNeeded).toStrictEqual([
      { unit, loc: loc2 }, { unit: unit2, loc: loc2 }
    ])
  })

  test("same nation sniper move doesn't trigger", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    game.axisSniper = new Feature({
      id: "sniper-2", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
    })
    const unit = new Unit(testGInf)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    unit2.baseMovement = 3
    map.addCounter(loc, unit2)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)

    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.move(0, 2)
    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")

    expect(game.sniperNeeded).toStrictEqual([])
  })

  test("vehicle move doesn't trigger sniper", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    game.alliedSniper = new Feature({
      id: "sniper-1", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
    })
    const unit = new Unit(testGTank)
    unit.id = "test1"
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.move(3, 2)
    game.moveState.move(2, 2)
    game.moveState.move(1, 2)
    game.moveState.move(0, 2)
    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].hasMarker).toBe(true)
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("PzKpfw 35(t)")

    expect(game.sniperNeeded).toStrictEqual([])
  })

  test("undo movement works", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    map.victoryHexes.push({x: 2, y: 2, player: 1})
    expect(map.victoryAt(new Coordinate(2, 2))).toBe(1)

    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    game.moveState.move(3, 2)
    expect(game.moveState.addActions.length).toBe(0)

    game.moveState.move(2, 2)
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].type).toBe("vp")

    game.moveState.unmove()
    expect(game.moveState.addActions.length).toBe(0)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].type).toBe("vp")
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
  })

  test("leader doesn't affect VP hexes", () => {
    const game = createMoveGame()
    const map = game.scenario.map

    map.victoryHexes.push({x: 2, y: 2, player: 1})
    expect(map.victoryAt(new Coordinate(2, 2))).toBe(1)

    const unit = new Unit(testGLdr)
    unit.id = "test1"
    unit.baseMovement = 3
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))

    game.moveState.move(3, 2)
    expect(game.moveState.addActions.length).toBe(0)

    game.moveState.move(2, 2)
    expect(game.moveState.addActions.length).toBe(0)

    game.moveState.unmove()
    expect(game.moveState.addActions.length).toBe(0)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.moveState.addActions.length).toBe(0)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)

    game.gameState?.finish()
    expect(map.victoryAt(new Coordinate(2, 2))).toBe(1)
  })

  test("undoing drop works", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    unit.smokeCapable = false // any unit in stack is enough for smoke
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGInf)
    unit2.id = "test2"
    unit2.baseMovement = 3
    map.addCounter(loc, unit2)

    game.setGameState(new MoveState(game))
    game.moveState.multiselect()

    expect(game.gameState?.selection.length).toBe(2)
    expect(game.moveState.doneSelect).toBe(false)

    game.moveState.move(3, 2)

    game.moveState.dropping = true
    select(map, {
      counter: map.countersAt(loc)[1],
      target: { type: "map", xy: loc }
    }, () => {})
    game.moveState.dropping = false
    expect(game.moveState.addActions.length).toBe(1)
    expect(map.units[2][3].filter(u => u.ghost).length).toBe(1)

    game.moveState.unmove()
    expect(game.moveState.addActions.length).toBe(0)
    expect(map.units[2][3].filter(u => u.ghost).length).toBe(0)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(0, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(hexOpenType.Closed)
    expect(showDropMove(game)).toBe(false)

    game.gameState?.finish()

    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(0)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("Rifle")
    expect(all[0].unit.isActivated).toBe(true)
    expect(all[1].hex?.x).toBe(0)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")
    expect(all[1].unit.isActivated).toBe(true)
  })

  test("undoing smoke works", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(4, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    game.moveState.smokeToggle()

    expect(game.moveState.addActions.length).toBe(0)
    game.moveState.move(3, 3)
    expect(showLaySmoke(game)).toBe(true)
    expect(game.moveState.smoke).toBe(true)
    expect(game.moveState.addActions.length).toBe(1)
    expect(map.units[3][3].filter(u => u.ghost).length).toBe(1)
    expect(game.moveState.path.length).toBe(1)

    game.moveState.smokeToggle()

    expect(game.gameState?.openHex(3, 2)).toBe(1)
    expect(game.gameState?.openHex(4, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.unmove()
    expect(game.moveState.addActions.length).toBe(0)
    expect(map.units[3][3].filter(u => u.ghost).length).toBe(0)

    game.moveState.move(3, 2)
    expect(game.moveState.path.length).toBe(2)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 3)).toBe(1)
    expect(game.gameState?.openHex(3, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(1)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(1)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.isActivated).toBe(true)
  })

  test("undoing pick up works", () => {
    const game = createMoveGame()
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    unit.baseMovement = 3
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, unit)
    map.select(unit)

    const unit2 = new Unit(testGMG)
    unit2.id = "test2"
    try {
      map.addCounter(new Coordinate(3, 2), unit2)
    } catch(err) {
      // Warning expected for placing a unit by itself
      expect(err instanceof StackingActionError).toBe(true)
    }

    game.setGameState(new MoveState(game))

    expect(showLoadMove(game)).toBe(false)

    game.moveState.move(3, 2)
    expect(showLoadMove(game)).toBe(true)
    game.moveState.loading = true
    select(map, {
      counter: map.countersAt(new Coordinate(3, 2))[0],
      target: { type: "map", xy: new Coordinate(3, 2) }
    }, () => {})
    expect(game.moveState.addActions.length).toBe(1)
    expect(game.moveState.addActions[0].cost).toBe(2)
    expect(game.moveState.addActions[0].id).toBe("test2")
    expect(game.moveState.addActions[0].parent_id).toBe("test1")
    game.moveState.loading = false

    expect(game.gameState?.openHex(2, 2)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(3, 3)).toBe(hexOpenType.Closed)

    game.moveState.unmove()
    expect(game.moveState.addActions.length).toBe(0)

    game.moveState.move(2, 2)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 3)).toBe(1)

    game.moveState.move(1, 2)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 3)).toBe(hexOpenType.Closed)

    game.gameState?.finish()
    const all = map.allCounters
    expect(all.length).toBe(2)
    expect(all[0].hex?.x).toBe(3)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].unit.name).toBe("MG 08/15")
    expect(all[1].hex?.x).toBe(1)
    expect(all[1].hex?.y).toBe(2)
    expect(all[1].unit.name).toBe("Rifle")
  })

  test("bridge movement with stream", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] }, s: { d: [3, 5] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [2, 6] } }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", s: { d: [3, 5] } }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(3, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 1)).toBe(2)
    expect(game.gameState?.openHex(2, 3)).toBe(2)

    game.moveState.move(2, 2)
    expect(movementPastCost(map, unit)).toBe(1)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 1)).toBe(2)
    expect(game.gameState?.openHex(1, 3)).toBe(2)

    game.moveState.move(1, 3)
    expect(movementPastCost(map, unit)).toBe(3)
  })

  test("bridge movement with shallow water", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "y", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(3, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 1)).toBe(3)
    expect(game.gameState?.openHex(2, 3)).toBe(3)

    game.moveState.move(2, 2)
    expect(movementPastCost(map, unit)).toBe(1)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 1)).toBe(3)
    expect(game.gameState?.openHex(1, 3)).toBe(3)

    game.moveState.move(1, 3)
    expect(movementPastCost(map, unit)).toBe(4)
  })

  test("bridge movement with deep water", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "w", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
        { t: "o", r: { d: [1, 4] } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "w" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(3, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.gameState?.openHex(2, 2)).toBe(1)
    expect(game.gameState?.openHex(2, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(2, 3)).toBe(hexOpenType.Closed)

    game.moveState.move(2, 2)
    expect(movementPastCost(map, unit)).toBe(1)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 1)).toBe(hexOpenType.Closed)
    expect(game.gameState?.openHex(1, 3)).toBe(hexOpenType.Closed)
  })

  test("movement from higher cost terrain is correct", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o", st: { sh: "l" }, d: 1 }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.gameState?.openHex(1, 2)).toBe(1)
    expect(game.gameState?.openHex(1, 1)).toBe(1)

    game.moveState.move(1, 2)
    expect(movementPastCost(map, unit)).toBe(1)
    expect(game.gameState?.openHex(0, 2)).toBe(1)
    expect(game.gameState?.openHex(0, 1)).toBe(1)
  })

  test("vehicle movement not along path", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "b", r: { t: "p", d: [3, 5] }}, { t: "o", r: { t: "p", d: [2, 6] } }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGTruck)
    unit.id = "test1"
    unit.baseMovement = 4
    unit.facing = 2
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(3, 2)).toBe(hexOpenType.Closed)
    expect(game.moveState.rotatePossible).toBe(true)

    game.moveState.rotate(4)
    expect(movementPastCost(map, unit)).toBe(2)
    expect(game.moveState.openHex(3, 2)).toBe(1)
    expect(game.moveState.rotatePossible).toBe(true)

    game.moveState.move(3, 2)
    expect(movementPastCost(map, unit)).toBe(3)
    expect(game.moveState.openHex(4, 2)).toBe(1)
    expect(game.moveState.rotatePossible).toBe(true)
  })

  test("cave movement", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "v" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "v" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testJapSNLF)
    unit.id = "test1"
    map.addCounter(new Coordinate(1, 1), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(4, 4)).toBe(hexOpenType.Closed)
    game.scenario.specialRules.push("axis_cave_movement")
    expect(game.moveState.openHex(4, 4)).toBe(2)

    game.moveState.move(4, 4)
    expect(movementPastCost(map, unit)).toBe(2)
  })

  test("winter movement", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(1, 1), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(2, 1)).toBe(3)
    expect(game.moveState.openHex(1, 2)).toBe(2)
    expect(game.moveState.openHex(2, 2)).toBe(2)

    game.scenario.specialRules.push("winter")
    expect(game.moveState.openHex(2, 1)).toBe(1)
    expect(game.moveState.openHex(1, 2)).toBe(1)
    expect(game.moveState.openHex(2, 2)).toBe(1)

    game.moveState.move(2, 2)
    expect(movementPastCost(map, unit)).toBe(1)
  })

  test("snow movement", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "y" }, { t: "o" }, { t: "o" }],
      [
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
        { t: "o", s: { t: "s", d: [1, 4] } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(1, 1), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(2, 1)).toBe(3)
    expect(game.moveState.openHex(1, 2)).toBe(2)
    expect(game.moveState.openHex(2, 2)).toBe(2)

    map.baseTerrain = baseTerrainType.Snow
    expect(game.moveState.openHex(2, 1)).toBe(2)
    expect(game.moveState.openHex(1, 2)).toBe(2)
    expect(game.moveState.openHex(2, 2)).toBe(2)

    game.moveState.move(2, 2)
    expect(movementPastCost(map, unit)).toBe(2)
  })

  test("movement along path in mud", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "p" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "p" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [
        { t: "o" }, { t: "o" }, { t: "o", r: { d: [2, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(2, 1)).toBe(1)
    expect(game.moveState.openHex(3, 2)).toBe(1)
    expect(game.moveState.openHex(2, 3)).toBe(1)

    map.baseTerrain = baseTerrainType.Mud
    expect(game.moveState.openHex(2, 1)).toBe(2)
    expect(game.moveState.openHex(3, 2)).toBe(1)
    expect(game.moveState.openHex(2, 3)).toBe(2)

    game.moveState.move(3, 2)
    expect(movementPastCost(map, unit)).toBe(1)
  })

  test("vehicle movement along path in mud", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "p" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "p" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [
        { t: "o" }, { t: "o" }, { t: "o", r: { d: [2, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
        { t: "o", r: { d: [1, 4], t: "p" } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGTruck)
    unit.facing = 4
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(3, 2)).toBe(1)
    expect(game.moveState.openHex(1, 2)).toBe(2)

    map.baseTerrain = baseTerrainType.Mud
    expect(game.moveState.openHex(3, 2)).toBe(2)
    expect(game.moveState.openHex(1, 2)).toBe(4)

    game.moveState.move(3, 2)
    expect(movementPastCost(map, unit)).toBe(2)
  })

  test("vehicle movement along road in mud", () => {
    const game = createBlankGame([
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "d" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o", r: { d: [2, 5], t: "d" } }, { t: "o" }, { t: "o" }, { t: "o" }],
      [
        { t: "o" }, { t: "o" }, { t: "o", r: { d: [2, 4], t: "d" } },
        { t: "o", r: { d: [1, 4], t: "d" } },
        { t: "o", r: { d: [1, 4], t: "d" } },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ])
    const map = game.scenario.map
    const unit = new Unit(testGTruck)
    unit.facing = 4
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.setGameState(new MoveState(game))
    expect(movementPastCost(map, unit)).toBe(0)
    expect(game.moveState.openHex(3, 2)).toBe(0.5)
    expect(game.moveState.openHex(1, 2)).toBe(2)

    map.baseTerrain = baseTerrainType.Mud
    expect(game.moveState.openHex(3, 2)).toBe(0.5)
    expect(game.moveState.openHex(1, 2)).toBe(4)

    game.moveState.move(3, 2)
    expect(movementPastCost(map, unit)).toBe(0.5)
  })

  test("escape", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    map.escapeHexes.push({ x: 4, y: 2, player: 2 })
    const unit = new Unit(testGInf)
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.scenario.specialRules.push("axis_escape")
    game.setGameState(new MoveState(game))

    expect(showMoveEscape(game)).toBe(false)
    game.moveState.move(3, 2)
    expect(showMoveEscape(game)).toBe(false)
    game.moveState.move(4, 2)
    expect(showMoveEscape(game)).toBe(true)

    expect(game.playerOneScore).toBe(10)
    expect(game.playerTwoScore).toBe(10)

    game.moveState.escape()
    game.moveState.finish()

    expect(game.playerOneScore).toBe(10)
    expect(game.playerTwoScore).toBe(16)

    let all = map.allCounters
    expect(all.length).toBe(0)

    expect(game.escapedUnits.length).toBe(1)
    expect(game.escapedUnits[0].id).toBe("test1")

    expect(game.actions[0].stringValue).toBe("German Rifle moved from C3 to E3, escaped from map")

    game.executeUndo(false)
    all = map.allCounters
    expect(all.length).toBe(1)
    expect(all[0].hex?.x).toBe(2)
    expect(all[0].hex?.y).toBe(2)
    expect(all[0].feature.id).toBe("test1")

    expect(game.escapedUnits.length).toBe(0)

    expect(game.playerOneScore).toBe(10)
    expect(game.playerTwoScore).toBe(10)
  })

  test("escape can't move with no movement left", () => {
    const game = createBlankGame()
    const map = game.scenario.map
    map.escapeHexes.push({ x: 4, y: 2, player: 2 })
    const unit = new Unit(testGInf)
    unit.baseMovement = 2
    unit.id = "test1"
    map.addCounter(new Coordinate(2, 2), unit)
    map.select(unit)

    game.scenario.specialRules.push("axis_escape")
    game.setGameState(new MoveState(game))

    expect(showMoveEscape(game)).toBe(false)
    game.moveState.move(3, 2)
    expect(showMoveEscape(game)).toBe(false)
    game.moveState.move(4, 2)
    expect(showMoveEscape(game)).toBe(false)
  })
});
