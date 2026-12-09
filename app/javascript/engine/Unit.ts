import {
  Coordinate, Direction, GunHandlingRange, LeadershipRange, MoraleRange, MovementType, NumberBoolean,
  SizeRange, SponsonType, UnitStatus, UnitType, featureType, movementType, sponsonType, unitStatus, unitType
} from "../utilities/commonTypes";
import { normalDir } from "../utilities/utilities";
import { removeSpotting } from "./control/spotting";
import Game from "./Game";
import Map from "./Map";
import {
  closeCombatHelpText, fireHelpText, moraleHelpText, rallyHelpText, routHelpText, unitHelpText
} from "./support/help";

// id: ID
// c: nation, t: type, n: name, i: icon, y: year
// m: morale (2-6)
// s: size (1-6)
// f: firepower
// r: range
// v: movement
// o: flags:
//    l: leadership, a: assault, s: smoke, r: rapid fire, z: armored, e: area fire,
//    cw: crew skill, x: single shot, i: ignore terrain
//    j: jam number, b: break number, bd: breakdown number
//    t: targeted fire, m: minimum range, p: antitank, g: artillery, o: offboard artillery
//    u: turret, k: tracked, w: wheeled, c: crewed, y: rotating mount,
//    uu: vehicle rotating mount, bw: gun mounted backwards,
//    v: elite(1)/green(-1) crew
//    ha: hull armor
//    ta: turret armor
//        f: front, s: side, r: rear, t: top (if zero)
//    sg: sponson mounted gun
//        f: firepower, r: range, t: type=p/g/ft
//    sn: small names, bv: broken movement, f: fix number, eng: engineering,
//    tow: size truck needed for towing, tr: transport, trg: can tow, amp: amphibious
// d: decoy;
// x: count

// TODO: Maybe more types for some of these
export type UnitData = {
  id: string;
  c: string; t: UnitType; n: string; i: string; y: number;
  m?: MoraleRange; s?: SizeRange;
  f: number; r: number; v: number;
  o: {
    l?: LeadershipRange; a?: NumberBoolean; s?: NumberBoolean; r?: NumberBoolean;
    e?: NumberBoolean;
    z?: NumberBoolean; cw?: GunHandlingRange; tc?: NumberBoolean; x?: NumberBoolean; i?: NumberBoolean;
    j?: number; b?: number; bd?: number; uu?: NumberBoolean; bw?: NumberBoolean;
    t?: NumberBoolean; m?: number; p?: NumberBoolean; g?: NumberBoolean;
    o?: NumberBoolean; u?: NumberBoolean; k?: NumberBoolean; w?: NumberBoolean;
    c?: NumberBoolean; y?: NumberBoolean; v?: number,
    ha?: { f: number; s: number; r: number; t?: -1}
    ta?: { f: number; s: number; r: number; t?: -1}
    sg?: { f: number; r: number; t?: SponsonType }
    sn?: number; bv?: number; f?: number; tow?: SizeRange; tr?: number;
    amp?: NumberBoolean; eng?: NumberBoolean; trg?: NumberBoolean;
  };
  d?: NumberBoolean;
  x?: number;

  ft?: 0;
  mk?: 0;
}

export function unitDataForTankCrew(id: string, nation: string): UnitData {
  return {
    id, c: nation, t: "tm", n: "Tank Crew", i: "tcrew", y: 0, m: 2, s: 2, f: 1, r: 1, v: 4,
    o: { tc: 1 },
  }
}

export default class Unit {
  id: string;

  nation: string;
  playerNation: string;
  type: UnitType;
  name: string;
  icon: string;
  year: number;
  baseMorale: MoraleRange;
  size: SizeRange;
  towSize: SizeRange | undefined;
  canTow: boolean;
  transport: number;
  baseFirepower: number;
  baseRange: number;
  baseMovement: number;

  leadership: LeadershipRange;
  assault: boolean;
  engineer: boolean;
  smokeCapable: boolean;
  gunHandling: GunHandlingRange;
  tankCrew: boolean;
  brokenMovement: number;

  rapidFire: boolean;
  singleFire: boolean;
  incendiary: boolean;

  targetedRange: boolean;
  minimumRange?: number;
  fieldGun: boolean;
  areaFire: boolean;
  antiTank: boolean;
  rotatingMount: boolean;
  crewed: boolean;
  offBoard: boolean;

  rawBreakWeaponRoll?: number;
  breakDestroysWeapon: boolean;
  breakdownRoll?: number;
  repairRoll?: number;

  eliteCrew: number;
  turreted: boolean;
  rotatingVehicleMount: boolean;
  backwardsMount: boolean;
  movementType: MovementType;
  amphibious: boolean;
  hullArmor?: [number, number, number];
  turretArmor?: [number, number, number];
  armored: boolean = false;
  topOpen: boolean = false;

  sponson?: { firepower: number, range: number, type: SponsonType };

  internalStatus: UnitStatus;
  jammed: boolean;
  sponsonJammed: boolean;
  weaponDestroyed: boolean;
  sponsonDestroyed: boolean;
  turretJammedState: boolean;
  immobilizationState: boolean;
  abandonedState: boolean;
  pinned: boolean;
  routed: boolean;
  closeCombatDone: boolean;

  facing: Direction;
  turretFacing: Direction;
  selected: boolean;
  targetSelected: boolean;
  dropSelected: boolean;
  loaderSelected: boolean;
  loadedSelected: boolean;
  lastSelected: boolean;

  smallName: number;

  rawData: UnitData;
  isSplit: boolean = false;

  ghost?: boolean;
  observed: boolean = true;
  interfacePlayer: boolean = false;
  decoy: boolean;
  spotting: string | undefined;
  sponsonSpotting: string | undefined;

  parent?: Unit;
  children: Unit[];

  constructor(data: UnitData) {
    this.nation = data.c
    this.playerNation = data.c
    this.type = data.t
    this.name = data.n
    this.smallName = data.o?.sn ?? 0
    this.icon = data.i
    this.year = data.y
    this.baseMorale = data.m ?? 0
    this.size = data.s ?? 1
    this.towSize = data.o?.tow
    this.canTow = !!data.o?.trg
    this.transport = data.o?.tr ?? 0
    this.baseFirepower = data.f ?? 0
    this.baseRange = data.r ?? 0
    this.baseMovement = data.v

    this.leadership = data.o?.l ?? 0
    this.assault = !!data.o?.a
    this.engineer = !!data.o?.eng
    this.smokeCapable = !!data.o?.s
    this.gunHandling = data.o?.cw ?? 0
    this.tankCrew = !!data.o?.tc
    this.brokenMovement = data.o?.bv || 4

    this.rapidFire = !!data.o?.r
    this.singleFire = !!data.o?.x
    this.incendiary = !!data.o?.i

    this.targetedRange = !!data.o?.t
    this.minimumRange = data.o?.m
    this.fieldGun = !!data.o?.g
    this.areaFire = !!data.o?.e
    this.antiTank = !!data.o?.p
    this.rotatingMount = !!data.o?.y
    this.crewed = !!data.o?.c
    this.offBoard = !!data.o?.o

    this.rawBreakWeaponRoll = data.o?.b ?? data.o?.j
    this.breakDestroysWeapon = !!data.o?.b
    this.breakdownRoll = data.o?.bd
    this.repairRoll = data.o?.f

    if ((this.targetedRange || this.offBoard) && this.rawBreakWeaponRoll) {
      this.rawBreakWeaponRoll -= 1
    }

    this.eliteCrew = data.o?.v ?? 0
    this.turreted = !!data.o?.u
    this.rotatingVehicleMount = !!data.o?.uu
    this.backwardsMount = !!data.o?.bw
    this.movementType = movementType.Foot
    if (data.o?.k) {
      this.movementType = movementType.Tracked
    }
    if (data.o?.w) {
      this.movementType = movementType.Wheeled
    }
    if (this.crewed) {
      this.movementType = movementType.Gun
    }
    this.amphibious = !!data.o?.amp

    if (data.o?.ha !== undefined) {
      this.hullArmor = [data.o.ha.f, data.o.ha.s, data.o.ha.r]
      this.armored = true
      this.topOpen = (data.o.ha.t !== undefined || data.o.ha.r < 0)
    }
    if (data.o?.ta !== undefined) {
      this.turretArmor = [data.o.ta.f, data.o.ta.s, data.o.ta.r]
      this.topOpen = this.topOpen || (data.o.ta.t !== undefined || data.o.ta.r < 0)
    }
    if (data.o?.sg !== undefined) {
      this.sponson = { firepower: data.o.sg.f, range: data.o.sg.r, type: data.o.sg.t ?? sponsonType.Gun }      
    }
    this.decoy = !!data.d

    this.internalStatus = unitStatus.Normal
    this.jammed = false
    this.sponsonJammed = false
    this.weaponDestroyed = false
    this.sponsonDestroyed = false
    this.turretJammedState = false
    this.immobilizationState = false
    this.abandonedState = false
    this.pinned = false
    this.routed = false
    this.closeCombatDone = false

    this.facing = 1
    this.turretFacing = 1
    this.selected = false
    this.targetSelected = false
    this.dropSelected = false
    this.loaderSelected = false
    this.loadedSelected = false
    this.lastSelected = false

    this.rawData = data

    this.children = []

    this.id = data.id ?? ""
  }

  clone(split?: boolean): Unit {
    const unit = new Unit(this.rawData)
    unit.playerNation = this.playerNation
    if (split && this.type === unitType.Team) {
      return unit.split()
    } else {
      return unit
    }
  }

  select() {
    this.selected = !this.selected
  }

  targetSelect() {
    this.targetSelected = !this.targetSelected
  }

  dropSelect() {
    this.dropSelected = !this.dropSelected
  }

  loaderSelect() {
    this.loaderSelected = !this.loaderSelected
  }

  loadedSelect() {
    this.loadedSelected = !this.loadedSelected
  }

  lastSelect() {
    this.lastSelected = !this.lastSelected
  }

  setInterfacePlayer(user: string | null, game: Game) {
    if ((user === game.playerOneName && this.playerNation === game.playerOneNation) ||
        (user === game.playerTwoName && this.playerNation === game.playerTwoNation)) {
      this.interfacePlayer = true
    }
    if (game.state === "complete") { this.interfacePlayer = true }
  }

  get visible(): boolean {
    if (this.decoy) { return false }
    if (this.observed || this.interfacePlayer) { return true }
    return false
  }

  get hiddenName(): string {
    return this.decoy || !this.observed ? this.typeName : this.name
  }

  get typeName(): string {
    if (this.type === unitType.Leader) { return "leader" }
    if (this.type === unitType.Squad) { return "squad" }
    if (this.type === unitType.Team) { return "team" }
    if (this.type === unitType.SupportWeapon) { return "weapon" }
    return this.name
  }

  get breakDestroysSponson(): boolean {
    return !!this.sponson && this.sponson.type === sponsonType.Flame
  }

  get hindrance(): number { return 0 }

  get blocksLos(): boolean { return false }

  get isMarker(): boolean {
    return false
  }

  get isFeature(): boolean {
    return false
  }

  get canHandle(): boolean {
    return [
      unitType.Squad, unitType.Team,
    ].includes(this.type)
  }

  get canCarrySupport(): boolean {
    return [
      unitType.Leader, unitType.Squad, unitType.Team,
    ].includes(this.type)
  }

  get infantryTarget(): boolean {
    if (this.isCavalry && this.icon === "cav") { return true }
    return [
      unitType.Leader, unitType.Squad, unitType.Team,
    ].includes(this.type)
  }

  get isHorse(): boolean {
    return this.isCavalry && this.icon === "cav"
  }

  get rotates(): boolean {
    return ![
      unitType.SupportWeapon, unitType.Leader, unitType.Squad, unitType.Team,
      unitType.Cavalry, unitType.Other,
    ].includes(this.type)
  }

  get uncrewedSW(): boolean {
    if (this.type !== "sw") { return false }
    if (this.crewed) { return false }
    return true
  }

  get operated(): boolean {
    return this.crewed || this.uncrewedSW
  }

  get leader(): boolean {
    return this.type === unitType.Leader
  }

  canTowUnit(unit: Unit): boolean {
    if (!unit.crewed) { return false }
    if (!this.canTow || this.isImmobilized || this.isWreck) { return false }
    if (this.size < (unit.towSize ?? 0)) { return false }
    for (let i = 0; i < this.children.length; i++) {
      if (this.children[i].crewed) { return false }
    }
    return true
  }

  canTransportUnit(unit: Unit): boolean {
    if (!this.transport || this.isImmobilized || this.isWreck) { return false }
    if (this.transport === 1 && !unit.leader) { return false }
    if (this.transport === 2 && ![unitType.Team, unitType.Leader].includes(unit.type)) {
      return false
    }
    if (![unitType.Squad, unitType.Team, unitType.Leader].includes(unit.type)) { return false }
    if (unit.playerNation !== this.playerNation) { return false }
    if (unit.leader) {
      for (let i = 0; i < this.children.length; i++) {
        if (this.children[i].leader) { return false }
      }
    }
    if ([unitType.Team, unitType.Squad].includes(unit.type)) {
      for (let i = 0; i < this.children.length; i++) {
        if ([unitType.Team, unitType.Squad].includes(this.children[i].type)) { return false }
      }
    }
    return true
  }

  canCarry(unit: Unit, includeHandle?: boolean): boolean {
    if (!(unit.isNormal || unit.isTired) && this.internalStatus) { return false }
    if (this.leader && unit.uncrewedSW && unit.baseMovement < 0) { return false }
    if (unit.offBoard && unit.playerNation !== this.playerNation) { return false }
    return this.canTransportUnit(unit) || this.canTowUnit(unit) || (this.children.length < 1 &&
      ((this.canCarrySupport && unit.uncrewedSW) ||
       ((includeHandle ?? true) && this.canHandle && unit.crewed)))
  }

  get noBonus(): boolean {
    if (this.type === "sw" && this.targetedRange) { return true }
    if (this.minimumRange) { return true }
    return false
  }

  get lowestArmor(): number {
    let armor = 99
    if (!this.armored) { return -1 }
    if (this.turreted && this.turretArmor) {
      this.turretArmor.forEach(a => {
        if (a < armor) { armor = a }
      })
    }
    if (this.hullArmor) {
      this.hullArmor.forEach(a => {
        if (a < armor) { armor = a }
      })
    }
    return armor
  }

  get lowestHullArmor(): number {
    let armor = 99
    if (this.hullArmor) {
      this.hullArmor.forEach(a => {
        if (a < armor) { armor = a }
      })
    }
    return armor
  }

  resetStatus(): void {
    this.internalStatus = unitStatus.Normal
  }

  activate(): void {
    this.internalStatus = unitStatus.Activated
  }

  exhaust(): void {
    this.internalStatus = unitStatus.Exhausted
  }

  tire(): void {
    this.internalStatus = unitStatus.Tired
  }

  break(game?: Game): void {
    this.pinned = false
    this.internalStatus = unitStatus.Broken
    if (game) {
      for (const c of this.children) {
        if (c.spotting) { removeSpotting(game, c.spotting) }
      }
    }
  }

  pin(game?: Game): void {
    this.pinned = true
    if (game) {
      for (const c of this.children) {
        if (c.spotting) { removeSpotting(game, c.spotting) }
      }
    }
  }

  unpin(): void {
    this.pinned = false
  }

  jamTurret(game?: Game): void {
    this.turretJammedState = true
    if (game) { if (this.spotting) { removeSpotting(game, this.spotting) } }
  }

  immobilize(map?: Map): void {
    this.immobilizationState = true
    if (!map) { return }
    if (this.sponsonSpotting && map.game) { removeSpotting(map.game, this.sponsonSpotting) }
    if (this.spotting && !this.turreted && map.game) { removeSpotting(map.game, this.spotting) }
    const loc = map.findLocationById(this.id) as Coordinate
    for (const u of this.children) {
      if (!u.isExhausted) { u.activate() }
      if (u.children.length > 0 && !u.children[0].isExhausted) { u.children[0].activate() }
      map.dropUnit(loc, loc, u.id, u.rotates ? this.facing : undefined)
    }
  }

  repair(): void {
    if (this.immobilizationState) {
      this.immobilizationState = false
    } else {
      this.turretJammedState = false
    }
  }

  abandon(game?: Game): void {
    this.abandonedState = true
    if (game) {
      if (this.spotting) { removeSpotting(game, this.spotting) }
      if (this.sponsonSpotting) { removeSpotting(game, this.sponsonSpotting) }
    }
  }

  crew(): void {
    this.abandonedState = false
  }

  wreck(game?: Game): void {
    this.jammed = false
    this.weaponDestroyed = false
    this.immobilizationState = false
    this.abandonedState = false
    this.turretJammedState = false
    this.sponsonJammed = false
    this.sponsonDestroyed = false
    if (!this.isCavalry) { this.internalStatus = unitStatus.Wreck }
    if (game) {
      const map = game.scenario.map
      const loc = map.findLocationById(this.id) as Coordinate
      let mines = false
      for (const c of map.countersAt(loc)) {
        if (c.hasFeature && c.feature.type === featureType.Mines) { mines = true }
      }
      for (const c of this.children) {
        if (c.canCarrySupport) {
          c.exhaust()
        } else if (c.isNormal) {
          c.activate()
        }
        map.dropUnit(loc, loc, c.id, c.rotates ? normalDir(this.facing + 3) : undefined)
        if (c.canCarrySupport) {
          game.addMoraleCheck({
            unit: c, from: [loc], to: loc, incendiary: mines, critical: false
          })
        }
      }
      if (this.isCavalry) {
        game.scenario.map.eliminateCounter(loc, this.id)
      } else {
        const casualty = this.clone()
        casualty.playerNation = this.playerNation
        casualty.id = `${this.id}-clone`
        game.addEliminatedCounter(casualty)
      }
      if (map.victoryAt(loc)) {
        let same = false
        let other = false
        for (const c of game.scenario.map.countersAt(loc)) {
          if (c.hasFeature || c.hasMarker) { continue }
          const u = c.unit
          if (u.canCarrySupport || (u.isVehicle && !u.isWreck && !u.isAbandoned)) {
            u.playerNation === this.playerNation ? same = true : other = true
          }
        }
        if (other && !same) { map.toggleVP(loc) }
      }
      if (this.spotting) { removeSpotting(game, this.spotting) }
      if (this.sponsonSpotting) { removeSpotting(game, this.sponsonSpotting) }
    }
  }

  unWreck(
    game: Game, immobilized: boolean, turret: boolean, weaponJammed: boolean,
    weaponDestroyed: boolean, sponsonJammed: boolean, sponsonDestroyed: boolean
  ): void {
    if (this.isCavalry) {
      throw "can't unwreck cavalry"
    } else {
      game.removeEliminatedCounter(`${this.id}-clone`)
    }
    this.internalStatus = unitStatus.Normal
    this.immobilizationState = immobilized
    this.turretJammedState = turret
    this.jammed = weaponJammed
    this.weaponDestroyed = weaponDestroyed
    this.sponsonJammed = sponsonJammed
    this.sponsonDestroyed = sponsonDestroyed
  }

  setStatus(status: UnitStatus): void {
    this.internalStatus = status
  }

  isStatusValue(status: UnitStatus): boolean {
    return this.internalStatus === status
  }

  get status(): UnitStatus {
    return this.internalStatus
  }

  get isNormal(): boolean {
    return this.internalStatus === unitStatus.Normal
  }

  get isActivated(): boolean {
    return this.internalStatus === unitStatus.Activated
  }

  get isExhausted(): boolean {
    return this.internalStatus === unitStatus.Exhausted
  }

  get isTired(): boolean {
    return this.internalStatus === unitStatus.Tired
  }

  get isBroken(): boolean {
    return this.internalStatus === unitStatus.Broken
  }

  get isWreck(): boolean {
    return this.internalStatus === unitStatus.Wreck
  }

  get isTracked(): boolean {
    return this.movementType === movementType.Tracked
  }

  get isWheeled(): boolean {
    return this.movementType === movementType.Wheeled
  }

  get isVehicle(): boolean {
    return this.isWheeled || this.isTracked || this.isCavalry
  }

  get isCavalry(): boolean {
    return this.type === unitType.Cavalry
  }

  get isTankCrewed(): boolean {
    return this.isVehicle && ["tank", "spg"].includes(this.type) && !this.isAbandoned
  }

  get isImmobilized(): boolean {
    return this.immobilizationState
  }

  get isTurretJammed(): boolean {
    return this.turretJammedState
  }

  get isAbandoned(): boolean {
    return this.abandonedState
  }

  get noFire(): boolean {
    if (this.isBroken || this.isWreck || this.isAbandoned) { return true }
    if (this.sponson && (this.jammed || this.weaponDestroyed) &&
        (this.sponsonJammed || this.sponsonDestroyed)) { return true }
    if (!this.sponson && (this.jammed || this.weaponDestroyed )) { return true }
    return false
  }

  get breakWeaponRoll(): number | undefined {
    if (!this.rawBreakWeaponRoll) { return undefined }
    if (this.jammed) {
      return this.rawBreakWeaponRoll > 4 ? this.rawBreakWeaponRoll : 4
    } else {
      return this.rawBreakWeaponRoll
    }
  }

  get currentMorale(): MoraleRange {
    if (this.isBroken) {
      return this.baseMorale - 2 as MoraleRange
    } else if (this.pinned) {
      return this.baseMorale - 1 as MoraleRange
    } else {
      return this.baseMorale
    }
  }

  get currentLeadership(): LeadershipRange {
    if (this.isBroken) {
      return 0
    } else {
      return this.leadership
    }
  }

  get currentGunHandling(): GunHandlingRange {
    if (this.isBroken || this.pinned) {
      return 0
    } else {
      return this.gunHandling
    }
  }

  get currentSmokeCapable(): boolean {
    return this.smokeCapable && !this.isBroken && !this.jammed
  }

  get currentFirepower(): number {
    // TODO: there's some nuance here depending on type and state; SW have different rules
    // depending on carrying unit state + reaction fire, implement this later, also target
    if (this.noFire) {
      return 0
    } else if (this.pinned) {
      return Math.floor(this.baseFirepower / 2)
    } else {
      return this.baseFirepower
    }
  }

  get closeCombatFirepower(): number {
    if (this.isBroken) {
      return Math.floor(this.baseFirepower / 2)
    } else if (this.isVehicle && !this.isWreck) {
      if (this.abandonedState) { return 0 }
      return (this.armored && !this.immobilizationState) ? 2 : 1
    } else if (this.uncrewedSW && !this.jammed && (this.parent && !this.parent.isBroken)) {
      return this.assault ? 2 : 0
    } else if (this.canCarrySupport) {
      return this.currentFirepower + (this.assault ? 2 : 0)
    }
    return 0
  }

  get currentRange(): number {
    if (this.noFire) {
      return 0
    } else {
      return this.baseRange
    }
  }

  get currentMovement(): number {
    if (this.isBroken) {
      return this.brokenMovement
    } else if (this.pinned || this.abandonedState || this.immobilizationState || this.isWreck) {
      return 0
    } else if (this.isTired && !this.operated) {
      return Math.floor(this.baseMovement/2)
    } else {
      return this.baseMovement
    }
  }

  encumberedMovement(rush: boolean): number {
    const move = rush ? Math.floor(this.currentMovement/2) : this.currentMovement
    if (this.children.length > 0 && this.canCarrySupport) {
      return this.children[0].baseMovement + move
    }
    return this.currentMovement
  }

  split(): Unit {
    const other = this.clone()
    this.baseFirepower = Math.floor(this.baseFirepower / 2)
    this.size = 3
    this.smokeCapable = false
    this.engineer = false
    this.assault = false
    this.type = unitType.Team
    this.icon = this.decoy ? "decoy" : "team"
    this.isSplit = true

    other.baseFirepower = this.baseFirepower
    other.size = 3
    other.smokeCapable = false
    other.engineer = false
    other.assault = false
    other.type = unitType.Team
    other.icon = this.decoy ? "decoy" : "team"
    other.isSplit = true
    other.decoy = this.decoy
    other.observed = this.observed
    other.playerNation = this.playerNation

    other.setStatus(this.status)
    return other
  }

  join(unit: Unit): void {
    const reset = this.clone()
    this.baseFirepower = reset.baseFirepower
    this.smokeCapable = reset.smokeCapable
    this.engineer = reset.engineer
    this.assault = reset.assault
    this.size = reset.size
    this.type = reset.type
    this.icon = reset.icon
    this.isSplit = false

    // Can't be broken or wreck, so highest of:
    // Normal: 1, Tired: 2, Activated: 4, Exhausted: 5
    if (unit.status > this.status) { this.setStatus(unit.status) }
    if (unit.observed || this.observed) { this.observed = true }
  }

  get helpText(): string[] {
    return unitHelpText(this)
  }

  rallyHelpText(game: Game, hex: Coordinate): string[] {
    return rallyHelpText(game, hex, this)
  }

  fireHelpText(game: Game, hex: Coordinate, reaction: boolean): string[] {
    return fireHelpText(game, hex, this, reaction)
  }

  routHelpText(game: Game, hex: Coordinate): string[] {
    return routHelpText(game, hex, this)
  }

  moraleHelpText(game: Game, hex: Coordinate): string[] {
    return moraleHelpText(game, hex, this)
  }

  closeCombatHelpText(game: Game, hex: Coordinate): string[] {
    return closeCombatHelpText(game, hex)
  }

  scoreValue(bonzai: boolean): number {
    if (this.leader && !this.decoy) {
      return bonzai ? 1 : 6
    } else if (!this.operated && !this.tankCrew && !this.decoy) {
      return bonzai ? 1 : this.size
    }
    return 0
  }
}
