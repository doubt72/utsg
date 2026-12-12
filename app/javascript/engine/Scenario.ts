import { Coordinate, Direction, MoraleRange, Player, unitType } from "../utilities/commonTypes";
import {
  addSpecialUnitRules, alliedCodeToName, axisCodeToName, getFormattedDate, sortReinforcementList
} from "../utilities/utilities";
import { hiddenInfantryMoraleLookup, hiddenLeaderMoraleLookup, randomDropLookup } from "./control/randomDrop";
import Feature, { FeatureData } from "./Feature";
import Game from "./Game"
import Map, { MapData } from "./Map";
import Unit, { UnitData } from "./Unit";

type ScenarioBaseData = {
  id: string;
  name: string;
  status: string;
  version: string;
  allies: string[];
  axis: string[];
}

type InitUnits = {
  data: UnitData | FeatureData, x: number, y: number, facing?: Direction, split?: boolean
}

export type ScenarioData = ScenarioBaseData & {
  metadata: {
    author: string;
    description: string[];
    date: [number, number, number];
    location: string;
    turns: number;
    first_deploy: Player;
    first_action: Player;
    allied_units: { [index: number]: {list: (UnitData | FeatureData)[]} };
    axis_units: { [index: number]: {list: (UnitData | FeatureData)[]} };
    init_allied_units?: InitUnits[],
    init_axis_units?: InitUnits[],
    special_rules?: string[],
    map_data: MapData;
  }
}

export type ScenarioListData = ScenarioBaseData & {
  complexity: number,
  wins: { one: number, two: number }
  rating: { average: number, count: number }
}

export type ReinforcementItem = {x: number, used: number, id: string, counter: Unit | Feature}
export type ReinforcementList = { [index: string]: ReinforcementItem }
export type ReinforcementSchedule = { [index: number]: ReinforcementList };

export default class Scenario {
  rawData: ScenarioData;

  code: string;
  name: string;
  author: string;
  status: string;
  version: string;
  alliedFactions: string[];
  axisFactions: string[];
  date: [number, number, number];
  location: string;
  description: string[];
  turns: number;
  firstAction: Player;
  firstDeploy: Player;
  alliedReinforcements: ReinforcementSchedule = {};
  axisReinforcements: ReinforcementSchedule = {};
  map: Map;
  specialRules: string[]

  constructor(rawData: ScenarioData, game?: Game, init: boolean = true) {
    const data = this.convertDecoyFP(rawData)
    this.rawData = data

    this.code = data.id
    this.name = data.name
    this.author = data.metadata.author
    this.status = data.status ?? "p"
    this.version = data.version

    this.alliedFactions = data.allies
    this.axisFactions = data.axis
    this.specialRules = data.metadata.special_rules ? data.metadata.special_rules : []
    this.setUnits(data, game)

    this.date = data.metadata.date
    this.location = data.metadata.location
    this.description = data.metadata.description

    this.turns = data.metadata.turns
    this.firstAction = data.metadata.first_action
    if (game) {
      game.initiative = 0
    }
    this.firstDeploy = data.metadata.first_deploy

    this.map = new Map(data.metadata.map_data, game)

    if (init) {
      let count = 0
      for (const uf of data.metadata.init_allied_units ?? []) {
        const counter = uf.data.ft ? new Feature(uf.data) : new Unit(uf.data)
        if (!counter.isFeature && uf.split) { (counter as Unit).split() }
        if (uf.facing && counter.rotates) { counter.facing = uf.facing }
        counter.id = `ia-${count++}`
        try {
          this.map.addCounter(new Coordinate(uf.x, uf.y), counter)
        } catch(e) {
          if (e instanceof Error) {
            console.log(e.message)
          }
        }
      }
      for (const uf of data.metadata.init_axis_units ?? []) {
        const counter = uf.data.ft ? new Feature(uf.data) : new Unit(uf.data)
        if (!counter.isFeature && uf.split) { (counter as Unit).split() }
        if (uf.facing && counter.rotates) { counter.facing = uf.facing }
        counter.id = `ia-${count++}`
        try {
          this.map.addCounter(new Coordinate(uf.x, uf.y), counter)
        } catch(e) {
          if (e instanceof Error) {
            console.log(e.message)
          }
        }
      }
    }
  }

  convertDecoyFP(data: ScenarioData): ScenarioData {
    const rc = structuredClone(data)
    for (const turn in rc.metadata.allied_units) {
      const list = rc.metadata.allied_units[turn].list
      for (const uf of list) {
        if (uf.mk || !uf.d) { continue }
        if (uf.t === unitType.Squad) {
          uf.r = 1
          for (const uf2 of list) {
            if (uf2.mk || uf2.d) { continue }
            if (uf2.t === unitType.Squad && uf.v === uf2.v && uf.r < uf2.r) {
              uf.r = uf2.r
            }
          }
        } else if (uf.t === unitType.SupportWeapon) {
          uf.r = 1
          for (const uf2 of list) {
            if (uf2.mk || uf2.d) { continue }
            if (uf2.t === unitType.SupportWeapon && uf.v === uf2.v && uf.r < uf2.r) {
              uf.r = uf2.r
            }
          }
        }
      }
    }
    for (const turn in rc.metadata.axis_units) {
      const list = rc.metadata.axis_units[turn].list
      for (const uf of list) {
        if (uf.mk || !uf.d) { continue }
        if (uf.t === unitType.Squad) {
          uf.r = 1
          for (const uf2 of list) {
            if (uf2.mk || uf2.d) { continue }
            if (uf2.t === unitType.Squad && uf.v === uf2.v && uf.r < uf2.r) {
              uf.r = uf2.r
            }
          }
        } else if (uf.t === unitType.SupportWeapon) {
          uf.r = 1
          for (const uf2 of list) {
            if (uf2.mk || uf2.d) { continue }
            if (uf2.t === unitType.SupportWeapon && uf.v === uf2.v && uf.r < uf2.r) {
              uf.r = uf2.r
            }
          }
        }
      }
    }
    return rc
  }

  setUnits({ metadata }: ScenarioData, game?: Game) {
    if (game && metadata.allied_units && metadata.axis_units) {
      metadata.allied_units[0].list = metadata.allied_units[0].list.filter(u => {
        if (u.n === "Sniper") { game.alliedSniper = new Feature(u as FeatureData) }
        return u.n !== "Sniper"
      })
      metadata.axis_units[0].list = metadata.axis_units[0].list.filter(u => {
        if (u.n === "Sniper") { game.axisSniper = new Feature(u as FeatureData) }
        return u.n !== "Sniper"
      })
    }
    this.alliedReinforcements = this.convertUnitData(metadata.allied_units)
    this.axisReinforcements = this.convertUnitData(metadata.axis_units)
  }

  convertUnitData(data: { [index: number]: {list: (UnitData | FeatureData)[]} }): ReinforcementSchedule {
    const converted: ReinforcementSchedule = {}
    for (const turn in data) {
      const turnCounters: ReinforcementList = {}
      const list = data[turn].list
      for (const counterData of list) {
        const x = counterData.x || 1
        const id = counterData.id
        const counter = counterData.ft ? new Feature(counterData) : new Unit(counterData)
        if (!counter.isFeature) { addSpecialUnitRules(counter as Unit, this) }
        turnCounters[id] = {x, used: 0, id, counter}
      }
      converted[turn] = turnCounters
    }
    return converted
  }

  get displayDate(): string {
    if (!this.date) { return "" }
    return getFormattedDate(this.date)
  }

  get statusName(): string | undefined {
    if (!this.status) { return undefined }
    return {
      p: "PROTOTYPE",
      a: "ALPHA",
      b: "BETA",
    }[this.status]
  }

  get alliedUnitList(): ReinforcementItem[] {
    if (!this.alliedReinforcements &&
      (this.rawData.metadata.init_allied_units?.length ?? 0) < 1) { return [] }
    const counts: ReinforcementList = {}
    for (const iu of this.rawData.metadata.init_allied_units ?? []) {
      const id = iu.split ? `${iu.data.id.slice(0, -2)}_t` : iu.data.id
      if (counts[id]) {
        counts[id].x += 1
      } else {
        const counter = iu.data.ft ? new Feature(iu.data) : new Unit(iu.data)
        if (iu.split && !counter.isFeature) { (counter as Unit).split() }
        counts[id] = { x: 1, used: 0, id, counter }
      }
    }
    for (const turn of Object.values(this.alliedReinforcements)) {
      for (const key of Object.keys(turn)) {
        counts[key] ? counts[key].x += turn[key].x : counts[key] = { ...turn[key]}
      }
    }
    return sortReinforcementList(Object.entries(counts).flatMap(kv => kv[1]))
  }

  get axisUnitList(): ReinforcementItem[] {
    if (!this.axisReinforcements &&
      (this.rawData.metadata.init_axis_units?.length ?? 0) < 1) { return [] }
    const counts: ReinforcementList = {}
    for (const iu of this.rawData.metadata.init_axis_units ?? []) {
      const id = iu.split ? `${iu.data.id.slice(0, -2)}_t` : iu.data.id
      if (counts[id]) {
        counts[id].x += 1
      } else {
        const counter = iu.data.ft ? new Feature(iu.data) : new Unit(iu.data)
        if (iu.split && !counter.isFeature) { (counter as Unit).split() }
        counts[id] = { x: 1, used: 0, id, counter }
      }
    }
    for (const turn of Object.values(this.axisReinforcements)) {
      for (const key of Object.keys(turn)) {
        counts[key] ? counts[key].x += turn[key].x : counts[key] = { ...turn[key]}
      }
    }
    return sortReinforcementList(Object.entries(counts).flatMap(kv => kv[1]))
  }

  alliedUnitTurnList(turn: number): ReinforcementItem[] {
    if (!this.alliedReinforcements &&
      (this.rawData.metadata.init_allied_units?.length ?? 0) < 1) { return [] }
    const counts: ReinforcementList = this.alliedReinforcements[turn]
    if (turn === 0) {
      for (const i of this.rawData.metadata.init_allied_units ?? []) {
        const id = i.split ? `${i.data.id.slice(0, -2)}_t` : i.data.id
        if (counts[id]) {
          counts[id].x += 1
        } else {
          const counter = i.data.ft ? new Feature(i.data) : new Unit(i.data)
          if (i.split && !counter.isFeature) { (counter as Unit).split() }
          counts[id] = { x: 1, used: 0, id, counter }
        }
      }
    }
    return sortReinforcementList(Object.entries(counts).flatMap(kv => kv[1]))
  }

  axisUnitTurnList(turn: number): ReinforcementItem[] {
    if (!this.axisReinforcements &&
      (this.rawData.metadata.init_axis_units?.length ?? 0) < 1) { return [] }
    const counts: ReinforcementList = this.axisReinforcements[turn]
    if (turn === 0) {
      for (const i of this.rawData.metadata.init_axis_units ?? []) {
        const id = i.split ? `${i.data.id.slice(0, -2)}_t` : i.data.id
        if (counts[id]) {
          counts[id].x += 1
        } else {
          const counter = i.data.ft ? new Feature(i.data) : new Unit(i.data)
          if (i.split && !counter.isFeature) { (counter as Unit).split() }
          counts[id] = { x: 1, used: 0, id, counter }
        }
      }
    }
    return sortReinforcementList(Object.entries(counts).flatMap(kv => kv[1]))
  }

  takeAlliedReinforcement(turn: number, key: string): Unit | Feature {
    const entry = this.alliedReinforcements[turn][key]
    if (entry.used >= entry.x) {
      throw new Error('Error deploying too many of reinforcement type')
    }
    entry.used++
    const unit = entry.counter.clone()
    if (!entry.counter.isFeature && (entry.counter as Unit).isSplit) {
      (unit as Unit).split()
    }
    return unit
  }

  takeAxisReinforcement(turn: number, key: string): Unit | Feature {
    const entry = this.axisReinforcements[turn][key]
    if (entry.used >= entry.x) {
      throw new Error('Error deploying too many of reinforcement type')
    }
    entry.used++
    const unit = entry.counter.clone()
    if (!entry.counter.isFeature && (entry.counter as Unit).isSplit) {
      (unit as Unit).split()
    }
    return unit
  }

  replaceAlliedReinforcement(turn: number, key: string): void {
    this.alliedReinforcements[turn][key].used--
  }

  replaceAxisReinforcement(turn: number, key: string): void {
    this.axisReinforcements[turn][key].used--
  }

  decoyMorale(player: Player, unit: Unit): MoraleRange | false {
    for (const r of this.specialRules) {
      const lu = unit.leader ? hiddenLeaderMoraleLookup(r) :
        hiddenInfantryMoraleLookup(r)
      if (lu && lu[0] === player) { return lu[1] }
    }
    return false
  }

  get specialRulesList(): string[] {
    const allied = alliedCodeToName(this.alliedFactions[0])
    const axis = axisCodeToName(this.axisFactions[0])
    return this.specialRules.map(r => {
      if (r === "axis_green_armor") {
        return `${axis} vehicle crews are green (get a penalty on targeting rolls)`
      } else if (r === "axis_elite_armor") {
        return `${axis} vehicle crews are elite (get a bonus to targeting rolls)`
      } else if (r === "axis_fragile_vehicles") {
        return `${axis} vehicles are more likely to break down`
      } else if (r === "allied_green_armor") {
        return `${allied} vehicle crews are green (get a penalty on targeting rolls)`
      } else if (r === "allied_elite_armor") {
        return `${allied} vehicle crews are elite (get a bonus to targeting rolls)`
      } else if (r === "allied_fragile_vehicles") {
        return `${allied} vehicles are more likely to break down`
      } else if (r === "extreme_cold") {
        return `Extreme cold: weapons are more likely to jam`
      } else if (r === "allied_ignore_snow") {
        return `${allied} units ignore penalties for moving through snow`
      } else if (r === "axis_ignore_snow") {
        return `${axis} units ignore penalties for moving through snow`
      } else if (r === "allied_hidden_units") {
        return `${allied} infantry units start unobserved`
      } else if (r === "axis_hidden_units") {
        return `${axis} infantry units start unobserved`
      } else if (r === "allied_existance") {
        return `Only non-eliminated ${allied} units count in score`
      } else if (r === "axis_existance") {
        return `Only non-eliminated ${axis} units count in score`
      } else if (r === "allied_escape") {
        return `${allied} units can escape map for victory points`
      } else if (r === "axis_escape") {
        return `${axis} units can escape map for victory points`
      } else if (r === "axis_bonzai") {
        return `Elminited ${axis} units only award one victory point`
      } else if (r === "axis_suicide") {
        return `${axis} single-fire weapons can be fired in hex with opponent, even when exhausted; ` +
          "on morale check failure on critical hits in same hex from this kind of weapon, infantry " +
          "units are eliminated instead of being broken"
      } else if (r === "axis_cave_movement") {
        return `${axis} units may consider any caves to be adjacent to other caves`
      } else if (r === "winter") {
        return `Winter: no digging in, treat water/river hexes as open for infantry`
      } else if (r === "extra_fire") {
        return `Fire is more likely to start or spread (+2 to both thresholds)`
      } else if (r === "retreat_301") {
        return `${allied} units rout up below row 5, down otherwise; ${axis} rout in opposite direction`
      }
      const dlu = randomDropLookup(r)
      if (dlu) {
        return `${dlu[0] === 1 ? allied : axis} random drop deployment ${dlu[1] === 0 ? "setup" : `on turn ${dlu[1]}`}`
      }
      const lmlu = hiddenLeaderMoraleLookup(r)
      if (lmlu) {
        return `For the purposes of the drop, ${lmlu[0] === 1 ? allied : axis} leader decoys have a morale of ${lmlu[1]}`
      }
      const imlu = hiddenInfantryMoraleLookup(r)
      if (imlu) {
        return `For the purposes of the drop, ${imlu[0] === 1 ? allied : axis} squad or team decoys have a morale of ${imlu[1]}`
      }
      return "unknown rule"
    })
  }
}
