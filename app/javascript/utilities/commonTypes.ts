import Counter from "../engine/Counter";

// TODO: maybe do more sophisticated range types at some point?
export type Direction = 1 | 2 | 3 | 4 | 5 | 6
export type ExtendedDirection = Direction | 1.5 | 2.5 | 3.5 | 4.5 | 5.5 | 6.5
export type Player = 1 | 2;
export type NumberBoolean = 0 | 1;

export class Coordinate {
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  onSegment(p: Coordinate, q: Coordinate): boolean
  { 
    const delta = 0.0000001 // deal with floating point precision issues
    if (this.x <= Math.max(p.x, q.x) + delta && this.x >= Math.min(p.x, q.x) - delta &&
        this.y <= Math.max(p.y, q.y) + delta && this.y >= Math.min(p.y, q.y) - delta) {
      return true
    }
    return false 
  }

  get tuple(): [number, number] {
    return [this.x, this.y]
  }

  xDelta(xv: number): Coordinate {
    return new Coordinate(this.x + xv, this.y)
  }

  yDelta(yv: number): Coordinate {
    return new Coordinate(this.x, this.y + yv)
  }

  delta(xv: number, yv: number): Coordinate {
    return new Coordinate(this.x + xv, this.y + yv)
  }

  xShift(xv: number) {
    this.x = this.x + xv
  }

  yShift(yv: number) {
    this.y = this.y + yv
  }
}

export type CounterSelectionTarget = {
  target:
    { type: "map", xy: Coordinate } |
    { type: "reinforcement", player: Player, turn: number, key: string };
  counter: Counter;
}

export type WindType = 1 | 2 | 3 | 4
export const windType: { [index: string]: WindType } = {
  Calm: 1, Breeze: 2, Moderate: 3, Strong: 4
}

export type WeatherType = "dry" | "fog" | "rain" | "snow" | "sand" | "dust"
export const weatherType: { [index: string]: WeatherType } = {
  Dry: "dry", Fog: "fog", Rain: "rain", Snow: "snow", Sand: "sand", Dust: "dust"
}

export type BaseTerrainType = "d" | "m" | "g" | "u" | "s" | "b" | "a"
export const baseTerrainType: { [index: string]: BaseTerrainType } = {
  Grass: "g", Urban: "u", Desert: "d", Mud: "m", Snow: "s", Beach: "b", Arid: "a"
}

export type TerrainType = "o" | "f" | "b" | "j" | "p" | "s" | "m" | "w" | "g" | "r" | "d" | "t" |
  "x" | "c" | "v" | "y" | "e"
export const terrainType: { [index: string]: TerrainType } = {
  Open: "o", Forest: "f", Brush: "b", Jungle: "j", Sand: "s", Marsh: "m", Water: "w",
  Crater: "c", Cave: "v", Grain: "g", Rough: "r", Orchard: "d", Soft: "t", Debris: "x",
  Shallow: "y", Palm: "p", Sewer: "e",
}

export type RoadType = "t" | "d" | "p" | "a"
export const roadType: { [index: string]: RoadType } = {
  Tarmac: "t", Dirt: "d", Path: "p", Airfield: "a"
}

export type RoadCenterType = "l" | "r"
export const roadCenter: { [index: string]: RoadCenterType } = {
  Left: "l", Right: "r"
}

export type StreamType = "s" | "g" | "t"
export const streamType: { [index: string]: StreamType } = {
  Stream: "s", Gully: "g", Trench: "t"
}

export type BorderType = "w" | "f" | "c" | "b"
export const borderType: { [index: string]: BorderType } = {
  Wall: "w", Fence: "f", Cliff: "c", Bocage: "b"
}

export type BuildingStyle = "f" | "u"
export const buildingStyle: { [index: string]: BuildingStyle } = {
  Farm: "f", Urban: "u"
}

export type BuildingShape = "c" | "t" | "h" | "x" | "l" | "s" | "m" | "l2" | "s2" | "m2" |
  "bs1" | "bs2" | "bs3" | "bs4" | "bm" | "bm2" | "bc1" | "bc2" | "bc3" | "bc4" | "bic1" | "bic2"
export const buildingShape: { [index: string]: BuildingShape } = {
  Silo: "c", Tank: "t", Hut: "h", Cross: "x", Lone: "l", Side: "s", Middle: "m",
  Lone2: "l2", Side2: "s2", Middle2: "m2", BigSide1: "bs1", BigSide2: "bs2", BigSide3: "bs3",
  BigSide4: "bs4", BigMiddle: "bm", BigMiddle2: "bm2", BigCorner1: "bc1", BigCorner2: "bc2",
  BigCorner3: "bc3", BigCorner4: "bc4", BigInCorner1: "bic1", BigInCorner2: "bic2",
}

export type Elevation = -1 | 0 | 1 | 2 | 3 | 4 | 5

export type VictoryHex = {
  x: number, y: number, player: 1 | 2
}

export type TerrainAttributes = {
  move: number;
  hindrance: number;
  cover: number;
  los: boolean;
  vehicle: boolean | string;
  gun: boolean | string;
  name: string;
}

export type StreamAttributes = {
  inMove: number;
  outMove: number;
  alongMove: number;
  cover: number;
  name: string;
}

export type UnitStatus = 1 | 2 | 3 | 4 | 5 | 6
export const unitStatus: { [index: string]: UnitStatus } = {
  Normal: 1, Tired: 2, Broken: 3, Activated: 4, Exhausted: 5, Wreck: 6
}

export type MovementType = 1 | 2 | 3 | 4
export const movementType: { [index: string]: MovementType } = {
  Foot: 1, Tracked: 2, Wheeled: 3, Gun: 4
}

export type UnitType = "ldr" | "sqd" | "tm" | "sw" | "gun" |
  "tank" | "spg" | "ht" | "ac" | "truck" | "cav" | "other"
export const unitType: { [index: string]: UnitType } = {
  Leader: "ldr", Squad: "sqd", Team: "tm", SupportWeapon: "sw", Gun: "gun", Tank: "tank",
  SelfPropelledGun: "spg", HalfTrack: "ht", ArmoredCar: "ac", Truck: "truck", Cavalry: "cav",
  Other: "other",
}

export type SponsonType = "g" | "p" | "ft"
export const sponsonType: { [index: string]: SponsonType } = {
  Gun: "g", AntiArmor: "p", Flame: "ft",
}

export type MarkerType = "tracked_hull" | "wheeled_hull" | "tired" | "pinned" | "activated" |
  "exhausted" | "jammed" | "turret_jammed" | "immobilized" | "abandoned" | "wind" | "weather" |
  "initiative" | "turn" | "elite_crew" | "green_crew" | "weapon_broken" | "sponson_jammed" |
  "sponson_broken" | "routed" | "spotting" | "spotter"
export const markerType: { [index: string]: MarkerType } = {
  TrackedHull: "tracked_hull", WheeledHull: "wheeled_hull", Tired: "tired", Pinned: "pinned",
  Activated: "activated", Exhausted: "exhausted", Jammed: "jammed", TurretJammed: "turret_jammed",
  Immobilized: "immobilized", Abandoned: "abandoned", Wind: "wind", Weather: "weather",
  Initiative: "initiative", Turn: "turn", EliteCrew: "elite_crew", GreenCrew: "green_crew",
  WeaponBroken: "weapon_broken", SponsonJammed: "sponson_jammed", SponsonBroken: "sponson_broken",
  Routed: "routed", Spotter: "spotter", Spotting: "spotting",
}

export type FeatureType = "bunker" | "pillbox" | "foxhole" | "trench" | "scrape" |
  "smoke" | "fire" | "wire" | "mines" | "rubble" | "roadblock" | "sniper"
export const featureType: { [index: string]: FeatureType } = {
  Bunker: "bunker", Smoke: "smoke", Fire: "fire", Wire: "wire", Mines: "mines", Scrape: "scrape",
  Foxhole: "foxhole", Rubble: "rubble", Roadblock: "roadblock", Trench: "trench", Sniper: "sniper",
}

// TODO: Might need to increase the range for modified values?
export type MoraleRange = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type SizeRange = 1 | 2 | 3 | 4 | 5 | 6
export type LeadershipRange = 0 | 1 | 2
export type GunHandlingRange = 0 | 1 | 2

export type GameControl = {
  type: string, message?: string
}

export type HexOpenType = true | false | "red" | "yellow" | "green" | "faux" | "all" | number |
  "overstack" | "enemy"
export const hexOpenType: { [index: string]: HexOpenType } = {
  Open: true, Closed: false, Red: "red", FalseClosed: "faux", All: "all",
  Overstack: "overstack", Enemy: "enemy",
}
