import {
  Coordinate, CounterSelectionTarget, Direction, featureType, HexOpenType, hexOpenType,
  terrainType,
} from "../../../utilities/commonTypes";
import { normalDir, roll2d10, rolld10, stackLimit } from "../../../utilities/utilities";
import Counter from "../../Counter";
import Feature from "../../Feature";
import Game, { SpottingStatus } from "../../Game";
import GameAction, {
  gameActionAddActionType, GameActionDiceResult, GameActionMoveData, GameActionPath,
  GameActionSpottingData
} from "../../GameAction";
import Hex from "../../Hex";
import Unit from "../../Unit";
import { observe, observeFrom } from "../decoy";
import {
  alongRailroad, alongRoad, canBeLoaded, canLoadUnit, dropUnitCounters, loadUnitCounters,
  mapSelectMovement, movementCost, movementPastCost, showDropMove, showLoadedDisambiguate,
  smokeOpenHex
} from "../movement";
import { removeStateSelection } from "../select";
import { dataForSpotting } from "../spotting";
import BaseState, { StateAddAction, StateSelection, stateType } from "./BaseState";

export default class MoveState extends BaseState {
  initialSelection: StateSelection[]
  addActions: StateAddAction[];

  path: GameActionPath[];

  loader?: Counter;

  doneSelect: boolean;
  rotatingTurret: boolean;
  smoke: boolean;
  dropping: boolean;
  loading: boolean;
  escaping: boolean;

  constructor(game: Game) {
    super(game, stateType.Move, game.currentPlayer)

    const selection = game.scenario.map.selection as Counter

    let facing = selection.unit.rotates ? selection.unit.facing : undefined
    const child = selection.unit.children[0]
    if (selection.unit.canHandle && child && child.crewed) { facing = child.facing }
    const hex = selection.hex as Coordinate
    const loc = {
      x: hex.x, y: hex.y, facing,
      turret: selection.unit.turreted ? selection.unit.turretFacing : undefined,
    }
    const children = selection.children
    const units = [...children]
    for (const c of children) {
      for (const cc of c.children) { units.push(cc) }
    }
    let canSelect = selection.unit.canCarrySupport && (units.length < 1 || !units[0].unit.crewed)
    if (canSelect) {
      let check = false
      game.scenario.map.countersAt(new Coordinate(hex.x, hex.y)).forEach(c => {
        if (selection.unitIndex !== c.unitIndex && !c.unit.isFeature && c.unit.canCarrySupport &&
            (c.children.length < 1 || !c.children[0].unit.crewed)) {
          check = true
        }
      })
      canSelect = check
    }
    const allSelection = [{
      x: loc.x, y: loc.y, id: selection.unit.id, name: selection.unit.name, counter: selection }
    ]
    const initialSelection = [{
      x: loc.x, y: loc.y, id: selection.unit.id, name: selection.unit.name, counter: selection }
    ]
    units.forEach(u => {
      initialSelection.push({ x: hex.x, y: hex.y, id: u.unit.id, name: u.unit.name, counter: u })
      allSelection.push({ x: hex.x, y: hex.y, id: u.unit.id, name: u.unit.name, counter: u })
      this.map.select(u.unit)
    })
    this.selection = allSelection
    this.initialSelection = initialSelection
    this.addActions = []
    this.path = [loc]
    this.game.actionPathLength = 1
    if (selection.unit.rotates) { this.game.actionPathDir = selection.unit.facing }
    if (selection.unit.turreted) { this.game.actionTurretDir = selection.unit.turretFacing }

    this.doneSelect = !canSelect
    this.rotatingTurret = false
    this.smoke = false
    this.dropping = false
    this.loading = false
    this.escaping = false
    if (canSelect) { game.openOverlay = game.scenario.map.hexAt(hex) }
  }

  multiselect() {
    const selection = this.initialSelection[0].counter
    const hex = selection.hex as Coordinate
    const units = []
    if (selection.unit.canCarrySupport && selection.unit.parent === undefined) {
      for (const c of this.map.countersAt(hex)) {
        if (!c.hasUnit || !c.unit.canCarrySupport || c.unit.parent !== undefined) { continue }
        if (c.unit.selected || c.unit.id === selection.unit.id) { continue }
        if (c.unit.pinned || c.unit.isBroken || c.unit.isExhausted) { continue }
        if (c.unit.currentMovement < 1) { continue }
        if (selection.unit.isActivated && !c.unit.isActivated) { continue }
        if (selection.unit.isNormal && c.unit.isActivated) { continue }
        if (selection.unit.isNormal && c.unit.isTired) { continue }
        if (selection.unit.isTired && !c.unit.isTired) { continue }
        units.push(c)
        for (const cc of c.children) { units.push(cc) }
      }
    }
    units.forEach(u => {
      this.selection.push({ x: hex.x, y: hex.y, id: u.unit.id, name: u.unit.name, counter: u })
      this.map.select(u.unit)
    })
  }

  get lastPath() { return this.path[this.path.length - 1] }

  openHex(x: number, y: number): HexOpenType {
    const from = new Coordinate(this.lastPath.x, this.lastPath.y)
    const to = new Coordinate(x, y)
    if (this.dropping) { return hexOpenType.Closed }
    if (this.loading) { return hexOpenType.Closed }
    if (this.escaping) { return hexOpenType.Closed }
    const selection = this.selection[0].counter
    const vp = this.map.victoryAt(to)
    if (selection.unit.decoy && vp && vp !== this.game.currentPlayer ) { return hexOpenType.Closed }
    if (this.smoke) { return smokeOpenHex(this.map, from, to, selection.unit) }
    if (from.x === to.x && from.y === to.y) { return hexOpenType.Closed }
    const hexFrom = this.map.hexAt(from) as Hex;
    const hexTo = this.map.hexAt(to) as Hex;
    const terrFrom = hexFrom.terrain
    const terrTo = hexTo.terrain
    const dir = this.map.relativeDirection(from, to)
    if (!dir) {
      if (this.game.currentPlayer !== 2  || hexFrom.baseTerrain !== terrainType.Cave ||
          hexTo.baseTerrain !== terrainType.Cave ||
          !this.game.scenario.specialRules.includes("axis_cave_movement")) {
        return hexOpenType.Closed
      }
    }
    const roadMove = dir ? alongRoad(hexFrom, hexTo, dir) : false
    const railroadMove = dir ? alongRailroad(hexFrom, hexTo, dir) : false
    if (!terrTo.move && !roadMove && !railroadMove) { return hexOpenType.Closed }
    if (!terrFrom.move && !roadMove && !railroadMove) { return hexOpenType.Closed }
    const next = selection.children[0]
    if (!terrTo.move && railroadMove) {
      if (selection.unit.isVehicle) { return hexOpenType.Closed }
      if (next && next.unit.crewed) { return hexOpenType.Closed }
    }
  
    const moveSize = this.selection.filter(u => !u.counter.unit.parent).reduce(
      (sum, u) => sum + u.counter.unit.size + u.counter.unit.children.reduce((sum, u) => u.size, 0), 0
    )
    const countersAt = this.map.countersAt(to)
    for (const c of countersAt) {
      if (selection.unit.decoy && c.hasFeature && c.feature.type === featureType.Mines) {
        return hexOpenType.Closed
      }
      if (selection.unit.isVehicle && c.hasFeature && c.feature.impassableToVehicles) {
        return hexOpenType.Closed
      }
      if (c.hasFeature && c.feature.type === featureType.Fire) { return hexOpenType.Closed }
      if (c.hasUnit && selection.unit.playerNation !== c.unit.playerNation && !c.unit.isWreck &&
          !c.unit.operated) {
        return hexOpenType.Enemy
      }
    }
    const toSize = this.map.sizeAt(to)
  
    if (selection.unit.isVehicle) {
      if (!terrTo.vehicle && !roadMove) {
        if (!(terrTo.name === "forest" && selection.unit.isHorse)) {
          return hexOpenType.Closed
        }
      }
      if (terrTo.vehicle === "amph" && !roadMove && !selection.unit.amphibious) { return hexOpenType.Closed }
    }
    const facing = this.lastPath?.facing as Direction
    if (next && next.unit.crewed) {
      if (!terrTo.gun && !roadMove) { return hexOpenType.Closed }
      if (terrTo.gun === "back" && dir !== normalDir(facing + 3)) { return hexOpenType.Closed }
    }
    if (hexFrom.border && dir && hexFrom.borderEdges?.includes(dir)) {
      if (!terrFrom.borderMove) { return hexOpenType.Closed }
      if (selection.unit.isVehicle && !terrFrom.borderVehicle) {
        return hexOpenType.Closed
      }
      if (next && next.unit.crewed && !terrFrom.borderGun) { return hexOpenType.Closed }
    }
    if (hexTo.border && dir && hexTo.borderEdges?.includes(normalDir(dir+3))) {
      if (!terrTo.borderMove) { return hexOpenType.Closed }
      if (selection.unit.isVehicle && !terrTo.borderVehicle) {
        return hexOpenType.Closed
      }
      if (next && next.unit.crewed && !terrTo.borderGun) { return hexOpenType.Closed }
    }
    if (selection.unit.canHandle && (next && next.unit.crewed) && dir) {
      if (this.addActions.filter(a => a.id === next.unit.id).length < 1) {
        if (normalDir(dir + 3) !== facing && dir !== facing) { return hexOpenType.Closed }
      }
    }
    if (selection.unit.rotates && dir) {
      if (normalDir(dir + 3) !== facing && dir !== facing) { return hexOpenType.Closed }
    }
  
    const length = this.path.length + this.addActions.length
    const cost = movementCost(this.map, from, to, selection.unit)
    const pastCost = movementPastCost(this.map, selection.unit)
    const move = mapSelectMovement(this.game, roadMove)
    if (move === 0) { return hexOpenType.Closed }
    if (move < cost + pastCost && length > 1) { return hexOpenType.Closed }
    for (const p of this.path) {
      if (to.x === p.x && to.y === p.y ) { return hexOpenType.Open }
    }
    for (const c of countersAt) {
      if (c.hasFeature && [featureType.Wire, featureType.Mines].includes(c.feature.type)) {
        return hexOpenType.All
      }
    }
    if (moveSize + toSize > stackLimit) { return hexOpenType.Overstack }
    return move >= cost + pastCost ? cost : hexOpenType.All
  }

  get rotateOpen(): boolean {
    const counter = this.selection[0].counter
    const child = counter.unit.children[0]
    if (!counter.unit.rotates && !(child && child.rotates)) { return false }
    if (counter.unit.canHandle && child && child.crewed) {
      for (const a of this.addActions) {
        if (a.type === gameActionAddActionType.Drop && a.id === child.id) { return false }
      }
    }
    return true
  }

  get rotatePossible(): boolean {
    const counter = this.selection[0].counter
    const loc = new Coordinate(this.lastPath.x, this.lastPath.y)
    const cost = movementCost(this.map, loc, loc, counter.unit) + movementPastCost(this.map, counter.unit)
    const length = this.path.length
    const move = mapSelectMovement(this.game, true)
    return move >= cost || length === 1
  }
  
  select(selection: CounterSelectionTarget, callback: () => void) {
    if (selection.target.type === "reinforcement") { return }
    const x = selection.target.xy.x
    const y = selection.target.xy.y
    const id = selection.counter.target.id
    const counter = this.map.unitAtId(new Coordinate(x, y), id) as Counter
    const selected = counter.unit.selected
    this.map.select(counter.unit)
    const xx = this.lastPath?.x ?? 0 // But should always exist, type notwithstanding
    const yy = this.lastPath?.y ?? 0
    if (this.dropping) {
      this.map.dropSelect(counter.unit)
      const cost = counter.parent ? 1 : 0
      const facing = counter.unit.crewed ? this.lastPath?.facing : undefined
      this.addActions.push(
        {
          x: xx, y: yy, cost, type: gameActionAddActionType.Drop, id: counter.unit.id,
          name: counter.unit.hiddenName, parent_id: counter.unit.parent?.id,
          parent_name: counter.unit.parent?.hiddenName, status: counter.unit.status,
          facing: facing && counter.unit.parent?.rotates && counter.unit.crewed ? normalDir(facing + 3) : facing,
          index: this.path.length - 1,
        }
      )
      if (xx !== x || yy !== y) {
        this.map.addGhost(new Coordinate(xx, yy), counter.unit.clone(true) as Unit)
      }
      if (counter.children.length === 1) {
        const child = counter.children[0]
        this.map.select(child.unit)
        this.map.dropSelect(child.unit)
        this.map.addGhost(new Coordinate(xx, yy), child.unit.clone(true) as Unit)
      }
      if (!showDropMove(this.game)) { this.dropping = false }
      this.doneSelect = true
      this.game.closeOverlay = true
    } else if (this.loading) {
      if (this.needLoaderDisambiguate) {
        this.map.loaderSelect(counter.unit)
        this.loader = counter
        if (!this.needLoadedDisambiguate) {
          const target = loadUnitCounters(this.game, this.loader.unit, this.selection.length > 1)[0]
          this.select(
            {
              target: { type: "map", xy: target.hex as Coordinate },
              counter: target
            }, () => {}
          )
          this.loading = false
        }
      } else {
        this.map.select(counter.unit)
        this.map.loadedSelect(counter.unit)
        let load = this.loader
        if (!load) { load = this.getLoader[0] }
        this.map.select(load.unit)
        this.map.loaderSelect(load.unit)
        this.loader = undefined
        this.loading = false
        this.doneSelect = true
        this.game.closeOverlay = true
        let cost = 1
        if (load?.unit.canCarrySupport) {
          if (counter.unit.crewed) {
            cost = load.unit.baseMovement + 1
          } else {
            cost = 1 - counter.unit.baseMovement
          }
        }
        const facing = counter.unit.rotates ? counter.unit.facing : undefined
        this.addActions.push({
          x: xx, y: yy, cost, type: gameActionAddActionType.Load, id: counter.unit.id,
          name: counter.unit.hiddenName, parent_id: load?.unit.id, parent_name: load?.unit.hiddenName,
          facing, status: counter.unit.status, index: this.path.length - 1,
        })
      }
    } else {
      counter.children.forEach(c => this.map.select(c.unit))
      if (selected) {
        removeStateSelection(this.game, x, y, counter.unit.id)
        counter.children.forEach(c => removeStateSelection(this.game, x, y, c.unit.id))
      } else {
        const sel = this.selection
        sel.push({ x, y, id: counter.unit.id, name: counter.unit.name, counter: counter })
        counter.children.forEach(c => sel.push({
          x, y, id: c.unit.id, name: c.unit.name, counter: c
        }))
        this.selection.sort((a, b) => {
          if (a.counter.unitIndex === b.counter.unitIndex) { return 0 }
          return a.counter.unitIndex > b.counter.unitIndex ? 1 : -1
        })
      }
    }
    callback()
  }

  selectable(selection: CounterSelectionTarget): boolean {
    const target = selection.counter.unit as Unit
    const same = this.samePlayer(target)
    if (!same && !target.operated) {return false}
    if (this.dropping) {
      const child = target.children[0]
      if (target.selected) {
        if (child && this.selection.length === 2) {
          this.game.addMessage("must select unit being carried")
          return false
        } else {
          return true
        }
      } else {
        this.game.addMessage("must select unit that started move")
        return false
      }
    }
    if (this.loading) {
      if (this.needLoaderDisambiguate) {
        if (!target.selected) {
          this.game.addMessage("need to select which unit is picking up unit")
          return false
        }
        if (canLoadUnit(this.game, target, this.selection.length > 1)) {
          return true
        } else {
          this.game.addMessage("can't carry/load any available units")
          return false
        }
      } else {
        if (target.selected || target.loaderSelected) {
          this.game.addMessage("unit is already selected")
          return false
        }
        if (canBeLoaded(this.game, target)) {
          return true
        } else {
          this.game.addMessage("can't be carried/loaded onto selected unit")
          return false
        }
      }
    }
    if (this.doneSelect) { return false }
    if (selection.target.type !== "map") { return false }
    for (const s of this.initialSelection) {
      if (s.x !== selection.target.xy.x || s.y !== selection.target.xy.y) {
        this.game.addMessage("all units moving together must start in same hex")
        return false
      }
      if (selection.counter.target.id === s.id) { return false }
    }
    const counter = this.map.unitAtId(
      selection.target.xy, selection.counter.target.id
    ) as Counter
    if (!this.canBeMultiselected(counter)) { return false }
    return true
  }

  get activeCounters(): Counter[] {
    if (this.smoke) { return [] }
    const first = this.path[0]
    let rc = this.map.countersAt(new Coordinate(first.x, first.y))
    if (this.loading) {
      const last = this.lastPath as GameActionPath
      if (last.x !== first.x || last.y !== first.y) {
        rc = rc.concat(this.map.countersAt(new Coordinate(last.x, last.y)))
      }
    }
    return rc
  }
  
  move(x: number, y: number) {
    const target = this.selection[0].counter.unit
    const lastPath = this.lastPath as GameActionPath
    if (this.openHex(x, y) === hexOpenType.Closed) { return }
    if (this.smoke) {
      const id = `uf-${this.game.actions.length}-${this.addActions.length}`
      this.addActions.push({ x, y, type: "smoke", cost: 2, id, index: this.path.length - 1 })
      this.map.addGhost(
        new Coordinate(x, y),
        new Feature({ id: "Smoke", ft: 1, t: featureType.Smoke, n: "Smoke", i: "smoke", h: 0 })
      )
      if (movementPastCost(this.map, this.selection[0].counter.unit) + 2 >
          mapSelectMovement(this.game, true)) {
        this.smoke = false
      }
    } else {
      if (lastPath.x === x && lastPath.y === y) { return }
      let facing = target.rotates ? lastPath.facing : undefined
      const child = target.children[0]
      if (target.canHandle && child && child.crewed) { facing = child.facing }
      this.path.push({
        x, y, facing, turret: target.turreted ? lastPath.turret : undefined
      })
      const vp = this.map.victoryAt(new Coordinate(x, y))
      if (vp && vp !== this.game.currentPlayer &&
          this.selection.filter(u => !u.counter.unit.operated && !u.counter.unit.leader).length > 0) {
        this.addActions.push({ x, y, type: gameActionAddActionType.VP, cost: 0,
        index: this.path.length - 1 })
      }
    }
    this.game.actionPathLength = this.path.length
    this.doneSelect = true
    this.game.closeOverlay = true
  }

  unmove() {
    if (this.addActions.length > 0) {
      const lastIndex = this.path.length - 1
      const lastAdd = this.addActions[this.addActions.length - 1]
      if (lastAdd.index === lastIndex) {
        if (gameActionAddActionType.Drop === lastAdd.type) {
          const id = lastAdd.id as string
          const counter = this.map.findCounterById(id) as Counter
          counter.unit.dropSelect()
          counter.unit.select()
        }
        if (gameActionAddActionType.Load === lastAdd.type) {
          const id = lastAdd.id as string
          const counter = this.map.findCounterById(id) as Counter
          counter.unit.loadedSelect()
          const parentId = lastAdd.parent_id as string
          const parent = this.map.findCounterById(parentId) as Counter
          parent.unit.loaderSelect()
          parent.unit.select()
        }
        if (gameActionAddActionType.Escape === lastAdd.type) {
          this.escaping = false
          this.addActions = this.addActions.filter(a => gameActionAddActionType.Escape !== a.type)
        } else {
          this.addActions.pop()
        }
        if (lastAdd.type === gameActionAddActionType.VP) { this.unmove() }
        if (lastAdd.type === gameActionAddActionType.Smoke ||
            lastAdd.type === gameActionAddActionType.Drop
        ) {
          const units = this.game.scenario.map.units[lastAdd.y][lastAdd.x]
          let name = "Smoke"
          let child = ""
          if (lastAdd.type !== gameActionAddActionType.Smoke) {
            for (const s of this.selection) {
              if (lastAdd.id === s.id) {
                name = s.counter.unit.name
                // should only ever have one child (i.e., can only drop one squad at a time),
                // and nothing else could ever be dropped that has a child
                if (s.counter.unit.children.length > 0) {
                  child = s.counter.unit.children[0].name
                }
                break
              }
            }
          }
          let index = -1
          for (let i = 0; i < units.length; i++) {
            const u = units[i]
            if (u.ghost && u.name === name) { index = i; break }
          }
          if (index > -1) {
            units.splice(index, 1)
          }
          if (child !== "") {
            index = -1
            for (let i = 0; i < units.length; i++) {
              const u = units[i]
              if (u.ghost && u.name === child) { index = i; break }
            }
            if (index > -1) {
              units.splice(index, 1)
            }
          }
        }
        return
      }
    }
    this.path.pop()
    this.game.actionPathLength = this.path.length
  }
  
  rotateToggle() {
    this.rotatingTurret = !this.rotatingTurret
  }
  
  rotate(dir: Direction) {
    const last = this.lastPath as GameActionPath
    if (this.rotatingTurret) {
      last.turret = dir
      this.game.actionTurretDir = dir
    } else {
      const lastDir = last.facing
      let turret = last.turret
      if (lastDir && turret) {
        turret = normalDir(turret + dir - lastDir)
      }
      const nextLast = this.path.length > 1 ? this.path[this.path.length - 2] : undefined
      if (nextLast && nextLast.x === last.x && nextLast.y === last.y && nextLast.facing !== last.facing) {
        last.facing = dir
        last.turret = turret
      } else {
        this.path.push({
          x: last.x, y: last.y, facing: dir, turret,
        })
      }
      this.game.actionPathLength = this.path.length
      this.game.actionPathDir = dir
    }
  }
  
  smokeToggle() {
    this.smoke = !this.smoke
    this.loading = false
    this.dropping = false
  }
  
  dropToggle() {
    this.dropping = !this.dropping
    if (this.dropping) {
      if (this.needDropDisambiguate) {
        const first = this.path[0]
        this.game.openOverlay = this.map.hexAt(new Coordinate(first.x, first.y))
      } else {
        const target = dropUnitCounters(this.game)[0]
        this.select(
          {
            target: { type: "map", xy: target.hex as Coordinate },
            counter: target
          }, () => {}
        )
        this.dropping = false
      }
    }
    this.loading = false
    this.smoke = false
  }
  
  loadToggle() {
    this.loading = !this.loading
    if (this.loading) {
      if (this.needLoaderDisambiguate) {
        const first = this.path[0]
        this.game.openOverlay = this.map.hexAt(new Coordinate(first.x, first.y))
      } else if (this.needLoadedDisambiguate) {
        const last = this.lastPath as GameActionPath
        this.game.openOverlay = this.map.hexAt(new Coordinate(last.x, last.y))
      } else {
        let load = this.loader
        if (!load) { load = this.getLoader[0] }
        const target = loadUnitCounters(this.game, load.unit, this.selection.length > 1)[0]
        this.select(
          {
            target: { type: "map", xy: target.hex as Coordinate },
            counter: target
          }, () => {}
        )
        this.loading = false
      }
      const last = this.lastPath as GameActionPath
      this.game.openOverlay = this.map.hexAt(new Coordinate(last.x, last.y))
    }
    this.dropping = false
    this.smoke = false
  }

  escape() {
    const loc = this.lastPath
    for (const s of this.selection) {
      this.addActions.push({
        x: loc.x, y: loc.y, type: gameActionAddActionType.Escape, id: s.id, name: s.name,
        cost: 0, index: s.counter.unitIndex,
      })
    }
    this.doneSelect = true
    this.escaping = true
    this.game.closeOverlay = true
  }

  finish() {
    const lastPath = this.lastPath as GameActionPath
    const counters = this.map.countersAt(new Coordinate(lastPath.x, lastPath.y))
    let check = undefined
    const vpOrMines: Coordinate[] = []
    for (const c of counters) {
      if (c.hasFeature && c.feature.type === featureType.Mines) {
        vpOrMines.push(new Coordinate(lastPath.x, lastPath.y))
        check = c.feature
        break
      }
    }
    const mineTarget = this.selection[0].counter.unit
    const moveData: GameActionMoveData | undefined = check ? {
      mines:
        {
          firepower: check.baseFirepower as number, infantry: !check.antiTank,
          antitank: check.fieldGun || check.antiTank, is_armored: mineTarget.armored,
          is_vehicle: mineTarget.isVehicle && !mineTarget.infantryTarget &&
            mineTarget.name !== "Bicycle",
          lowest_armor: mineTarget.lowestArmor
        }
      } : undefined
    const dice: GameActionDiceResult[] = []
    const spotting: GameActionSpottingData[] = []
    if (this.path.length > 1) {
      for (const s of this.selection) {
        const ref = s.counter.unit.spotting
        if (ref) {
          const data = dataForSpotting(this.game, ref) as SpottingStatus
          spotting.push({
            x: data.target.x, y: data.target.y, id: s.counter.unit.id, ref,
            level: data.level, sponson: false,
          })
        }
        const ref2 = s.counter.unit.sponsonSpotting
        if (ref2) {
          const data = dataForSpotting(this.game, ref2) as SpottingStatus
          spotting.push({
            x: data.target.x, y: data.target.y, id: s.counter.unit.id, ref: ref2,
            level: data.level, sponson: true,
          })
        }
      }
    }
    if (moveData) {
      const unit = this.selection[0].counter.unit
      const mines = moveData.mines
      if ((unit.isVehicle && mines?.antitank) ||
          (!unit.armored && mines?.infantry)) {
        dice.push({ result: roll2d10() })
      }
    }
    for (const a of this.addActions) {
      if (a.type == gameActionAddActionType.VP) { vpOrMines.push(new Coordinate(a.x, a.y)) }
      if (a.type === gameActionAddActionType.Smoke) { dice.push({ result: rolld10() }) }
    }
    const action = new GameAction({
      user: this.game.currentUser,
      player: this.player,
      data: {
        action: this.rushing ? "rush" : "move", old_initiative: this.game.initiative,
        path: this.path,
        origin: this.selection.map(s => {
          return {
            x: s.x, y: s.y, id: s.counter.unit.id, name: s.counter.unit.hiddenName,
            status: s.counter.unit.status
          }
        }),
        add_action: this.addActions.map(a => {
          return {
            type: a.type, x: a.x, y: a.y, id: a.id, name: a.name, parent_id: a.parent_id,
            parent_name: a.parent_name, facing: a.facing, status: a.status, index: a.index,
          }
        }),
        move_data: moveData,
        dice_result: dice,
        spotting_data: spotting,
      }
    }, this.game)
    this.execute(action)
    for (const p of this.path) {
      observeFrom(this.game, new Coordinate(p.x, p.y), this.player)
    }
    for (const v of vpOrMines) {
      observe(this.game, new Coordinate(v.x, v.y))
    }
  }

  get rushing(): boolean {
    return this.selection[0].counter.unit.isActivated
  }
  
  canBeMultiselected(counter: Counter): boolean {
    if (!counter.unit.canCarrySupport && counter.unit.parent?.canCarrySupport) {
      this.game.addMessage("can't move infantry weapons, select unit carrying it")
      return false
    }
    if (!counter.unit.canCarrySupport) {
      this.game.addMessage("only infantry units and leaders can move together")
      return false
    }
    const next = counter.children[0]
    if (next && next?.unit.crewed) {
      this.game.addMessage("unit manning a crewed weapon cannot move with other infantry")
      return false
    }
    if (counter.parent) {
      this.game.addMessage("unit being transported cannot move with other infantry")
      return false
    }
    if (counter.unit.isBroken) {
      this.game.addMessage("can't move a broken unit")
      return false
    }
    if (counter.unit.isExhausted) {
      this.game.addMessage("can't move an exhausted unit")
      return false
    }
    if (!this.rushing && counter.unit.isActivated) {
      this.game.addMessage("can't move an activated unit")
      return false
    }
    if (this.rushing && counter.unit.isNormal) {
      this.game.addMessage("can't rush move a non-activated unit")
      return false
    }
    if (counter.unit.encumberedMovement(this.rushing) <= 0) {
      this.game.addMessage("can't move an a unit that has zero movement")
      return false
    }
    return true
  }

  get needLoaderDisambiguate(): boolean {
    if (this.loader) { return false }
    const gl = this.getLoader
    return gl.length > 1 && !gl[0].unit.transport
  }

  get needLoadedDisambiguate(): boolean {
    return showLoadedDisambiguate(this.game)
  }

  get needDropDisambiguate(): boolean {
    return dropUnitCounters(this.game).length > 1
  }

  get getLoader(): Counter[] {
    const lastPath = this.lastPath as GameActionPath
    const rc: Counter[] = []
    const counters = this.map.countersAt(new Coordinate(lastPath.x, lastPath.y))
    for (const c of counters) {
      if (c.hasFeature || c.unit.selected || c.unit.parent) { continue }
      for (const s of this.selection) {
        const unit = s.counter.unit
        const target = c.unit
        let already = false
        for (const r of rc) {
          if (r.unit.id === unit.id) { already = true; break}
        }
        if (already) { continue }
        if (unit.canCarry(target)) { rc.push(s.counter) }
      }
    }
    return rc
  }

  get getLoaded(): Counter[] {
    const lastPath = this.lastPath as GameActionPath
    const rc: Counter[] = []
    const counters = this.map.countersAt(new Coordinate(lastPath.x, lastPath.y))
    for (const c of counters) {
      if (c.hasFeature || c.unit.selected || c.unit.parent) { continue }
      for (const s of this.selection) {
        const unit = s.counter.unit
        const target = c.unit
        let already = false
        for (const r of rc) {
          if (r.unit.id === unit.id) { already = true; break}
        }
        if (already) { continue }
        if (unit.canCarry(target)) { rc.push(s.counter) }
      }
    }
    return rc
  }
}
