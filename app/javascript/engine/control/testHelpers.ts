import { baseTerrainType, weatherType, windType } from "../../utilities/commonTypes"
import { serverVersion } from "../../utilities/utilities"
import { FeatureData } from "../Feature"
import Game from "../Game"
import { HexData } from "../Hex"
import { MapData } from "../Map"
import { ScenarioData } from "../Scenario"
import { gamePhaseType } from "../support/gamePhase"
import { UnitData, unitDataForTankCrew } from "../Unit"

export const testGInf: UnitData = {
  id: "g_inf", c: "ger", f: 7, i: "squad", m: 3, n: "Rifle", o: {s: 1}, r: 5, s: 6, t: "sqd", v: 4, y: 0
}

export const testRInf: UnitData = {
  id: "r_inf", c: "ussr", f: 7, i: "squad", m: 3, n: "Rifle", r: 3, s: 6, t: "sqd", v: 4, y: 0, o: {}
}

export const testGLdr: UnitData = {
  id: "g_ldr", c: "ger", t: "ldr", n: "Leader", i: "leader", y: 0, m: 6, s: 1, f: 1, r: 1, v: 6, o: {l: 2}
}

export const testRLdr: UnitData = {
  id: "r_ldr", c: "ussr", t: "ldr", n: "Leader", i: "leader", y: 0, m: 6, s: 1, f: 1, r: 1, v: 6, o: {l: 2}
}

export const testGMG: UnitData = {
  id: "g_mg", c: "ger", t: "sw", i: "mg", n: "MG 08/15", y: 23, f: 10, r: 12, v: -1, o: {f: 15, r: 1, j: 3}
}

export const testRMG: UnitData = {
  id: "r_mg", c: "ussr", t: "sw", i: "mg", n: "DP-27", y: 28, f: 4, r: 6, v: 0, o: {r: 1, j: 3, a: 1}
}

export const testGCrew: UnitData = {
  id: "g_crew", c: "ger", t: "tm", n: "Crew", i: "crew", y: 0, m: 4, s: 3, f: 1, r: 1, v: 5, o: {cw: 2}
}

export const testGGun: UnitData = {
  id: "g_gun", c: "ger", f: 8, i: "gun", n: "3.7cm Pak 36", o: {t: 1, j: 3, p: 1, c: 1, f: 18, tow: 2},
  r: 16, t: "gun", v: 2, y: 36
}

export const testRGun: UnitData = {
  id: "r_gun", t: "gun", i: "atgun", c: "ussr", n: "45mm M-42", y: 42, f: 12, r: 16, v: 1, s: 3,
  o: { tow: 3, c: 1, t: 1, p: 1, j: 3, f: 18 },
}

export const testGTank: UnitData = {
  id: "g_tank", t: "tank", i: "tank", c: "ger", n: "PzKpfw 35(t)", y: 38, s: 3, f: 8, r: 12, v: 5,
  o: { t: 1, p: 1, ha: { f: 2, s: 1, r: 1, }, ta: { f: 2, s: 1, r: 2, }, j: 3, f: 18, u: 1, k: 1 },
}

// Pretend it's captured
export const testRSPG: UnitData = {
  id: "g_marder", t: "spg", c: "ussr", n: "Marder I", y: 42, s: 3, v: 4, f: 40, r: 32, i: "spat",
  o: { ha: { f: 1, s: 1, r: -1 }, k: 1, t: 1, p: 1, j: 3, f: 18 },
}

export const testGTCrew: UnitData = unitDataForTankCrew("g_crew", "ger")

// Pretend it's captured
export const testGTD: UnitData = {
  id: "r_td", t: "spg", c: "ger", n: "SU-76", y: 42, s: 3, v: 5, f: 16, r: 24, i: "spg",
  o: { ha: { f: 3, s: 1, r: 1 }, bd: 4, k: 1, t: 1, g: 1, j: 3, f: 18 },
}

export const testGTruck: UnitData = {
  id: "g_truck", t: "truck", c: "ger", n: "Opel Blitz", i: "truck", y: 30, s: 3, f: 0, r: 0, v: 5,
  o: { tr: 3, trg: 1, w: 1 },
}

export const testRHT: UnitData = {
  id: "r_ht", t: "ht", i: "ht", c: "ussr", n: "M9 Half-track", y: 41,
  o: { ha: { f: 1, s: 1, r: 0, t: -1 }, tr: 3, trg: 1, k: 1, r: 1, j: 3, f: 16 },
  s: 3, v: 6, f: 20, r: 12
}

export const testGFT: UnitData = {
  id: "g_ft", c: "ger", t: "sw", n: "Flamethrower", y: 15, i: "flamethrower", f: 24, r: 1, v: 0,
  o: { a: 1, i: 1, b: 4, e: 1 },
}

export const testGSC: UnitData = {
  id: "g_sc", c: "ger", t: "sw", n: "Satchel Charge", y: 36, i: "explosive", f: 24, r: 1, v: 0,
  o: { x: 1, t: 1, e: 1 },
}

export const testJSC: UnitData = {
  id: "j_sc", c: "jap", t: "sw", n: "Satchel Charge", y: 36, i: "explosive", f: 24, r: 1, v: 0,
  o: { x: 1, t: 1, e: 1 },
}

export const testGMC: UnitData = {
  id: "g_mc", c: "ger", t: "sw", n: "Molotov Cocktail", y: 39, i: "explosive", f: 4, r: 1, v: 0,
  o: { i: 1, x: 1, t: 1, sn: 1, e: 1 },
}

export const testGMortar: UnitData = {
  id: "g_mortar", t: "sw", i: "mortar", c: "ger", n: "5cm leGrW 36", y: 36, f: 8, r: 11, v: 0,
  o: { m: 2, t: 1, b: 3, e: 1 },
}

export const testGHMortar: UnitData = {
  id: "gh_mortar", t: "sw", i: "mortar", c: "ger", n: "12cm GrW 42",
  y: 43, f: 32, r: 32, v: 2, s: 2,
  o: { tow: 2, c: 1, s: 1, e: 1, m: 5, t: 1, b: 3 },
}

export const testGRadio: UnitData = {
  id: "g_radio", t: "sw", i: "radio", c: "ger", n: "Radio 10.5cm", y: 35, f: 24, r: 99, v: 0,
  o: { s: 1, o: 1, j: 3, f: 18, e: 1 },
}

export const testGRadioAS: UnitData = {
  id: "g_radio", t: "sw", i: "radio", c: "ger", n: "Radio Air Strike", y: 35, f: 16, r: 99, v: 0,
  o: { p: 1, o: 1, j: 3, f: 18, e: 1, t: 1 },
}

export const testGRadioNapalm: UnitData = {
  id: "g_radio", t: "sw", i: "radio", c: "ger", n: "Radio Napalm", y: 35, f: 12, r: 99, v: 0,
  o: { i: 1, o: 1, j: 3, f: 18, e: 1, t: 1 },
}

export const testRRadio: UnitData = {
  id: "r_radio", t: "sw", i: "radio", c: "ussr", n: "Radio 122mm", y: 35, f: 24, r: 99, v: 0,
  o: { s: 1, o: 1, j: 3, f: 18, e: 1 },
}

export const testGAC: UnitData = {
  id: "g_ac", t: "ac", i: "ac", c: "ger", n: "SdKfz 221", y: 35, s: 3, f: 8, r: 8, v: 5,
  o: { r: 1, ha: { f: 1, s: 0, r: 0 }, ta: { f: 1, s: 1, r: 1 }, tr: 1, j: 3, f: 18, u: 1, w: 1 },
}

export const testRTank: UnitData = {
  id: "r_tank", t: "tank", i: "tank", c: "ussr", n: "T-34 M40", y: 40, s: 5, f: 24, r: 22, v: 6,
  o: { t: 1, p: 1, ha: { f: 3, s: 3, r: 3 }, ta: { f: 3, s: 3, r: 3 }, j: 3, f: 18, u: 1, k: 1 },
}

export const testRTD: UnitData = {
  id: "r_td", t: "spg", c: "ussr", n: "SU-76", y: 42, s: 3, v: 5, f: 16, r: 24, i: "spg",
  o: { ha: { f: 3, s: 1, r: 1 }, bd: 4, k: 1, t: 1, g: 1, j: 3, f: 18 },
}

export const testRTruck: UnitData = {
  id: "r_truck", t: "truck", c: "ussr", n: "Studebaker US6", i: "truck", y: 41, s: 4, f: 0, r: 0, v: 5,
  o: { sn: 1, tr: 3, trg: 1, w: 1 },
}

export const testITank: UnitData = {
  id: "i_tank", t: "tank", i: "tank", c: "ita", n: "M11/39", y: 39, s: 3, f: 5, r: 7, v: 4,
  o: {
    r: 1, ha: { f: 3, s: 1, r: 0 }, ta: { f: 3, s: 3, r: 3 }, sg: { f: 8, r: 12, t: "p" },
    j: 3, f: 18, u: 1, k: 1
  },
}

export const testUSMarine: UnitData = {
  id: "us_marine", t: "sqd", i: "squad", s: 6, c: "usa", n: "Marine Rifle", y: 0, m: 4, f: 7, r: 6, v: 5,
  o: { a: 1 },
}

export const testUSMarineTeam: UnitData = {
  id: "us_marine_tm", t: "tm", i: "team", s: 3, c: "usa", n: "Marine Rifle", y: 0, m: 4, f: 3, r: 6, v: 5,
  o: {},
}

export const testUSMG: UnitData = {
  id: "us_mg", t: "sw", i: "mg", c: "usa", n: "M1918 BAR", y: 18,
  o: { a: 1, r: 1, j: 3, f: 16 }, f: 5, r: 8, v: 0, s: 1,
}

export const testUSLdr: UnitData = {
  id: "us_ldr", c: "usa", t: "ldr", n: "Leader", i: "leader", y: 0, m: 6, s: 1, f: 1, r: 1, v: 6,
  o: { l: 2 },
}

export const testJapSNLF: UnitData = {
  id: "jap_snlf", t: "sqd", i: "squad", s: 6, c: "jap", n: "SNLF", y: 0, m: 3, f: 6, r: 4, v: 4,
  o: { a: 1 },
}

export const testRBike: UnitData = {
  id: "r_bike", t: "cav", c: "ussr", n: "Bicycle", i: "cav-wheel", y: 30, o: { tr: 3, w: 1 },
  s: 3, v: 4, f: 0, r: 0,
}

export const testRHorse: UnitData = {
  id: "r_horse", t: "cav", c: "ussr", n: "Horse", i: "cav", y: 0, m: 1, o: { tr: 3 },
  s: 3, v: 7, f: 0, r: 0,
}

export const testGBike: UnitData = {
  id: "r_bike", t: "cav", c: "ger", n: "Bicycle", i: "cav-wheel", y: 30, o: { tr: 3, w: 1 },
  s: 3, v: 4, f: 0, r: 0,
}

export const testGHorse: UnitData = {
  id: "r_horse", t: "cav", c: "ger", n: "Horse", i: "cav", y: 0, m: 1, o: { tr: 3 },
  s: 3, v: 7, f: 0, r: 0,
}

// Captured motorcycle?
export const testGMotorcycle: UnitData = {
  id: "r_moto", t: "cav", c: "ger", n: "Dnepr M-72", i: "cav-wheel", y: 42, o: { tr: 3, w: 1 },
  s: 3, v: 6, f: 0, r: 0,
}

export const testGSqdDecoy: UnitData = {
  id: "g_inf_decoy", c: "ger", i: "decoy", n: "squad", s: 6, t: "sqd", v: 4, y: 0, d: 1, f: 0, r: 5, o: {},
}

export const testGLdrDecoy: UnitData = {
  id: "g_ldr_decoy", c: "ger", t: "ldr", n: "leader", i: "decoy", y: 0, d: 1, s: 1, f: 0, r: 1, v: 6, o: {},
}

export const testGMGDecoy: UnitData = {
  id: "g_mg_decoy", c: "ger", t: "sw", i: "decoy", n: "weapon", y: 0, d: 1, f: 0, r: 10, v: -1, s: 1, o: {}
}

export const testRSqdDecoy: UnitData = {
  id: "r_inf_decoy", c: "ussr", i: "decoy", n: "squad", s: 6, t: "sqd", v: 4, y: 0, d: 1, f: 0, r: 2, o: {},
}

export const testRDump: UnitData = {
  id: "r_other_dump", t: "other", c: "ussr", n: "Port Facility", i: "supply", y: 0, s: 6, f: 0, r: 0, v: 0, o: {}
}

export const testWire: FeatureData = {
  id: "wire", ft: 1, n: "Wire", t: "wire", i: "wire", f: "½", r: 0, v: "A"
}

export const testMine: FeatureData = {
  id: "mines", ft: 1, n: "Minefield", t: "mines", i: "mines", f: 8, r: 0, v: "A", o: { g: 1 }
}

export const testMineAP: FeatureData = {
  id: "mines_ap", ft: 1, n: "AP Minefield", t: "mines", i: "mines", f: 8, r: 0, v: "A"
}

export const testMineAT: FeatureData = {
  id: "mines_at", ft: 1, n: "AT Minefield", t: "mines", i: "mines", f: 8, r: 0, v: "A", o: { p: 1 }
}

export const testHedgehog: FeatureData = {
  id: "hedgehog", ft: 1, n: "Hedgehog", t: "roadblock", i: "tanktrap", f: 0, r: 0, v: 0,
  o: { vi: 1 }, h: 1
}

export const testPill: FeatureData = {
  id: "bunker", ft: 1, n: "Bunker", t: "bunker", i: "bunker",
  o: { da: { f: 4, s: 4, r: 1 } },
};

export const testSmoke: FeatureData = {
  id: "smoke", ft: 1, n: "Smoke", t: "smoke", i: "smoke", h: 2
}

export const testFire: FeatureData = {
  id: "fire", ft: 1, n: "Blaze", t: "fire", i: "fire", o: { los: 1, ai: 1 }
}

export const createMoveGame = (hexes: HexData[][] = movementTestHexes): Game => {
  return createInProgressGame(hexes)
}

export const createFireGame = (hexes: HexData[][] = fireTestHexes): Game => {
  return createInProgressGame(hexes)
}

export const createBlankGame = (hexes: HexData[][] = plainTestHexes): Game => {
  return createInProgressGame(hexes)
}

export const createTestGame = (hexes: HexData[][]): Game => {
  const game = new Game({
    id: 1, server_version: serverVersion,
    name: "test game", scenario: scenarioTestData(hexes), scenario_version: "0.01",
    owner: "one", state: "needs_player", player_one: "one", player_two: "", current_player: "",
    metadata: { turn: 0 },
    suppress_network: true
  });

  game.unitTesting = true

  return game
}

export const createInProgressGame = (hexes: HexData[][]): Game => {
  const game = new Game({
    id: 1, server_version: serverVersion,
    name: "test game", scenario: scenarioTestData(hexes), scenario_version: "0.01",
    owner: "one", state: "in_progress", player_one: "one", player_two: "two", current_player: "two",
    metadata: { turn: 1 },
    suppress_network: true
  });

  game.unitTesting = true
  game.setTurn(1)
  game.phase = gamePhaseType.Main
  game.setCurrentPlayer(2)
  game.setCurrentInitiativePlayer(2)

  return game
}

const mapTestData = (hexes: HexData[][]): MapData => {
  return {
    layout: [ 5, 5, "x" ],
    allied_dir: 4, axis_dir: 1,
    victory_hexes: [[0, 0, 2], [4, 4, 1]],
    allied_setup: { 0: [[0, "*"]] },
    axis_setup: { 0: [[4, "*"]] },
    base_terrain: baseTerrainType.Grass,
    night: false,
    start_weather: weatherType.Dry,
    base_weather: weatherType.Dry,
    precip: [0, weatherType.Rain],
    wind: [windType.Calm, 3, false],
    hexes: hexes,
  }
}

const scenarioTestData = (hexes: HexData[][]): ScenarioData => {
  return {
    id: "1", name: "test scenario", status: "b", version: "0.01", allies: ["ussr"], axis: ["ger"],
    metadata: {
      author: "The Establishment",
      description: ["This is a test scenario"],
      date: [1944, 6, 5],
      location: "anywhere",
      turns: 5,
      first_deploy: 2,
      first_action: 1,
      allied_units: {
        0: { list: []}
      },
      axis_units: {
        0: { list: [testGInf]}
      },
      map_data: mapTestData(hexes),
    }
  }
}

const movementTestHexes: HexData[][] = [
  [{ t: "o" }, { t: "o" }, { t: "o", b: "f", be: [4] }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [
    { t: "o", r: { d: [1, 4]} },
    { t: "o", r: { d: [1, 4]} },
    { t: "o", r: { d: [1, 4]} },
    { t: "o", r: { d: [1, 4]} },
    { t: "o", r: { d: [1, 4]} },
  ],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "f" }, { t: "o" }],
  [
    { t: "o" },
    { t: "o", s: { d: [4, 6], t: "t" } },
    { t: "o", s: { d: [1, 5], t: "t" } },
    { t: "o" }, { t: "o" }
  ],
]

const fireTestHexes: HexData[][] = [
  [{ t: "o" }, { t: "o" }, { t: "o", b: "w", be: [5] }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [{ t: "f" }, { t: "o" }, { t: "o" }, { t: "b" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "b" }, { t: "o" }],
  [
    { t: "o" },
    { t: "o", s: { d: [4, 6], t: "t" } },
    { t: "o", s: { d: [1, 5], t: "t" } },
    { t: "o" }, { t: "b" }
  ],
]

const plainTestHexes: HexData[][] = [
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
  [{ t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }, { t: "o" }],
]