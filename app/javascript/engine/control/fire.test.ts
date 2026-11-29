import { describe, expect, test, vi } from "vitest"
import { baseToHit, chance2D10, chanceD10x10 } from "../../utilities/utilities"
import { Coordinate, featureType, sponsonType, terrainType, weatherType } from "../../utilities/commonTypes"
import Unit from "../Unit"
import Game from "../Game"
import select from "./select"
import {
  armorHitModifiers, fireHindrance, firepower, hitFromArc, moraleModifiers, rangeMultiplier,
  untargetedModifiers
} from "./fire"
import Counter from "../Counter"
import IllegalActionError from "../actions/IllegalActionError"
import organizeStacks from "../support/organizeStacks"
import { GameActionDiceResult, GameActionPath } from "../GameAction"
import Feature from "../Feature"
import {
  createBlankGame, createFireGame, testGAC, testGCrew, testGFT, testGGun, testGInf, testGLdr,
  testGMC, testGMG, testGMortar, testGRadio, testGRadioAS, testGRadioNapalm, testGSC, testGTank,
  testGTruck, testITank, testJapSNLF, testJSC, testPill, testRBike, testRDump, testRGun, testRHorse, testRHT,
  testRInf, testRLdr, testRMG, testRRadio, testRSPG, testRTank, testRTD, testRTruck, testSmoke, testWire
} from "./testHelpers"
import FireState from "./state/FireState"
import { StateSelection, stateType } from "./state/BaseState"
import FireStartState from "./state/FireStartState"
import { deHTML } from "../../utilities/graphics"
import { fireHelpText, moraleHelpText } from "../support/help"
import MoraleCheckState from "./state/MoraleCheckState"
import { HexData } from "../Hex"
import actionsAvailable from "./actionsAvailable"

describe("ranged fire attacks", () => {
  describe("probability checks", () => {
    test("chance2D10", () => {
      expect(chance2D10(0)).toBe(99)
      expect(chance2D10(3)).toBe(97)
      expect(chance2D10(18)).toBe(3)
      expect(chance2D10(19)).toBe(1)
      expect(chance2D10(20)).toBe(0)
      expect(chance2D10(25)).toBe(0)
    })

    test("chanceD10x10", () => {
      expect(chanceD10x10(0)).toBe(100)
      expect(chanceD10x10(1)).toBe(99)
      expect(chanceD10x10(2)).toBe(97)
      expect(chanceD10x10(23)).toBe(52)
      expect(chanceD10x10(24)).toBe(48)
      expect(chanceD10x10(89)).toBe(3)
      expect(chanceD10x10(90)).toBe(1)
      expect(chanceD10x10(99)).toBe(1)
      expect(chanceD10x10(100)).toBe(0)
      expect(chanceD10x10(111)).toBe(0)
    })
  })

  describe("hit from arc", () => {
    test("has correct values", () => {
      const game = createBlankGame()
      const map = game.scenario.map

      const target1 = new Unit(testGTank)
      target1.id = "target1"
      target1.facing = 4
      target1.turretFacing = 4
      const loc = new Coordinate(2, 2)
      map.addCounter(loc, target1)
      const target2 = new Unit(testGTank)
      target2.id = "target2"
      target2.facing = 1
      target2.turretFacing = 1
      map.addCounter(loc, target2)

      // 0: front, 1: side, 2: back
      expect(hitFromArc(game, target1, new Coordinate(3, 2), loc, false)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(3, 2), loc, true)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(4, 2), loc, false)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(4, 2), loc, true)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(1, 2), loc, false)).toBe(2)
      expect(hitFromArc(game, target1, new Coordinate(1, 2), loc, true)).toBe(2)
      expect(hitFromArc(game, target1, new Coordinate(0, 2), loc, false)).toBe(2)
      expect(hitFromArc(game, target1, new Coordinate(0, 2), loc, true)).toBe(2)

      expect(hitFromArc(game, target1, new Coordinate(3, 1), loc, false)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(3, 1), loc, true)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(2, 1), loc, false)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(2, 1), loc, true)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(1, 1), loc, false)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(1, 1), loc, true)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(0, 1), loc, false)).toBe(2)
      expect(hitFromArc(game, target1, new Coordinate(0, 1), loc, true)).toBe(2)

      expect(hitFromArc(game, target1, new Coordinate(3, 3), loc, false)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(3, 3), loc, true)).toBe(0)
      expect(hitFromArc(game, target1, new Coordinate(2, 3), loc, false)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(2, 3), loc, true)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(1, 3), loc, false)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(1, 3), loc, true)).toBe(1)
      expect(hitFromArc(game, target1, new Coordinate(0, 3), loc, false)).toBe(2)
      expect(hitFromArc(game, target1, new Coordinate(0, 3), loc, true)).toBe(2)

      expect(hitFromArc(game, target2, new Coordinate(3, 2), loc, false)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(3, 2), loc, true)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(4, 2), loc, false)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(4, 2), loc, true)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(1, 2), loc, false)).toBe(0)
      expect(hitFromArc(game, target2, new Coordinate(1, 2), loc, true)).toBe(0)
      expect(hitFromArc(game, target2, new Coordinate(0, 2), loc, false)).toBe(0)
      expect(hitFromArc(game, target2, new Coordinate(0, 2), loc, true)).toBe(0)

      expect(hitFromArc(game, target2, new Coordinate(3, 1), loc, false)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(3, 1), loc, true)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(2, 1), loc, false)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(2, 1), loc, true)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(1, 1), loc, false)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(1, 1), loc, true)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(0, 1), loc, false)).toBe(0)
      expect(hitFromArc(game, target2, new Coordinate(0, 1), loc, true)).toBe(0)

      expect(hitFromArc(game, target2, new Coordinate(3, 3), loc, false)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(3, 3), loc, true)).toBe(2)
      expect(hitFromArc(game, target2, new Coordinate(2, 3), loc, false)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(2, 3), loc, true)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(1, 3), loc, false)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(1, 3), loc, true)).toBe(1)
      expect(hitFromArc(game, target2, new Coordinate(0, 3), loc, false)).toBe(0)
      expect(hitFromArc(game, target2, new Coordinate(0, 3), loc, true)).toBe(0)
    })
  })

  const makeAction = (game: Game, ids: string[]): StateSelection[] => {
    return ids.map(id => {
      const counter = game.findCounterById(id) as Counter
      const hex = counter.hex as Coordinate
      return { x: hex.x, y: hex.y, id, name: counter.unit.id, counter }
    })
  }

  describe("fire action", () => {
    test("can fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      expect(game.currentPlayer).toBe(2)
      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original
      expect(game.currentPlayer).toBe(1)

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )

      expect(firing.isActivated).toBe(true)

      try {
        game.executeUndo(false)
      } catch(err) {
        expect(err instanceof IllegalActionError).toBe(true)
      }
    })

    test("fire2", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      target.pin(game)
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for adjacent")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("fire3", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      target.activate()
      const tloc = new Coordinate(4, 4)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(2)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-3)
      expect(mc.why.length).toBe(1)
      expect(mc.why[0]).toBe("- minus morale 3")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: false }]
      )
    })

    test("fire4", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      target.exhaust()
      const tloc = new Coordinate(2, 4)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-6)
      expect(mc.why.length).toBe(2)
      expect(mc.why[0]).toBe("- minus morale 3")
      expect(mc.why[1]).toBe("- minus cover 3")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("fire5", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      target.tire()
      const tloc = new Coordinate(0, 2)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(0)
      expect(mods.why.length).toBe(0)

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-5)
      expect(mc.why.length).toBe(2)
      expect(mc.why[0]).toBe("- minus morale 3")
      expect(mc.why[1]).toBe("- minus cover 2")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: false }]
      )
    })

    test("fire6", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      target.break(game)
      const tloc = new Coordinate(2, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-3)
      expect(mc.why.length).toBe(2)
      expect(mc.why[0]).toBe("- minus morale 1")
      expect(mc.why[1]).toBe("- minus cover 2")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("fire on supply dump", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRDump)
      target.id = "target1"
      const tloc = new Coordinate(2, 0)
      map.addCounter(tloc, target)

      expect(target.canCarrySupport).toBe(false)
      expect(target.canHandle).toBe(false)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].name).toBe("Port Facility")
      expect(game.playerOneScore).toBe(10)
      expect(game.playerTwoScore).toBe(16)
    })

    test("firing with weather", () => {
      const game = createFireGame()
      const map = game.scenario.map
      map.baseWeather = weatherType.Fog
      map.currentWeather = weatherType.Fog
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(1)
      expect(mods.why.length).toBe(2)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")
      expect(mods.why[1]).toBe("- plus 2 for current weather")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: false }]
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 14, rolled 20 [2d10: 10 + 10]: hit"
      )
      expect(game.actions[0].stringValue).toBe(
        "German Rifle at D3 fired at Soviet Rifle at E1; target 14, rolled 20 [2d10: 10 + 10]: hit"
      )
    })

    test("firing with night", () => {
      const game = createFireGame()
      const map = game.scenario.map
      map.night = true
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(0)
      expect(mods.why.length).toBe(2)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")
      expect(mods.why[1]).toBe("- plus 1 for night")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: false }]
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 13, rolled 20 [2d10: 10 + 10]: hit"
      )
    })

    test("wall flip", () => {
      const game = createFireGame([
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o", b: "w", be: [2] }, { t: "o" }, { t: "o" }],
        [{ t: "f" }, { t: "o" }, { t: "o" }, { t: "b" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "b" }, { t: "o" }],
        [
          { t: "o" },
          { t: "o", s: { d: [4, 6], t: "t" } },
          { t: "o", s: { d: [1, 5], t: "t" } },
          { t: "o" }, { t: "b" }
        ],
      ])
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(2, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))
      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      expect(fireHelpText(game, tloc, target, false)).toStrictEqual([
        "attack rolls:",
        "-> to hit (2d10): 8 (72%)",
        "firepower: 17",
        "- base to hit: 9",
        "- minus 1 for half range or less",
        "-> critical hit on: 16 (15%)",
        "",
        "-> morale check (2d10): 10 (55%)",
        "base roll of 15",
        "- minus morale 3",
        "- minus cover 2",
        "-> on critical (2d10): 14 (21%)",
        "",
        "[hold down shift to hide]"
      ])

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-5)
      expect(mc.why.length).toBe(2)
      expect(mc.why[0]).toBe("- minus morale 3")
      expect(mc.why[1]).toBe("- minus cover 2")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("bunker", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(0, 2)
      map.addCounter(tloc, target)
      const pill = new Feature(testPill)
      pill.facing = 4
      pill.id = "pillbox"
      map.addCounter(tloc, pill)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(0)
      expect(mods.why.length).toBe(0)

      const mc = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc.mod).toBe(-7)
      expect(mc.why.length).toBe(2)
      expect(mc.why[0]).toBe("- minus morale 3")
      expect(mc.why[1]).toBe("- minus cover 4")

      pill.facing = 1

      const mc2 = moraleModifiers(game, target, [floc], tloc, false)
      expect(mc2.mod).toBe(-4)
      expect(mc2.why.length).toBe(2)
      expect(mc2.why[0]).toBe("- minus morale 3")
      expect(mc2.why[1]).toBe("- minus cover 1")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: false }]
      )
    })

    test("doesn't multiselection without leader", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGInf)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(firing2.selected).toBe(false)
    })

    test("multiselect with leader", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGInf)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      let fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(9)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[2],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing3.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      fp = firepower(game, makeAction(game, ["firing1", "firing3"]), target, tloc, false, [false])
      expect(fp.fp).toBe(9)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      fp = firepower(game, makeAction(game, ["firing1", "firing3", "firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(18)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      expect(baseToHit(fp.fp)).toBe(9)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("manning infantry can't be added to fire group", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGLdr)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGCrew)
      firing3.id = "firing3"
      const floc2 = new Coordinate(4, 2)
      map.addCounter(floc2, firing3)
      const firing4 = new Unit(testGGun)
      firing4.id = "firing4"
      map.addCounter(floc2, firing4)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      expect(firing4.parent).toBe(firing3)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc2)[0],
        target: { type: "map", xy: floc2 }
      }, () => {})
      select(map, {
        counter: map.countersAt(floc2)[1],
        target: { type: "map", xy: floc2 }
      }, () => {})
      expect(firing3.selected).toBe(false)
      expect(firing4.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("can't combine vehicle with group", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGLdr)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGTruck)
      firing3.id = "firing3"
      const floc2 = new Coordinate(4, 2)
      map.addCounter(floc2, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc2)[0],
        target: { type: "map", xy: floc2 }
      }, () => {})
      expect(firing3.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("can't combine flamethrower with group", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGFT)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[2],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing3.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("can't combine satchel charge with group", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGSC)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[2],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing3.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("mg with pinned unit can't fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.pin(game)
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)
      map.select(firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[0],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("mg with broken unit can't fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.break(game)
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)
      map.select(firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[0],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("can't add activated units when not activated", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.activate()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      firing2.activate()
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)
      map.select(firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[0],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("can add activated units when activated (intensive fire)", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.activate()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      firing2.activate()
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      firing3.activate()
      map.addCounter(floc, firing3)
      map.select(firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[0],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)
    })

    test("can't add exhausted units", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.exhaust()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      firing2.exhaust()
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      firing3.activate()
      map.addCounter(floc, firing3)
      map.select(firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[0],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(fire.doneSelect).toBe(false)
    })

    test("multiselect multiple hexes", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGLdr)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGInf)
      firing3.id = "firing3"
      const floc2 = new Coordinate(4, 2)
      map.addCounter(floc2, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc2)[0],
        target: { type: "map", xy: floc2 }
      }, () => {})
      expect(firing3.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const firingIDs = ["firing1", "firing2", "firing3"]
      const fp = firepower(game, makeAction(game, firingIDs), target, tloc, false, [false])
      expect(fp.fp).toBe(16)
      expect(baseToHit(fp.fp)).toBe(9)
      expect(fireHindrance(game, makeAction(game, firingIDs), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, firingIDs), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc, floc2], to: tloc, incendiary: false, critical: true }]
      )

      expect(firing.isActivated).toBe(true)
      expect(firing2.isActivated).toBe(true)
      expect(firing3.isActivated).toBe(true)
    })

    test("infantry fire can't target armored", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(false)
    })

    test("infantry can target partially armored", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(4, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRSPG)
      target.id = "target1"
      target.facing = 4
      const tloc = new Coordinate(2, 2)
      map.addCounter(tloc, target)

      const target2 = new Unit(testRSPG)
      target2.id = "target2"
      target2.facing = 1
      map.addCounter(tloc, target2)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(fire.targetSelection.length).toBe(0)
      expect(target.targetSelected).toBe(false)
      expect(target2.targetSelected).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(fire.targetSelection.length).toBe(1)
      expect(target.targetSelected).toBe(false)
      expect(target2.targetSelected).toBe(true)
    })

    test("attack against unarmored vehicle", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(7)
      expect(baseToHit(fp.fp)).toBe(13)
      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      expect(game.playerTwoScore).toBe(10)

      expect(game.currentPlayer).toBe(2)
      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original
      expect(game.currentPlayer).toBe(2)

      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 12, rolled 20 [2d10: 10 + 10]: hit, Studebaker US6 destroyed"
      )
      expect(game.playerTwoScore).toBe(14)

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
        vehicle_incendiary: false,
      }])
    })

    test("attack against multiplayer stack", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testRInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target1 = new Unit(testRInf)
      target1.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target1)
      const target2 = new Unit(testGInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testGLdr)
      target3.id = "target3"
      map.addCounter(tloc, target3)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target1.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target1, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target3, from: [floc], to: tloc, incendiary: false, critical: false },
      ])
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 13, rolled 20 [2d10: 10 + 10]: hit"
      )

      game.setGameState(new MoraleCheckState(game))
      let check = game.gameState as MoraleCheckState
      expect(check.type).toBe(stateType.MoraleCheck)
      expect(check.selection[0].id).toBe("target1")

      expect(moraleHelpText(game, tloc, target1)).toStrictEqual([
        "morale check roll:",
        "- base of 15",
        "- minus morale 3",
        "",
        "morale check pass: 12 (36%)",
        "unit pinned on exact roll (9%)",
        "",
        "[hold down shift to hide]",
      ])

      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()

      expect(deHTML(game.lastAction?.stringValue as string)).toBe(
        "Soviet morale check for Rifle (2d10): target 12, rolled 2 [2d10: 1 + 1], unit breaks"
      )

      game.setGameState(new MoraleCheckState(game))
      check = game.gameState as MoraleCheckState
      expect(check.type).toBe(stateType.MoraleCheck)
      expect(check.selection[0].id).toBe("target2")

      expect(moraleHelpText(game, tloc, target2)).toStrictEqual([
        "morale check roll:",
        "- base of 15",
        "- minus morale 3",
        "- minus leadership 2",
        "",
        "morale check pass: 10 (55%)",
        "unit pinned on exact roll (9%)",
        "",
        "[hold down shift to hide]",
      ])

      game.gameState?.finish()

      expect(deHTML(game.lastAction?.stringValue as string)).toBe(
        "German morale check for Rifle (2d10): target 10, rolled 2 [2d10: 1 + 1], unit breaks"
      )

      game.setGameState(new MoraleCheckState(game))
      check = game.gameState as MoraleCheckState
      expect(check.type).toBe(stateType.MoraleCheck)
      expect(check.selection[0].id).toBe("target3")

      expect(moraleHelpText(game, tloc, target3)).toStrictEqual([
        "morale check roll:",
        "- base of 15",
        "- minus morale 6",
        "",
        "morale check pass: 9 (64%)",
        "unit pinned on exact roll (8%)",
        "",
        "[hold down shift to hide]",
      ])

      game.gameState?.finish()
      Math.random = original

      expect(deHTML(game.lastAction?.stringValue as string)).toBe(
        "German morale check for Leader (2d10): target 9, rolled 2 [2d10: 1 + 1], unit breaks"
      )
    })

    test("removing last unit in multiplayer stack flips VP", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testRInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target1 = new Unit(testRInf)
      target1.id = "target1"
      const tloc = new Coordinate(4, 4)
      map.addCounter(tloc, target1)
      const target2 = new Unit(testGInf)
      target2.id = "target2"
      target2.break(game)
      map.addCounter(tloc, target2)

      map.toggleVP(tloc)
      expect(map.victoryAt(tloc)).toBe(2)
      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target1.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target1, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: false },
      ])
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 13, rolled 20 [2d10: 10 + 10]: hit"
      )

      game.setGameState(new MoraleCheckState(game))
      let check = game.gameState as MoraleCheckState
      expect(check.type).toBe(stateType.MoraleCheck)
      expect(check.selection[0].id).toBe("target1")

      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()

      expect(deHTML(game.lastAction?.stringValue as string)).toBe(
        "Soviet morale check for Rifle (2d10): target 12, rolled 2 [2d10: 1 + 1], unit breaks"
      )

      game.setGameState(new MoraleCheckState(game))
      check = game.gameState as MoraleCheckState
      expect(check.type).toBe(stateType.MoraleCheck)
      expect(check.selection[0].id).toBe("target2")

      game.gameState?.finish()

      expect(deHTML(game.lastAction?.stringValue as string)).toBe(
        "German morale check for Rifle (2d10): target 14, rolled 2 [2d10: 1 + 1], unit eliminated"
      )
      expect(map.victoryAt(tloc)).toBe(1)
    })

    test("destroyed vehicle may start fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 12, rolled 20 [2d10: 10 + 10]: hit, Studebaker US6 destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
        vehicle_incendiary: false,
      }])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.lastAction?.stringValue).toBe(
        "checking to see if blaze starts in E1: on 4 or less, rolled 2 [2d10: 1 + 1]: blaze starts"
      )
      const counters = map.countersAt(new Coordinate(4, 0))
      expect(counters.length).toBe(2)
      expect(counters[1].feature.name).toBe("Blaze")
    })

    test("non-destroyed vehicle won't check to start fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.type).toBe(stateType.Fire)
      expect(fire.selection[0].id).toBe("firing1")

      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 12, rolled 2 [2d10: 1 + 1]: miss"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([])
    })

    test("can combine unit and carried mg", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const firingIDs = ["firing1", "firing2"]
      const fp = firepower(game, makeAction(game, firingIDs), target, tloc, false, [false])
      expect(fp.fp).toBe(17)
      expect(baseToHit(fp.fp)).toBe(9)
      expect(fireHindrance(game, makeAction(game, firingIDs), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, firingIDs), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("rapid fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      const tloc2 = new Coordinate(3, 0)
      map.addCounter(tloc2, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      select(map, {
        counter: map.countersAt(tloc2)[0],
        target: { type: "map", xy: tloc2 }
      }, () => {})
      expect(target2.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(10)
      expect(baseToHit(fp.fp)).toBe(11)
      expect(fireHindrance(game, makeAction(game, ["firing2"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing2"]), makeAction(game, ["target1", "target2"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(0)
      expect(mods.why.length).toBe(2)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")
      expect(mods.why[1]).toBe("- plus 1 for rapid fire")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [
          { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
          { unit: target2, from: [floc], to: tloc2, incendiary: false, critical: true },
        ]
      )
    })

    test("rapid group fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      const firing3 = new Unit(testGLdr)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)
      const firing4 = new Unit(testGInf)
      firing4.id = "firing4"
      const floc2 = new Coordinate(4, 2)
      map.addCounter(floc2, firing4)
      const firing5 = new Unit(testGMG)
      firing5.id = "firing5"
      map.addCounter(floc2, firing5)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      const tloc2 = new Coordinate(3, 0)
      map.addCounter(tloc2, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[2],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing3.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc2)[1],
        target: { type: "map", xy: floc2 }
      }, () => {})
      expect(firing5.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      select(map, {
        counter: map.countersAt(tloc2)[0],
        target: { type: "map", xy: tloc2 }
      }, () => {})
      expect(target2.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2", "firing5"]), target, tloc, false, [false])
      expect(fp.fp).toBe(22)
      expect(baseToHit(fp.fp)).toBe(8)
      expect(fireHindrance(game, makeAction(game, ["firing2", "firing5"]), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing2", "firing5"]), makeAction(game, ["target1", "target2"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(0)
      expect(mods.why.length).toBe(2)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")
      expect(mods.why[1]).toBe("- plus 1 for rapid fire")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [
          { unit: target, from: [floc, floc2], to: tloc, incendiary: false, critical: true },
          { unit: target2, from: [floc, floc2], to: tloc2, incendiary: false, critical: true },
        ]
      )
    })

    test("rapid fire can't target armored", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRTank)
      target2.id = "target2"
      const tloc2 = new Coordinate(3, 0)
      map.addCounter(tloc2, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      select(map, {
        counter: map.countersAt(tloc2)[0],
        target: { type: "map", xy: tloc2 }
      }, () => {})
      expect(target2.targetSelected).toBe(false)
    })

    test("can fire opponent's weapon", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGMG)
      firing2.nation = "ussr"
      firing2.id = "firing2"
      map.addCounter(floc, firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const firingIDs = ["firing1", "firing2"]
      const fp = firepower(game, makeAction(game, firingIDs), target, tloc, false, [false])
      expect(fp.fp).toBe(17)
      expect(baseToHit(fp.fp)).toBe(9)
      expect(fireHindrance(game, makeAction(game, firingIDs), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, firingIDs), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-1)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 1 for half range or less")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )
    })

    test("breakdown roll", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(firing2.jammed).toBe(true)
    })

    test("area fire (tie, immobilized vehicle)", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(4)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(15)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(3)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.88)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: false },
      ])
      expect(target3.isImmobilized).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll for T-34 M40: target 18, rolled 18 [2d10: 9 + 9]: tie, vehicle immobilized"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: false, incendiary: false,
        vehicle_incendiary: false,
      }])
    })

    test("area fire (miss)", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.baseFirepower /= 2
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(4)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(15)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(2)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(17)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(3)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: false },
      ])
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll for T-34 M40: target 20, rolled 20 [2d10: 10 + 10]: tie, vehicle immobilized"
      )
    })

    test("fire start check after area fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.baseFirepower /= 2
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRTank)
      target.id = "target3"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "penetration roll: target 20, rolled 20 [2d10: 10 + 10]: tie, vehicle immobilized"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: false, incendiary: false,
        vehicle_incendiary: false,
      }])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.lastAction?.stringValue).toBe(
        "checking to see if blaze starts in E1: on 2 or less, rolled 20 [2d10: 10 + 10]: no effect"
      )
    })

    test("fire start check after area fire destroys vehicle", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.baseFirepower /= 2
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRTruck)
      target.id = "target3"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 6, rolled 100 [d10x10: 10 x 10]: hit, Studebaker US6 destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
        vehicle_incendiary: false,
      }])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.lastAction?.stringValue).toBe(
        "checking to see if blaze starts in E1: on 4 or less, rolled 2 [2d10: 1 + 1]: blaze starts"
      )
      const counters = map.countersAt(new Coordinate(4, 0))
      expect(counters.length).toBe(2)
      expect(counters[1].feature.name).toBe("Blaze")
    })

    test("fire start check after area fire destroys vehicle with crew escape", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.baseFirepower /= 2
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRTD)
      target.id = "target3"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML(game.actions[0].stringValue)).toBe(
        "German 5cm leGrW 36 at D3 fired at Soviet SU-76 at E1; targeting roll: target 6, " +
        "rolled 100 [d10x10: 10 x 10]: hit; penetration roll: target 18, " +
        "rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
        vehicle_incendiary: false, tank: true, nation: "ussr", player_nation: "ussr",
      }])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.25)
      game.gameState?.finish()
      Math.random = original

      expect(game.lastAction?.stringValue).toBe(
        "checking to see if blaze starts in E1: on 4 or less (crew escapes on 7 or less), " +
          "rolled 6 [2d10: 3 + 3]: no effect, crew escapes"
      )
      const counters = map.countersAt(new Coordinate(4, 0))
      expect(counters.length).toBe(2)
      expect(counters[1].unit.name).toBe("Tank Crew")
      expect(counters[1].unit.isExhausted).toBe(true)

      expect(game.moraleChecksNeeded.length).toBe(1)
      expect(game.moraleChecksNeeded[0].unit.name).toBe("Tank Crew")
      expect(game.currentPlayer).toBe(1)
    })

    test("offboard artillery", () => {
      const game = createBlankGame([
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o", d: 1, st: { s: "f", sh: "t" } }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "f" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      ])
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(12)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(10)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      expect(game.playerTwoScore).toBe(10)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Radio 10.5cm at D3 fired at Soviet Rifle, Rifle, T-34 M40 at E1; targeting roll: " +
          "target 10, rolled 100 [d10x10: 10 x 10]: hit; infantry effect roll at E1: target 7, " +
          "rolled 20 [2d10: 10 + 10]: passed (critical); penetration roll for T-34 M40 at E1: " +
          "target 13, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(game.playerTwoScore).toBe(15)

      expect(game.fireStartCheckNeeded).toStrictEqual([
        {
          loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
          nation: "ussr", player_nation: "ussr", tank: true, vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 0), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(4, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
      ])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(map.hexAt(new Coordinate(3, 0))?.building).toBe(true)
      expect(map.hexAt(new Coordinate(3, 1))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 0))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 1))?.baseTerrain).toBe(terrainType.Forest)
      expect(game.actions.length).toBe(2)
      expect(game.actions[1].stringValue).toBe(
        "checking to see if blaze starts in E1: on 4 or less (crew escapes on 7 or less), " +
          "rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze starts in D1: " +
          "on 3 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze " +
          "starts in E2: on 3 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to " +
          "see if blaze starts in D2: on 2 or less, rolled 20 [2d10: 10 + 10]: no effect"
      )
    })

    test("air strike", () => {
      const game = createBlankGame([
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o", d: 1, st: { s: "f", sh: "t" } }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "f" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      ])
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadioAS)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(2)
      expect(fp.why[1]).toBe("- halved: antitank vs. soft target")
      expect(baseToHit(fp.fp)).toBe(12)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(16)
      expect(fp2.why.length).toBe(1)
      expect(baseToHit(fp2.fp)).toBe(9)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      expect(mult.why[0]).toBe("- base multiplier 4 (air strike)")

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      expect(game.playerTwoScore).toBe(10)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Radio Air Strike at D3 fired at Soviet Rifle, Rifle, T-34 M40 at E1; targeting roll: " +
          "target 8, rolled 100 [d10x10: 10 x 10]: hit; infantry effect roll at E1: target 12, " +
          "rolled 20 [2d10: 10 + 10]: passed (critical); penetration roll for T-34 M40 at E1: " +
          "target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(game.playerTwoScore).toBe(15)

      expect(game.fireStartCheckNeeded).toStrictEqual([
        {
          loc: new Coordinate(4, 0), vehicle: true, incendiary: false,
          nation: "ussr", player_nation: "ussr", tank: true, vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 0), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(4, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
      ])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(map.hexAt(new Coordinate(3, 0))?.building).toBe(true)
      expect(map.hexAt(new Coordinate(3, 1))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 0))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 1))?.baseTerrain).toBe(terrainType.Forest)
      expect(game.actions.length).toBe(2)
      expect(game.actions[1].stringValue).toBe(
        "checking to see if blaze starts in E1: on 4 or less (crew escapes on 7 or less), " +
          "rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze starts in D1: " +
          "on 3 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze " +
          "starts in E2: on 3 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to " +
          "see if blaze starts in D2: on 2 or less, rolled 20 [2d10: 10 + 10]: no effect"
      )
    })

    test("napalm strike", () => {
      const game = createBlankGame([
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o", d: 1, st: { s: "f", sh: "t" } }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "f" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
        [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      ])
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadioNapalm)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(12)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(10)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(12)
      expect(fp2.why.length).toBe(1)
      expect(baseToHit(fp2.fp)).toBe(10)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      expect(game.playerTwoScore).toBe(10)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Radio Napalm at D3 fired at Soviet Rifle, Rifle, T-34 M40 at E1; targeting roll: " +
          "target 8, rolled 100 [d10x10: 10 x 10]: hit; infantry effect roll at E1: target 10, " +
          "rolled 20 [2d10: 10 + 10]: passed (critical); penetration roll for T-34 M40 at E1: " +
          "target 10, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: true, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: true, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(game.playerTwoScore).toBe(15)

      expect(game.fireStartCheckNeeded).toStrictEqual([
        {
          loc: new Coordinate(4, 0), vehicle: true, incendiary: true,
          nation: "ussr", player_nation: "ussr", tank: true, vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 0), vehicle: false, incendiary: true,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(4, 1), vehicle: false, incendiary: true,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 1), vehicle: false, incendiary: true,
          vehicle_incendiary: false,
        },
      ])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(map.hexAt(new Coordinate(3, 0))?.building).toBe(true)
      expect(map.hexAt(new Coordinate(3, 1))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 0))?.baseTerrain).toBe(terrainType.Open)
      expect(map.hexAt(new Coordinate(4, 1))?.baseTerrain).toBe(terrainType.Forest)
      expect(game.actions.length).toBe(2)
      expect(game.actions[1].stringValue).toBe(
        "checking to see if blaze starts in E1: on 6 or less (crew escapes on 7 or less), " +
          "rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze starts in D1: " +
          "on 5 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to see if blaze " +
          "starts in E2: on 5 or less, rolled 20 [2d10: 10 + 10]: no effect, checking to " +
          "see if blaze starts in D2: on 4 or less, rolled 20 [2d10: 10 + 10]: no effect"
      )
    })

    test("offboard artillery doesn't target wrecks", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      target3.wreck(game)
      const wreck = new Unit(testRTank)
      wreck.id = "wreck"
      map.addCounter(new Coordinate(4, 1), wreck)
      wreck.wreck(game)
      organizeStacks(map)

      expect(game.playerOneScore).toBe(10)
      expect(game.playerTwoScore).toBe(20)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(false)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(12)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(10)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Radio 10.5cm at D3 fired at Soviet Rifle, Rifle at E1; targeting roll: " +
          "target 10, rolled 100 [d10x10: 10 x 10]: hit; infantry effect roll at E1: target 7, " +
          "rolled 20 [2d10: 10 + 10]: passed (critical)"
      )

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(game.playerTwoScore).toBe(20)

      expect(game.fireStartCheckNeeded).toStrictEqual([
        {
          loc: new Coordinate(4, 0), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 0), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(4, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
      ])
      expect(game.playerOneScore).toBe(10)
      expect(game.playerTwoScore).toBe(20)
    })

    test("offboard artillery miss", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(12)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(10)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      expect(game.playerTwoScore).toBe(10)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target3.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 5, rolled 1 [d10x10: 1 x 1]: miss, drifts, firing weapon broken"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "direction roll: 1 [d6]"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "distance roll: 1 [d10] for 1 hexes, drifted to D3"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[3].description as string)).toBe(
        "infantry effect roll at D3: target 7, rolled 2 [2d10: 1 + 1]: no effect"
      )

      expect(game.actions[0].stringValue).toBe(
        "German Radio 10.5cm at D3 fired at Soviet Rifle, Rifle, T-34 M40 at E3; " +
          "targeting roll: target 5, rolled 1 [d10x10: 1 x 1]: miss, drifts, " +
          "firing weapon broken; direction roll: 1 [d6]; distance roll: 1 [d10] for 1 hexes, " +
          "drifted to D3; infantry effect roll at D3: target 7, rolled 2 [2d10: 1 + 1]: " +
          "no effect; infantry effect roll at E3: target 7, rolled 2 [2d10: 1 + 1]: no effect; " +
          "penetration roll for T-34 M40 at E3: target 13, rolled 2 [2d10: 1 + 1]: failed"
      )

      const all = map.allUnits
      expect(all.length).toBe(5)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("target2")
      expect(all[2].unit.id).toBe("target3")
      expect(all[3].unit.id).toBe("firing1")
      expect(all[4].unit.id).toBe("firing2")
      expect(all[4].unit.jammed).toBe(true)

      expect(firing2.incendiary).toBe(false)
      expect(firing2.sponson?.type).toBe(undefined)
      expect(game.fireStartCheckNeeded).toStrictEqual([
        {
          loc: new Coordinate(3, 2), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(2, 2), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(2, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 1), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(4, 2), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(3, 3), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
        {
          loc: new Coordinate(2, 3), vehicle: false, incendiary: false,
          vehicle_incendiary: false,
        },
      ])
    })

    test("offboard artillery miss drifts offboard", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(0, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(1)

      expect(fireHindrance(game, makeAction(game, ["firing1"]), tloc)).toBe(0)
      expect(game.playerTwoScore).toBe(10)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 20, rolled 1 [d10x10: 1 x 1]: miss, drifts, firing weapon broken"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "direction roll: 1 [d6]"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "distance roll: 1 [d10] for 1 hexes, drifted off map"
      )

      expect(game.actions[0].stringValue).toBe(
        "German Radio 10.5cm at D3 fired at Soviet Rifle at A1; targeting roll: target 20, " +
          "rolled 1 [d10x10: 1 x 1]: miss, drifts, firing weapon broken; direction roll: 1 [d6]; " +
          "distance roll: 1 [d10] for 1 hexes, drifted off map"
      )
    })

    test("offboard artillery hex", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.toHex(4, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German Radio 10.5cm at D3 fired at E3; targeting roll: target 5, rolled 1 [d10x10: 1 x 1]: miss, " +
        "drifts, firing weapon broken; direction roll: 1 [d6]; distance roll: 1 [d10] for 1 hexes, " +
        "drifted to D3; infantry effect roll at D3: target 7, rolled 2 [2d10: 1 + 1]: no effect"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].unit.id).toBe("firing2")
    })

    test("offboard artillery firing smoke", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(4, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German Radio 10.5cm at D3 fired smoke at E3; targeting roll: target 5, " +
          "rolled 1 [d10x10: 1 x 1]: miss, drifts, firing weapon broken; " +
          "direction roll: 1 [d6]; distance roll: 1 [d10] for 1 hexes, drifted to D3; " +
          "smoke roll for D3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for C3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for C2: rolled 1 [d10], smoke level 2; " +
          "smoke roll for D2: rolled 1 [d10], smoke level 2; " +
          "smoke roll for E3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for D4: rolled 1 [d10], smoke level 2; " +
          "smoke roll for C4: rolled 1 [d10], smoke level 2"
      )

      const counters = map.allCounters
      expect(counters.length).toBe(9)
      expect(counters[0].unit.id).toBe("0-smoke-3-1")
      expect(counters[0].feature.hindrance).toBe(2)
      expect(counters[1].unit.id).toBe("0-smoke-2-1")
      expect(counters[1].feature.hindrance).toBe(2)
      expect(counters[2].unit.id).toBe("0-smoke-4-2")
      expect(counters[2].feature.hindrance).toBe(2)
      expect(counters[3].unit.id).toBe("0-smoke-3-2")
      expect(counters[3].feature.hindrance).toBe(2)
      expect(counters[4].unit.id).toBe("firing1")
      expect(counters[5].unit.id).toBe("firing2")
      expect(counters[6].unit.id).toBe("0-smoke-2-2")
      expect(counters[6].feature.hindrance).toBe(2)
      expect(counters[7].unit.id).toBe("0-smoke-3-3")
      expect(counters[7].feature.hindrance).toBe(2)
      expect(counters[8].unit.id).toBe("0-smoke-2-3")
      expect(counters[8].feature.hindrance).toBe(2)

      expect(game.fireStartCheckNeeded).toStrictEqual([])
    })

    test("offboard artillery firing smoke adds onto existing smoke", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGRadio)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const smoke = new Feature(testSmoke)
      smoke.id = "smoke1"
      map.addCounter(new Coordinate(1, 2), smoke)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(2, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German Radio 10.5cm at D3 fired smoke at C3; targeting roll: target 5, " +
          "rolled 1 [d10x10: 1 x 1]: miss, drifts, firing weapon broken; " +
          "direction roll: 1 [d6]; distance roll: 1 [d10] for 1 hexes, drifted to B3; " +
          "smoke roll for B3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for A3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for A2: rolled 1 [d10], smoke level 2; " +
          "smoke roll for B2: rolled 1 [d10], smoke level 2; " +
          "smoke roll for C3: rolled 1 [d10], smoke level 2; " +
          "smoke roll for B4: rolled 1 [d10], smoke level 2; " +
          "smoke roll for A4: rolled 1 [d10], smoke level 2"
      )

      const counters = map.allCounters
      expect(counters.length).toBe(9)
      expect(counters[0].unit.id).toBe("0-smoke-1-1")
      expect(counters[0].feature.hindrance).toBe(2)
      expect(counters[1].unit.id).toBe("0-smoke-0-1")
      expect(counters[1].feature.hindrance).toBe(2)
      expect(counters[2].unit.id).toBe("firing1")
      expect(counters[3].unit.id).toBe("firing2")
      expect(counters[4].unit.id).toBe("0-smoke-2-2")
      expect(counters[4].feature.hindrance).toBe(2)
      expect(counters[5].unit.id).toBe("0-smoke-1-2")
      expect(counters[5].feature.hindrance).toBe(4)
      expect(counters[6].unit.id).toBe("0-smoke-0-2")
      expect(counters[6].feature.hindrance).toBe(2)
      expect(counters[7].unit.id).toBe("0-smoke-1-3")
      expect(counters[7].feature.hindrance).toBe(2)
      expect(counters[8].unit.id).toBe("0-smoke-0-3")
      expect(counters[8].feature.hindrance).toBe(2)
    })

    test("mortar firing smoke", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(0, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German 5cm leGrW 36 at D3 fired smoke at A3; targeting roll: target 9, " +
          "rolled 100 [d10x10: 10 x 10]: hit; smoke roll: rolled 10 [d10], smoke level 4"
      )

      const all = map.allCounters
      expect(all.length).toBe(3)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].unit.id).toBe("firing2")
      expect(all[2].unit.id).toBe("0-smoke-0-2")
      expect(all[2].hex?.x).toBe(0)
      expect(all[2].hex?.y).toBe(2)
    })

    test("mortar firing smoke does not affect infantry", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(0, 2)
      map.addCounter(tloc, target)

      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMortar)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(tloc.x, tloc.y)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.lastAction?.stringValue).toBe(
        "German 5cm leGrW 36 at D3 fired smoke at A3; targeting roll: target 9, " +
          "rolled 100 [d10x10: 10 x 10]: hit; smoke roll: rolled 10 [d10], smoke level 4"
      )
      expect(game.moraleChecksNeeded).toStrictEqual([])

      const all = map.allCounters
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].unit.id).toBe("firing2")
      expect(all[2].unit.id).toBe("0-smoke-0-2")
      expect(all[2].hex?.x).toBe(0)
      expect(all[2].hex?.y).toBe(2)
      expect(all[3].unit.id).toBe("target1")
    })

    test("gun firing smoke", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGGun)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(0, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German 3.7cm Pak 36 at D3 fired smoke at A3; targeting roll: target 12, rolled 100 [d10x10: 10 x 10]: hit; " +
        "smoke roll: rolled 10 [d10], smoke level 4"
      )

      const all = map.allCounters
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[0].unit.isActivated).toBe(true)
      expect(all[1].unit.id).toBe("firing2")
      expect(all[1].unit.isActivated).toBe(true)
      expect(all[2].marker.type).toBe("spotting")
      expect(all[3].unit.id).toBe("0-smoke-0-2")
      expect(all[3].hex?.x).toBe(0)
      expect(all[3].hex?.y).toBe(2)
    })

    test("gun firing smoke miss", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGGun)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(1, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German 3.7cm Pak 36 at D3 fired smoke at B3; targeting roll: " +
          "target 8, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken; " +
          "drifts to A3 on 1 [d6]; smoke roll 1 [d10], smoke level 2"
      )

      const all = map.allCounters
      expect(all.length).toBe(3)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].unit.id).toBe("firing2")
      expect(all[2].feature.id).toBe("0-smoke-0-2")
      expect(all[2].hex?.x).toBe(0)
      expect(all[2].hex?.y).toBe(2)
    })

    test("gun firing smoke miss offboard", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGGun)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      game.fireState.smokeToggle()
      game.fireState.toHex(0, 2)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(game.lastAction?.stringValue).toBe(
        "German 3.7cm Pak 36 at D3 fired smoke at A3; targeting roll: " +
          "target 12, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken; " +
          "smoke drifts offboard on 1 [d6]"
      )

      const all = map.allCounters
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].unit.id).toBe("firing2")
    })

    test("single shot", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGSC)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(12)
      expect(fp2.why.length).toBe(2)
      expect(fp2.why[1]).toBe("- halved: high-explosive vs. armor")
      expect(baseToHit(fp2.fp)).toBe(10)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(3)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing2, target3, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "infantry effect roll: target 7, rolled 20 [2d10: 10 + 10]: passed (critical)"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll for T-34 M40: target 13, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 2), vehicle: true, incendiary: false, vehicle_incendiary: false,
        nation: "ussr", player_nation: "ussr", tank: true,
      }])

      const all = map.allUnits
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("target3")
      expect(all[0].unit.isWreck).toBe(true)
      expect(all[1].unit.id).toBe("target1")
      expect(all[2].unit.id).toBe("target2")
      expect(all[3].unit.id).toBe("firing1")
      expect(all[3].children.length).toBe(0)

      expect(game.eliminatedUnits.length).toBe(2)
      expect(game.eliminatedUnits[0].id).toBe("target3-clone")
      expect(game.eliminatedUnits[1].id).toBe("firing2")
      expect((game.eliminatedUnits[1] as Unit).parent).toBe(undefined)
    })

    test("incendiary", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGFT)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(24)
      expect(fp2.why.length).toBe(1)
      expect(baseToHit(fp2.fp)).toBe(7)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: true, critical: true },
        { unit: target2, from: [floc], to: tloc, incendiary: true, critical: true },
      ])
      expect(target3.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "penetration roll for T-34 M40: target 7, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 2), vehicle: true, incendiary: true, nation: "ussr",
        player_nation: "ussr", tank: true, vehicle_incendiary: false,
      }])

      game.setGameState(new FireStartState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions.length).toBe(2)
      expect(game.lastAction?.stringValue).toBe(
        "checking to see if blaze starts in E3: on 6 or less (crew escapes on 7 or less), " +
          "rolled 2 [2d10: 1 + 1]: blaze starts"
      )
      const counters = map.countersAt(new Coordinate(4, 2))
      expect(counters.length).toBe(4)
      expect(counters[0].unit.name).toBe("T-34 M40")
      expect(counters[0].unit.isWreck).toBe(true)
      expect(counters[3].feature.name).toBe("Blaze")
    })

    test("incendiary breaks", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGFT)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(24)
      expect(fp2.why.length).toBe(1)
      expect(baseToHit(fp2.fp)).toBe(7)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: firing, from: [], to: floc, incendiary: true, critical: false },
      ])
      expect(target3.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 4, rolled 2 [2d10: 1 + 1]: miss, Flamethrower destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("target2")
      expect(all[2].unit.id).toBe("target3")
      expect(all[3].unit.id).toBe("firing1")
      expect(all[3].children.length).toBe(0)

      expect(game.eliminatedUnits[0].id).toBe("firing2")
      expect((game.eliminatedUnits[0] as Unit).parent).toBe(undefined)

      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 2), vehicle: false, incendiary: true,
        vehicle_incendiary: false,
      }])
    })

    test("targeted incendiary single shot", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMC)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      map.select(firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing2"]), target, tloc, false, [false])
      expect(fp.fp).toBe(4)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(15)

      const fp2 = firepower(game, makeAction(game, ["firing2"]), target3, tloc, false, [false])
      expect(fp2.fp).toBe(4)
      expect(fp2.why.length).toBe(1)
      expect(baseToHit(fp2.fp)).toBe(15)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing2"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(3)
      expect(mult.why.length).toBe(1)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: true, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: true, critical: false },
      ])
      expect(target3.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll for T-34 M40: target 15, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("target3")
      expect(all[0].unit.isWreck).toBe(true)
      expect(all[1].unit.id).toBe("target1")
      expect(all[2].unit.id).toBe("target2")
      expect(all[3].unit.id).toBe("firing1")
      expect(all[3].children.length).toBe(0)

      expect(game.eliminatedUnits.length).toBe(2)
      expect(game.eliminatedUnits[0].id).toBe("target3-clone")
      expect(game.eliminatedUnits[1].id).toBe("firing2")
      expect((game.eliminatedUnits[1] as Unit).parent).toBe(undefined)
    })

    test("eliminated infantry drops weapon", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing2 = new Unit(testGMC)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      organizeStacks(map)

      map.eliminateCounter(floc, "firing1")

      const all = map.allUnits
      expect(all.length).toBe(1)
      expect(all[0].unit.id).toBe("firing2")
      expect(all[0].unit.jammed).toBe(false)
      expect(all[0].unit.isNormal).toBe(true)
      expect(all[0].unit.parent).toBe(undefined)

      expect(game.eliminatedUnits[0].id).toBe("firing1")
      expect((game.eliminatedUnits[0] as Unit).children.length).toBe(0)
    })

    test("ranged vehicle breakdown roll", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.jammed).toBe(true)
      expect(all[1].unit.weaponDestroyed).toBe(false)

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("immobilized vehicle unloads units", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRHT)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRGun)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRInf)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      const target4 = new Unit(testRMG)
      target4.id = "target4"
      map.addCounter(tloc, target4)
      const target5 = new Unit(testRLdr)
      target5.id = "target5"
      map.addCounter(tloc, target5)
      const target6 = new Unit(testRRadio)
      target6.id = "target6"
      map.addCounter(tloc, target6)
      organizeStacks(map)

      expect(map.units[tloc.y][tloc.x].length).toBe(1)
      expect(target.children.length).toBe(3)
      expect(target3.children.length).toBe(1)
      expect(target5.children.length).toBe(1)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(false)
      expect(target3.targetSelected).toBe(false)
      expect(target4.targetSelected).toBe(false)
      expect(target5.targetSelected).toBe(false)
      expect(target6.targetSelected).toBe(false)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.45)
      game.gameState?.finish()
      Math.random = original

      expect(target.isImmobilized).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "penetration roll (side): target 10, rolled 10 [2d10: 5 + 5]: tie, vehicle immobilized"
      )

      expect(map.units[tloc.y][tloc.x].length).toBe(4)
      expect(target.children.length).toBe(0)
      expect(target2.parent).toBe(undefined)
      expect(target2.isActivated).toBe(true)
      expect(target3.children.length).toBe(1)
      expect(target3.parent).toBe(undefined)
      expect(target3.isActivated).toBe(true)
      expect(target3.children.length).toBe(1)
      expect(target4.isActivated).toBe(true)
      expect(target5.parent).toBe(undefined)
      expect(target5.isActivated).toBe(true)
      expect(target6.isActivated).toBe(true)
    })

    test("destroyed vehicle unloads/breaks units", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRHT)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRGun)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRInf)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      const target4 = new Unit(testRMG)
      target4.id = "target4"
      map.addCounter(tloc, target4)
      const target5 = new Unit(testRLdr)
      target5.id = "target5"
      map.addCounter(tloc, target5)
      const target6 = new Unit(testRRadio)
      target6.id = "target6"
      map.addCounter(tloc, target6)
      organizeStacks(map)

      expect(target.facing).toBe(1)

      expect(map.units[tloc.y][tloc.x].length).toBe(1)
      expect(target.children.length).toBe(3)
      expect(target3.children.length).toBe(1)
      expect(target5.children.length).toBe(1)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(false)
      expect(target3.targetSelected).toBe(false)
      expect(target4.targetSelected).toBe(false)
      expect(target5.targetSelected).toBe(false)
      expect(target6.targetSelected).toBe(false)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "penetration roll (side): target 10, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const unit = map.countersAt(tloc)
      expect(unit.length).toBe(7)
      expect(unit[0].marker.type).toBe("spotting")
      expect(unit[1].unit.name).toBe("M9 Half-track")
      expect(unit[1].unit.isWreck).toBe(true)
      expect(unit[1].unit.children.length).toBe(0)
      expect(unit[2].unit.name).toBe("45mm M-42")
      expect(unit[2].unit.isActivated).toBe(true)
      expect(unit[2].unit.parent).toBe(undefined)
      expect(unit[2].unit.facing).toBe(4)
      expect(unit[3].unit.name).toBe("Rifle")
      expect(unit[3].unit.isExhausted).toBe(true)
      expect(unit[3].unit.children.length).toBe(1)
      expect(unit[3].unit.parent).toBe(undefined)
      expect(unit[3].unit.isBroken).toBe(false)
      expect(unit[3].unit.children.length).toBe(1)
      expect(unit[5].unit.name).toBe("Leader")
      expect(unit[5].unit.isExhausted).toBe(true)
      expect(unit[5].unit.parent).toBe(undefined)
      expect(unit[5].unit.isBroken).toBe(false)

      expect(game.moraleChecksNeeded.length).toBe(2)
      expect(game.moraleChecksNeeded[0].unit.name).toBe("Rifle")
      expect(game.moraleChecksNeeded[1].unit.name).toBe("Leader")
    })

    test("ranged vehicle breakdown destroys roll", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.breakDestroysWeapon = true
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 1 [d10x10: 1 x 1]: miss, firing weapon destroyed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([])

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.jammed).toBe(false)
      expect(all[1].unit.weaponDestroyed).toBe(true)

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("ranged fire against infantry", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      const target3 = new Unit(testRTank)
      target3.id = "target3"
      map.addCounter(tloc, target3)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)
      expect(target3.targetSelected).toBe(false)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(4)
      expect(fp.why.length).toBe(2)
      expect(fp.why[1]).toBe("- halved: antitank vs. soft target")
      expect(baseToHit(fp.fp)).toBe(15)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target3, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: false },
        { unit: target2, from: [floc], to: tloc, incendiary: false, critical: false },
      ])
      expect(target3.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "roll for effect: target 15, rolled 20 [2d10: 10 + 10]: passed"
      )

      expect(game.fireStartCheckNeeded).toStrictEqual([])

      const all = map.allUnits
      expect(all.length).toBe(4)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("target2")
      expect(all[2].unit.id).toBe("target3")
      expect(all[3].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("ranged fire against armored vehicle", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      game.fireState.rotate(1)
      game.fireState.rotate(4) // rotate to original rotation

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 100 [d10x10: 10 x 10]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )
      expect(game.fireStartCheckNeeded).toStrictEqual([{
        loc: new Coordinate(4, 2), vehicle: true, incendiary: false,
        vehicle_incendiary: false, nation: "ussr", player_nation: "ussr", tank: true,
      }])

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].id).toBe("target1-clone")
    })

    test("ranged fire hit no penetration", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      game.fireState.rotate(1)
      game.fireState.rotate(4) // rotate to original rotation

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.5)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 36 [d10x10: 6 x 6]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 12, rolled 12 [2d10: 6 + 6]: tie, vehicle immobilized"
      )
      expect(game.fireStartCheckNeeded).toStrictEqual([])

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("ranged fire against unarmored vehicle", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 100 [d10x10: 10 x 10]: hit, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("ranged fire against armored vehicle in contested hex", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 4)
      map.addCounter(tloc, target)
      const other = new Unit(testGInf)
      other.id = "other1"
      map.addCounter(tloc, other)
      organizeStacks(map)

      expect(map.victoryAt(tloc)).toBe(1)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)

      const all = map.allUnits
      expect(all.length).toBe(3)
      expect(all[0].unit.id).toBe("firing1") // Wreck
      expect(all[1].unit.id).toBe("target1")
      expect(all[2].unit.id).toBe("other1")

      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].id).toBe("target1-clone")

      expect(map.victoryAt(tloc)).toBe(2)
    })

    test("weather affects ranged fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      map.baseWeather = weatherType.Fog
      map.currentWeather = weatherType.Fog
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(6)
      expect(mult.why.length).toBe(2)
      expect(mult.why[0]).toBe("- base multiplier 4")
      expect(mult.why[1]).toBe("- plus 2 for current weather")
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 6, rolled 100 [d10x10: 10 x 10]: hit, vehicle destroyed"
      )
    })

    test("night affects ranged fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      map.night = true
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTruck)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(2)
      expect(mult.why[0]).toBe("- base multiplier 4")
      expect(mult.why[1]).toBe("- plus 1 for night")
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 5, rolled 100 [d10x10: 10 x 10]: hit, vehicle destroyed"
      )
    })

    test("ranged fire after moving turret", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)
      game.fireState.rotate(4)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, true, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(2)
      expect(mult.why[1]).toBe("- plus 1 for moving the turret")
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 5, rolled 100 [d10x10: 10 x 10]: hit"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("vehicle machine gun", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGAC)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)
      game.fireState.rotate(4)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)
      const mods = untargetedModifiers(
        game, makeAction(game, ["firing1"]), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(-2)
      expect(mods.why.length).toBe(2)
      expect(mods.why[0]).toBe("- minus 3 for adjacent")
      expect(mods.why[1]).toBe("- plus 1 for moving the turret")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([
        { unit: target, from: [floc], to: tloc, incendiary: false, critical: true },
      ])
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 10, rolled 20 [2d10: 10 + 10]: critical hit"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("can't fire from tranpsort", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      const firing6 = new Unit(testGLdr)
      firing6.id = "firing6"
      map.addCounter(floc, firing6)
      const firing2 = new Unit(testGTruck)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGGun)
      firing3.id = "firing3"
      map.addCounter(floc, firing3)
      const firing4 = new Unit(testGInf)
      firing4.id = "firing4"
      map.addCounter(floc, firing4)
      const firing5 = new Unit(testGMG)
      firing5.id = "firing5"
      map.addCounter(floc, firing5)
      map.select(firing6)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[2],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(false)
      expect(game.messageQueue[0]).toBe("vehicles cannot fire with other units")

      select(map, {
        counter: map.countersAt(floc)[3],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing3.selected).toBe(false)
      expect(game.messageQueue[1]).toBe("targeted weapons cannot fire with other units")

      select(map, {
        counter: map.countersAt(floc)[4],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing4.selected).toBe(false)
      expect(game.messageQueue[2]).toBe("unit being transported cannot fire with other units")

      select(map, {
        counter: map.countersAt(floc)[5],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing5.selected).toBe(false)
      expect(game.messageQueue[3]).toBe("unit being transported cannot fire with other units")
    })

    test("firing with sponson", () => {
      const game = createFireGame()
      expect(game.scenario.axisFactions).toStrictEqual(["ger"])
      game.scenario.axisFactions = ["ita"]
      expect(game.scenario.axisFactions).toStrictEqual(["ita"])
      const map = game.scenario.map
      const firing = new Unit(testITank)
      firing.id = "firing1"
      firing.facing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, true, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, true, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(deHTML(game.actions[0].stringValue)).toBe(
        "Italian M11/39 at D3 fired hull gun at Soviet T-34 M40 at E3; targeting roll: target 4, " +
        "rolled 100 [d10x10: 10 x 10]: hit; hit location roll: 10 [d10] (hull); " +
        "penetration roll (front): target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 100 [d10x10: 10 x 10]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[1].description as string)).toBe(
        "hit location roll: 10 [d10] (hull)"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("sponson breakdown roll", () => {
      const game = createFireGame()
      expect(game.scenario.axisFactions).toStrictEqual(["ger"])
      game.scenario.axisFactions = ["ita"]
      expect(game.scenario.axisFactions).toStrictEqual(["ita"])
      const map = game.scenario.map
      const firing = new Unit(testITank)
      firing.id = "firing1"
      firing.facing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, true, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, true, false, false
      )
      expect(mult.mult).toBe(4)
      expect(mult.why.length).toBe(1)
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 1 [d10x10: 1 x 1]: miss, firing weapon broken"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.sponsonJammed).toBe(true)
      expect(all[1].unit.sponsonDestroyed).toBe(false)
    })

    test("sponson breakdown destroy roll", () => {
      const game = createFireGame()
      expect(game.scenario.axisFactions).toStrictEqual(["ger"])
      game.scenario.axisFactions = ["ita"]
      expect(game.scenario.axisFactions).toStrictEqual(["ita"])
      const map = game.scenario.map
      const firing = new Unit(testITank)
      firing.id = "firing1"
      firing.facing = 4
      firing.sponson = { firepower: 24, range: 1, type: sponsonType.Flame }
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testGInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, true, [false])
      expect(fp.fp).toBe(24)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(7)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(false)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "target 4, rolled 2 [2d10: 1 + 1]: miss, firing weapon destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.sponsonJammed).toBe(false)
      expect(all[1].unit.sponsonDestroyed).toBe(true)
    })

    test("firing from wire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const wire = new Feature(testWire)
      wire.id = "wire1"
      map.addCounter(floc, wire)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [true])
      expect(fp.fp).toBe(4)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(15)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 4, rolled 100 [d10x10: 10 x 10]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 15, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("intensive infantry fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      firing.activate()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGMG)
      firing2.id = "firing2"
      firing2.activate()
      map.addCounter(floc, firing2)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)
      expect(fire.doneSelect).toBe(false)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const firingIDs = ["firing1", "firing2"]
      const fp = firepower(game, makeAction(game, firingIDs), target, tloc, false, [false])
      expect(fp.fp).toBe(17)
      expect(baseToHit(fp.fp)).toBe(9)
      expect(fireHindrance(game, makeAction(game, firingIDs), tloc)).toBe(0)
      const mods = untargetedModifiers(
        game, makeAction(game, firingIDs), makeAction(game, ["target1"]),
        game.fireState.path as GameActionPath[], false
      )
      expect(mods.mod).toBe(1)
      expect(mods.why.length).toBe(2)
      expect(mods.why[1]).toBe("- plus 2 intensive fire")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual(
        [{ unit: target, from: [floc], to: tloc, incendiary: false, critical: true }]
      )

      const all = map.allUnits
      expect(all.length).toBe(3)
      expect(all[0].unit.id).toBe("target1")
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.isExhausted).toBe(true)
      expect(all[2].unit.id).toBe("firing2")
      expect(all[2].unit.isExhausted).toBe(true)

      expect(game.eliminatedUnits.length).toBe(0)
    })

    test("intensive ranged fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      firing.activate()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      game.fireState.rotate(1)
      game.fireState.rotate(4) // rotate to original rotation

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(2)
      expect(mult.why[1]).toBe("- plus 1 for intensive fire")
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 5, rolled 100 [d10x10: 10 x 10]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.isExhausted).toBe(true)

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("tired ranged fire", () => {
      const game = createFireGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      firing.turretFacing = 4
      firing.tire()
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRTank)
      target.id = "target1"
      const tloc = new Coordinate(4, 2)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      const fire = game.gameState as FireState
      expect(fire.doneSelect).toBe(true)

      game.fireState.rotate(1)
      game.fireState.rotate(4) // rotate to original rotation

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(fire.doneSelect).toBe(true)

      const fp = firepower(game, makeAction(game, ["firing1"]), target, tloc, false, [false])
      expect(fp.fp).toBe(8)
      expect(fp.why.length).toBe(1)
      expect(baseToHit(fp.fp)).toBe(12)

      const mult = rangeMultiplier(
        map, makeAction(game, ["firing1"])[0].counter, tloc, false, false, false,
      )
      expect(mult.mult).toBe(5)
      expect(mult.why.length).toBe(2)
      expect(mult.why[1]).toBe("- plus 1 for tired")
      const mods = armorHitModifiers(game, firing, target, floc, tloc, false)
      expect(mods.mod).toBe(-3)
      expect(mods.why.length).toBe(1)
      expect(mods.why[0]).toBe("- minus 3 for point-blank range")

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.moraleChecksNeeded).toStrictEqual([])
      expect(target.isWreck).toBe(true)
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[0].description as string)).toBe(
        "targeting roll: target 5, rolled 100 [d10x10: 10 x 10]: hit"
      )
      expect(deHTML((game.lastAction?.data.dice_result as GameActionDiceResult[])[2].description as string)).toBe(
        "penetration roll (front): target 12, rolled 20 [2d10: 10 + 10]: passed, vehicle destroyed"
      )

      const all = map.allUnits
      expect(all.length).toBe(2)
      expect(all[0].unit.id).toBe("target1") // Wreck
      expect(all[1].unit.id).toBe("firing1")
      expect(all[1].unit.isActivated).toBe(true)

      expect(game.eliminatedUnits.length).toBe(1)
    })

    test("infantry fire triggers sniper", () => {
      const game = createFireGame()
      game.alliedSniper = new Feature({
        id: "sniper-1", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
      })
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)
      const firing2 = new Unit(testGLdr)
      firing2.id = "firing2"
      map.addCounter(floc, firing2)
      const firing3 = new Unit(testGInf)
      firing3.id = "firing3"
      const floc2 = new Coordinate(4, 2)
      map.addCounter(floc2, firing3)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(floc)[1],
        target: { type: "map", xy: floc }
      }, () => {})
      expect(firing2.selected).toBe(true)

      select(map, {
        counter: map.countersAt(floc2)[0],
        target: { type: "map", xy: floc2 }
      }, () => {})
      expect(firing3.selected).toBe(true)

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.sniperNeeded).toStrictEqual([
        {unit: firing, loc: floc }, { unit: firing2, loc: floc }, { unit: firing3, loc: floc2 }
      ])
    })

    test("same nation sniper doesn't trigger", () => {
      const game = createFireGame()
      game.axisSniper = new Feature({
        id: "sniper-2", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
      })
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.sniperNeeded).toStrictEqual([])
    })

    test("vehicle doesn't trigger sniper", () => {
      const game = createFireGame()
      game.alliedSniper = new Feature({
        id: "sniper-1", t: featureType.Sniper, n: "Sniper", i: "sniper", f: 3, o: { q: 1 }, ft: 1
      })
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(3, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = new Coordinate(4, 0)
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.sniperNeeded).toStrictEqual([])
    })
  })

  describe("edge cover", () => {
    const hexes: HexData[][] = [
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o", b: "b", be: [5, 6] }, { t: "o", b: "w", be: [4] }, { t: "o" }, { t: "o" }],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o", b: "w", be: [3] }, { t: "o" }],
      [
        { t: "o", b: "b", be: [2] },
        { t: "o" },
        { t: "o", b: "b", be: [2, 3] },
        { t: "o" },
        { t: "o", b: "b", be: [2] },
      ],
      [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
    ]

    const xFromCoord = (c: string): Coordinate => {
      const x = { A: 0, B: 1, C: 2, D: 3, E: 4 }[c.substring(0, 1)] as number
      const y = Number(c.substring(1, 2)) - 1
      return new Coordinate(x, y)
    }

    test("cover B2->C4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("B2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover C2->C4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover D2->C4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("D2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover D2->E4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("D2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("E4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover D2->A4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("D2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("A4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover E2->E4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("E2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("E4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover B2->B4", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("B2")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("B4")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover A3->A5", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("A3")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("A5")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover C1->C5", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C1")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C5")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover C4->B2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("B2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover C4->C2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover C4->D2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("D2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover E4->D2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("E4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("D2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover A4->D2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("A4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("D2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover E4->E2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("E4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("E2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })

    test("cover B4->B2", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("B4")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("B2")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover A5->A3", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("A5")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("A3")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-5)
      expect(mod.why.length).toBe(2)
      expect(mod.why[0]).toBe("- minus morale 3")
      expect(mod.why[1]).toBe("- minus cover 2")
    })

    test("cover C5->C1", () => {
      const game = createBlankGame(hexes)
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = xFromCoord("C5")
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRInf)
      target.id = "target1"
      const tloc = xFromCoord("C1")
      map.addCounter(tloc, target)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)

      const mod = moraleModifiers(game, target, [floc], tloc, false)
      expect(mod.mod).toBe(-3)
      expect(mod.why.length).toBe(1)
      expect(mod.why[0]).toBe("- minus morale 3")
    })
  })

  describe("cavalry", () => {
    test("carried infantry included when bicycle targeted", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(4, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRBike)
      target.id = "target1"
      const tloc = new Coordinate(2, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(false)
      expect(target2.targetSelected).toBe(false)
      expect(game.messageQueue[0]).toBe("can't target mounted units")

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.gameState?.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Rifle at E3 fired at Soviet Bicycle, Rifle at C3; target 12, " +
          "rolled 20 [2d10: 10 + 10]: critical hit, Bicycle destroyed"
      )
      expect(game.moraleChecksNeeded).toStrictEqual([{
        critical: true, from: [floc], to: tloc, unit: target2, incendiary: false,
      }])

      const all = map.allCounters
      expect(all.length).toBe(2)
      expect(all[0].hex?.x).toBe(4)
      expect(all[0].hex?.y).toBe(2)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].hex?.x).toBe(2)
      expect(all[1].hex?.y).toBe(2)
      expect(all[1].unit.id).toBe("target2")

      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].id).toBe("target1")
    })

    test("carried infantry included when horse targeted", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGInf)
      firing.id = "firing1"
      const floc = new Coordinate(4, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRHorse)
      target.id = "target1"
      const tloc = new Coordinate(2, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(false)
      expect(target2.targetSelected).toBe(false)
      expect(game.messageQueue[0]).toBe("can't target mounted units")

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German Rifle at E3 fired at Soviet Horse, Rifle at C3; target 12, " +
          "rolled 20 [2d10: 10 + 10]: critical hit"
      )
      expect(game.moraleChecksNeeded).toStrictEqual([
        { critical: true, from: [floc], to: tloc, unit: target, incendiary: false },
        { critical: true, from: [floc], to: tloc, unit: target2, incendiary: false },
      ])

      game.setGameState(new MoraleCheckState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[1].stringValue).toBe(
        "Soviet morale check for Horse (2d10): target 18, rolled 2 [2d10: 1 + 1], " +
          "unit eliminated"
      )

      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].id).toBe("target1")

      const all = map.allCounters
      expect(all.length).toBe(2)
      expect(all[0].hex?.x).toBe(4)
      expect(all[0].hex?.y).toBe(2)
      expect(all[0].unit.id).toBe("firing1")
      expect(all[1].hex?.x).toBe(2)
      expect(all[1].hex?.y).toBe(2)
      expect(all[1].unit.id).toBe("target2")

      expect(game.moraleChecksNeeded).toStrictEqual([
        { critical: true, from: [floc], to: tloc, unit: target2, incendiary: false },
      ])

      game.setGameState(new MoraleCheckState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[2].stringValue).toBe(
        "Soviet morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], " +
          "unit breaks"
      )
    })

    test("carried infantry included when horse targeted by tank", () => {
      const game = createBlankGame()
      const map = game.scenario.map
      const firing = new Unit(testGTank)
      firing.id = "firing1"
      const floc = new Coordinate(4, 2)
      map.addCounter(floc, firing)
      map.select(firing)

      const target = new Unit(testRHorse)
      target.id = "target1"
      const tloc = new Coordinate(2, 2)
      map.addCounter(tloc, target)
      const target2 = new Unit(testRInf)
      target2.id = "target2"
      map.addCounter(tloc, target2)
      organizeStacks(map)

      game.setGameState(new FireState(game, false))

      select(map, {
        counter: map.countersAt(tloc)[1],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(false)
      expect(target2.targetSelected).toBe(false)
      expect(game.messageQueue[0]).toBe("can't target mounted units")

      select(map, {
        counter: map.countersAt(tloc)[0],
        target: { type: "map", xy: tloc }
      }, () => {})
      expect(target.targetSelected).toBe(true)
      expect(target2.targetSelected).toBe(true)

      const original = Math.random
      vi.spyOn(Math, "random").mockReturnValue(0.99)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[0].stringValue).toBe(
        "German PzKpfw 35(t) at E3 fired at Soviet Horse, Rifle at C3; targeting roll: " +
          "target 8, rolled 100 [d10x10: 10 x 10]: hit; roll for effect: target 12, " +
          "rolled 20 [2d10: 10 + 10]: passed (critical)"
      )
      expect(game.moraleChecksNeeded).toStrictEqual([
        { critical: true, from: [floc], to: tloc, unit: target, incendiary: false },
        { critical: true, from: [floc], to: tloc, unit: target2, incendiary: false },
      ])

      game.setGameState(new MoraleCheckState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[1].stringValue).toBe(
        "Soviet morale check for Horse (2d10): target 18, rolled 2 [2d10: 1 + 1], " +
          "unit eliminated"
      )

      expect(game.eliminatedUnits.length).toBe(1)
      expect(game.eliminatedUnits[0].id).toBe("target1")

      const all = map.allCounters
      expect(all.length).toBe(4)
      expect(all[0].hex?.x).toBe(4)
      expect(all[0].hex?.y).toBe(2)
      expect(all[0].marker.type).toBe("tracked_hull")
      expect(all[1].hex?.x).toBe(4)
      expect(all[1].hex?.y).toBe(2)
      expect(all[1].unit.id).toBe("firing1")
      expect(all[2].hex?.x).toBe(2)
      expect(all[2].hex?.y).toBe(2)
      expect(all[2].marker.type).toBe("spotting")
      expect(all[3].hex?.x).toBe(2)
      expect(all[3].hex?.y).toBe(2)
      expect(all[3].unit.id).toBe("target2")

      expect(game.moraleChecksNeeded).toStrictEqual([
        { critical: true, from: [floc], to: tloc, unit: target2, incendiary: false },
      ])

      game.setGameState(new MoraleCheckState(game))
      vi.spyOn(Math, "random").mockReturnValue(0.01)
      game.fireState.finish()
      Math.random = original

      expect(game.actions[2].stringValue).toBe(
        "Soviet morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], " +
          "unit breaks"
      )
    })
  })

  test("single fire weapons can be used with suicide bomb special rule", () => {
    const game = createBlankGame()
    game.scenario.axisFactions = ["jap"]
    const map = game.scenario.map
    const firing = new Unit(testJapSNLF)
    firing.id = "firing1"
    firing.exhaust()
    const loc = new Coordinate(4, 2)
    map.addCounter(loc, firing)
    const firing2 = new Unit(testJSC)
    firing2.baseRange = 0
    firing2.id = "firing2"
    firing2.exhaust()
    map.addCounter(loc, firing2)
    map.select(firing2)
    organizeStacks(map)

    expect(actionsAvailable(game, "two")).toStrictEqual(
      [{ type: "unselect" }]
    )

    game.scenario.specialRules.push("axis_suicide")
    expect(actionsAvailable(game, "two")).toStrictEqual(
      [{ type: "unselect" }]
    )

    const target = new Unit(testRInf)
    target.id = "target1"
    map.addCounter(loc, target)
    organizeStacks(map)
    expect(actionsAvailable(game, "two")).toStrictEqual(
      [
        { type: "fire" },
        { type: "unselect" },
      ]
    )

    game.setGameState(new FireState(game, false))
    expect(actionsAvailable(game, "two")).toStrictEqual(
      [
        { type: "none", message: "select target" },
        { type: "cancel_action" },
      ]
    )

    select(map, {
      counter: map.countersAt(loc)[0],
      target: { type: "map", xy: loc }
    }, () => {})
    expect(firing.targetSelected).toBe(true)
    expect(target.targetSelected).toBe(true)
    expect(actionsAvailable(game, "two")).toStrictEqual(
      [
        { type: "none", message: "select target" },
        { type: "fire_finish" },
        { type: "cancel_action" },
      ]
    )
    const original = Math.random
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.fireState.finish()
    Math.random = original
    expect(game.actions[0].stringValue).toBe(
      "Japanese Satchel Charge at E3 fired at Soviet Rifle, SNLF at E3; targeting roll: " +
        "target 0, rolled 100 [d10x10: 10 x 10]: hit; infantry effect roll: target 7, " +
        "rolled 20 [2d10: 10 + 10]: passed (critical)"
    )
    expect(game.moraleChecksNeeded).toStrictEqual([
      { critical: true, from: [loc], to: loc, unit: target, incendiary: false, supercritical: true },
      { critical: true, from: [loc], to: loc, unit: firing, incendiary: false, supercritical: true },
    ])

    game.setGameState(new MoraleCheckState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.01)
    game.fireState.finish()
    Math.random = original
    expect(game.actions[1].stringValue).toBe(
      "Soviet morale check for Rifle (2d10): target 16, rolled 2 [2d10: 1 + 1], unit eliminated"
    )

    game.setGameState(new MoraleCheckState(game))
    vi.spyOn(Math, "random").mockReturnValue(0.99)
    game.fireState.finish()
    Math.random = original
    expect(game.actions[2].stringValue).toBe(
      "Japanese morale check for SNLF (2d10): target 16, rolled 20 [2d10: 10 + 10], no effect"
    )

    expect(game.eliminatedUnits.length).toBe(2)
    expect(game.eliminatedUnits[0].name).toBe("Satchel Charge")
    expect(game.eliminatedUnits[1].name).toBe("Rifle")
  })
})
