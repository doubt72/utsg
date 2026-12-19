import React, { useEffect, useRef, useState } from "react";
import MapHexPatterns from "./MapHexPatterns";
import MapHex from "./MapHex";
import MapHexDetail from "./MapHexDetail";
import MapCounter from "./MapCounter";
import MapCounterOverlay from "./MapCounterOverlay";
import MapLosOverlay from "./MapLosOverlay";
import MapLosDebugOverlay from "./MapLosDebugOverlay";
import WeatherDisplay from "./WeatherDisplay";
import InitiativeDisplay from "./InitiativeDisplay";
import ScoreDisplay from "./ScoreDisplay";
import TurnDisplay from "./TurnDisplay";
import Reinforcements from "../controls/Reinforcements";
import SniperDisplay from "./SniperDisplay";
import Map from "../../../engine/Map";
import Counter from "../../../engine/Counter";
import ReinforcementPanel from "../controls/ReinforcementPanel";
import {
  baseTerrainType, Coordinate, CounterSelectionTarget, Direction, Player,
  unitType
} from "../../../utilities/commonTypes";
import MapHexOverlay from "./MapHexOverlay";
import DirectionSelector from "./DirectionSelector";
import MiniMap from "./MiniMap";
import { roundedRectangle, yMapOffset } from "../../../utilities/graphics";
import { normalDir } from "../../../utilities/utilities";
import MoveTrackOverlay from "./MoveTrackOverlay";
import select from "../../../engine/control/select";
import Unit from "../../../engine/Unit";
import FireTrackOverlay from "./FireTrackOverlay";
import FireHindranceOverlay from "./FireHindranceOverlay";
import MapTargetHexSelection from "./MapTargetHexSelection";
import Hex from "../../../engine/Hex";
import RoutTrackOverlay from "./RoutTrackOverlay";
import { stateType } from "../../../engine/control/state/BaseState";
import DeployState from "../../../engine/control/state/DeployState";
import { gamePhaseType } from "../../../engine/support/gamePhase";
import { fireActions, moveActions } from "../../../engine/actions/BaseAction";
import { GameActionFireData, GameActionPath } from "../../../engine/GameAction";
import { ActionAnimationDetails } from "../../../engine/Game";
import FireAction from "../../../engine/actions/FireAction";
import ActionAnimation from "./ActionAnimation";
import MapHexNight from "./MapHexNight";
import { isRandomDrop } from "../../../engine/control/randomDrop";
import { checkTip, TipCode } from "../../../engine/control/tips";
import TipDisplay from "../TipDisplay";

interface MapDisplayProps {
  map: Map;
  scale: number;
  mapScale?: number;
  showCoords?: boolean;
  showStatusCounters?: boolean;
  showLos?: boolean;
  hideCounters?: boolean;
  showTerrain?: boolean;
  preview: boolean;
  guiCollapse?: boolean;
  headerCollapse?: boolean;
  horizontalControls?: boolean;
  replay?: boolean;
  forceUpdate: number;
  hexCallback?: (x: number, y: number) => void;
  counterCallback?: () => void;
  directionCallback?: (d: Direction) => void;
  resetCallback?: () => void;
  clearActionCallback?: () => void;
  updateCallback?: () => void;
  shrinkCallback?: (shrink: boolean) => void;
  checkCancelHideLOS?: number;
  checkCancelTerrain?: number;
  alliedFactions?: string[];
  axisFactions?: string[];
}

export default function MapDisplay({
  map, scale, mapScale, showCoords = false, showStatusCounters = false, showLos = false,
  hideCounters = false, showTerrain = false, preview, guiCollapse = false, replay = false, forceUpdate,
  headerCollapse = false, horizontalControls = false, checkCancelHideLOS, checkCancelTerrain,
  hexCallback = () => {}, counterCallback = () => {}, directionCallback = () => {}, resetCallback = () => {},
  clearActionCallback = () => {}, updateCallback = () => {}, shrinkCallback = () => {},
  alliedFactions, axisFactions
}: MapDisplayProps) {
  const [mouseDown, setMouseDown] = useState<boolean>(false)
  const [mapUpdate, setMapUpdate] = useState(0)

  const [hexDisplay, setHexDisplay] = useState<JSX.Element[]>([])
  const [hexDisplayDetail, setHexDisplayDetail] = useState<JSX.Element[]>([])
  const [hexNightOverlay, setHexNightOverlay] = useState<JSX.Element[]>([])
  const [hexDisplayOverlays, setHexDisplayOverlays] = useState<JSX.Element[]>([])
  const [counterDisplay, setCounterDisplay] = useState<JSX.Element[]>([])
  const [actionCounterDisplay, setActionCounterDisplay] = useState<JSX.Element[]>([])
  const [overlay, setOverlay] = useState<{
    show: boolean, x: number, y: number, counters?: Counter[],
  }>({ show: false, x: -1, y: -1 })
  const [losOverlay, setLosOverlay] = useState<JSX.Element | undefined>()
  const [counterLosOverlay, setCounterLosOverlay] = useState<JSX.Element[] | undefined>()
  const [counterOverlay, setCounterOverlay] = useState<JSX.Element | undefined>()
  const [gamePhase, setGamePhase] = useState<{ phase: number, player: number }>({ phase: -1, player: -1 })
  const [terrainInfoOverlay, setTerrainInfoOverlay] = useState<JSX.Element | undefined>()
  const [reinforcementsOverlay, setReinforcementsOverlay] = useState<JSX.Element | undefined>()
  const [directionSelectionOverlay, setDirectionSelectionOverlay] = useState<JSX.Element | undefined>()

  const [tipDisplay, setTipDisplay] = useState<JSX.Element | undefined>()

  const [weather, setWeather] = useState<JSX.Element | undefined>()
  const [initiative, setInitiative] = useState<JSX.Element | undefined>()
  const [score, setScore] = useState<JSX.Element | undefined>()
  const [turn, setTurn] = useState<JSX.Element | undefined>()
  const [sniper, setSniper] = useState<JSX.Element | undefined>()
  const [reinforcements, setReinforcements] = useState<JSX.Element | undefined>()
  const [reinforcementTimout, setReinforcementTimeout] = useState<NodeJS.Timeout | undefined>()
  const [showReinforcements, setShowReinforcements] = useState<false | Player>(false)
  const [minimap, setMinimap] = useState<JSX.Element | undefined>()

  const [xOffset, setXOffset] = useState<number>(0)
  const [yOffset, setYOffset] = useState<number>(0)
  const [reinforcementOffset, setReinforcementOffset] = useState<number>(269)

  const [moveTrack, setMoveTrack] = useState<JSX.Element | undefined>()
  const [fireTrack, setFireTrack] = useState<JSX.Element | undefined>()
  const [fireTargets, setFireTargets] = useState<JSX.Element[]>([])
  const [fireHindrance, setFireHindrance] = useState<JSX.Element | undefined>()
  const [routTrack, setRoutTrack] = useState<JSX.Element | undefined>()
  const [actionMenu, setActionMenu] = useState<JSX.Element | undefined>()
  const [actionTooltip, setActionTooltip] = useState<JSX.Element | undefined>()

  const [rotateTransform, setRotateTransform] = useState<string>("")
  const [clipTransform, setClipTransform] = useState<string>("")

  const [notification, setNotification] = useState<JSX.Element | undefined>()
  const [notificationDetails, setNotificationDetails] = useState<{
    error: string, timer: number
  }>({ error: "", timer: 0 })

  const [actionAnimationDetails, setActionAnimationDetails] = useState<
    { timer: number, details: ActionAnimationDetails }[]
  >([])

  const [showAnimations, setShowAnimations] = useState<boolean>(true)

  const user = localStorage.getItem("username")

  useEffect(() => {
    if (localStorage.getItem("noanim") === "true") { setShowAnimations(false) }
  }, [])

  const checkMin = (m?: Map): boolean => {
    if (!m) { return false }
    const turn = m?.game?.turn ?? 0
    const turns = m?.game?.scenario.turns ?? 1
    return turn > 2 && turn < turns - 2
  }

  const minHeight = (h: number, s: number = 1, m?: Map, base: number = 784): number => {
    if (preview || m?.preview) { return (map.rotated ? map.xSize : map.ySize) * s }
    const extra = user === m?.game?.playerOneName || user === m?.game?.playerTwoName || replay ? 0 : 48
    const gc = guiCollapse ? 178 - extra : 0
    const hc = headerCollapse ? 82 : 0
    const hc2 = horizontalControls ? 0 : 56
    const hc3 = replay ? 70 : 0
    const fill = m?.debug ? 16 : 400 - extra - gc - hc - hc2 - hc3
    const available = base + 50 / s - 50
    return h - fill < available * s ? available * s : h - fill
  }

  const minWidth = (w: number, s: number = 1, m?: Map, base: number = 1110) => {
    if (preview || m?.preview) { return (map.rotated ? map.ySize : map.xSize) * s }
    let min = base
    if (m?.game?.alliedSniper || m?.game?.axisSniper) { min += 200 }
    const hc = horizontalControls || replay ? 0 : 69
    let margin = 32
    if (minHeight(window.innerHeight + 0, s, m) > (785 + 50 / s - 50) * s) {
      margin = 16
    }
    return w - margin - hc < min * s ? min * s : w - margin - hc
  }

  const [width, setWidth] = useState<number>(minWidth(window.innerWidth, 1, map))
  const [height, setHeight] = useState<number>(minHeight(window.innerHeight, 1, map))

  const [iShrink, setIShrink] = useState<0 | 1 | 2>(0)
  const [tShrink, setTShrink] = useState<0 | 1 | 2>(0)

  useEffect(() => {
    if (!map.game) { return}
    const turnWidth = (map.game.scenario.turns + 1) * 88 +
      ((map.game?.alliedSniper || map.game?.axisSniper) ? 880 : 800)
    let value: 0 | 1 | 2 = width < minWidth(window.innerWidth, scale, map, turnWidth) ? 1 : 0
    if (width < minWidth(
      window.innerWidth, scale, map, (map.game?.alliedSniper || map.game?.axisSniper) ? 1330 : 1250
    )) { value = 2 }
    setTShrink(value)
    shrinkCallback(window.innerWidth < 1200)
  }, [width, map, map.game, map.game?.playerOneName, map.game?.playerTwoName, scale, mapScale])

  useEffect(() => {
    let shrink: 0 | 1 | 2 = height < minHeight(window.innerHeight, scale, map, 1147) ? 1 : 0
    if (height < minHeight(window.innerHeight, scale, map, 907)) { shrink = 2 }
    setIShrink(shrink)
  }, [height, map, map.game, map.game?.playerOneName, map.game?.playerTwoName, scale, mapScale])

  // IDEK what I'm doing with types here
  const svgRef = useRef<HTMLElement | SVGSVGElement>()

  const setTip = (code: TipCode, high: boolean = false) => {
    if (!checkTip(code)) {
      setTipDisplay(s => {
        if (s) { return s }
        const y = high ? 20 : 90 + yMapOffset
        return (
          <TipDisplay code={code} x={width / 2 - 320} y={y} scale={scale ?? 1}
                      callBack={() => setTipDisplay(undefined)} />
        )
      })
    }
  }

  useEffect(() => {
    updateCallback()
    if (!map.game || map.game.state !== "in_progress" || map.debug || preview) { return }
    if (user === map.game.playerOneName || user === map.game.playerTwoName) {
      setTip("welcome")
    }
    if (user === map.game.playerOneName && map.game.currentPlayer === 1 ||
        user === map.game.playerTwoName && map.game.currentPlayer === 2) {
      if (map.game.phase === gamePhaseType.Deploy) {
        if (map.game.suppressNetwork) { setTip("deploy") }
      } else if (map.game.phase === gamePhaseType.Main) {
        setTip("done deploy", true)
        if (checkTip("done deploy")) { setTip("initiative", true) }
        if (checkTip("initiative") && map.game.lastAction?.undoPossible) {
          setTip("undo", true)
        }
      } else if (map.game.phase === gamePhaseType.PrepRally) {
        setTip("rally phase", true)
      }
    }
    if (map.game.phase !== gamePhase.phase || map.game.currentPlayer !== gamePhase.player) {
      setGamePhase({ phase: map.game.phase, player: map.game.currentPlayer })
      if (map.game.phase !== gamePhaseType.Deploy || map.game.currentUser !== user) {
        if (reinforcementTimout) {
          clearTimeout(reinforcementTimout)
          setReinforcementTimeout(undefined)
        }
        return
      } else {
        const to = setTimeout(() => {
          if (!map.game || map.game.phase !== gamePhaseType.Deploy || map.game.currentUser !== user) {
            return
          }
          setShowReinforcements(map.game.currentPlayer)
        }, 1000)
        setReinforcementTimeout(to)
      }
    }
  }, [map.game?.phase, map.game?.currentPlayer, map.game?.state, tipDisplay])

  useEffect(() => {
    if (!map.game || map.debug || preview) { return }
    if (user !== map.game.playerOneName && map.game.currentPlayer === 1) { return }
    if (user !== map.game.playerTwoName && map.game.currentPlayer === 2) { return }
    if (map.selection && map.selection.hasUnit) {
      const unit = map.selection.unit
      setTip("unit select")
      if (checkTip("unit select") && unit.canCarrySupport && !unit.leader) {
        let checkMove = false
        let checkFire = false
        const loc = map.selection.hex as Coordinate
        for (const c of map.countersAt(loc)) {
          if (!c.hasUnit || unit.isBroken || c.unit.id === unit.id) { continue }
          if (c.unit.canCarrySupport) { checkMove = true }
          if (c.unit.leader) { checkFire = true}
        }
        if (checkFire) { setTip("fire group") }
        if (checkTip("fire group") && checkMove) { setTip("move stack", true) }
        if (checkTip("fire group") && checkTip("move stack") && unit.isNormal) {
          let checkHex = false
          for (const h of map.hexNeighbors(loc)) {
            if (h) {
              for (const c of map.countersAt(h.coord)) {
                if (c.hasUnit && c.unit.playerNation !== unit.playerNation) {
                  checkHex = true
                }
              }
            }
          }
          if (checkHex) { setTip("next to opponent") }
        }
        // find neighbors and normal status
      }
      if (checkTip("unit select")) {
        if (unit.isBroken && unit.canCarrySupport) {
          setTip("broken unit", true)
        } else if (unit.isTired) {
          setTip("tired unit", true)
        } else if (unit.isExhausted) {
          setTip("exhausted unit", true)
        } else if (unit.isActivated) {
          setTip("activated unit", true)
        }
      }
    } else if (map.game.gameState?.type === "deploy") {
      const state = map.game.deployState
      if (!state.counter.counter.isFeature) {
        const unit = state.counter.counter as Unit
        if (unit.uncrewedSW || unit.crewed) {
          setTip("mg deploy")
        } else {
          setTip("unit select")
        }
      }
    } else if (map.game.gameState?.type === "init") {
      setTip("initiative roll", true)
    } else if (map.game.gameState?.type === "reaction") {
      setTip("reaction fire", true)
    }
    if (map.game.gameState?.type === "morale") {
      setTip("morale check", true)
    } else if (map.game.gameState?.type === "short_move") {
      setTip("short move", true)
    } else if (map.game.gameState?.type === "move") {
      if (map.game.moveState.selection[0].counter.unit.type === unitType.Squad &&
          map.game.moveState.selection[0].counter.unit.smokeCapable) {
        setTip("move with smoke", true)
      } else if (map.game.moveState.selection[0].counter.unit.isVehicle) {
        setTip("vehicle select")
        if (checkTip("vehicle select") && map.game.moveState.path.length > 1 &&
            map.game.moveState.selection[0].counter.unit.turreted) {
          setTip("turret", true)
        }
      }
    } else if (map.game.gameState?.type === "routall") {
      setTip("rout all", true)
    }
    if (map.game.gameState?.type === "fire" && map.game.fireState.targetSelection.length > 0) {
      setTip("fire info")
    }
  }, [
    map.game?.gameState, map.game?.moveState?.path?.length, map.selection,
    map.targetSelection, tipDisplay
  ])

  useEffect(() => {
    if (!map.game) { return }
    const timer = notificationDetails.timer
    if (timer < 1) {
      if (map.game.messageQueue.length > 0) {
        setNotificationDetails({ error: map.game.getMessage() as string, timer: 200 })
      } else {
        setNotification(undefined)
      }
      return
    }
    const alpha = timer < 70 ? timer / 70 : 1
    const error = notificationDetails.error
    const fontSize = 24
    const height = fontSize * 1.5
    const twidth = error.length * fontSize * 0.6 + fontSize
    const x = 75
    const y = 50 + map.yStatusSize + 50 / scale - 50
    setNotification(
      <g className={"tracking-md-n"} >
        <path d={roundedRectangle(x, y, twidth, height)} style={{ fill: `rgba(221,221,221,${alpha})` }}/>
        <text x={x + 12} y={y + fontSize*1.05} fontSize={fontSize} fontFamily="'Courier Prime', monospace"
                  textAnchor="start" style={{ fill: `rgba(0,0,0,${alpha})` }}>{error}</text>
      </g>
    )
    setTimeout(() => setNotificationDetails(s => { return { error: s.error, timer: s.timer - 6 } }), 50)
  }, [notificationDetails])

  useEffect(() => {
    if (!map.game || map.game.messageQueue.length < 1) { return }
    if (notificationDetails.timer < 1) {
      setNotificationDetails({ error: map.game.getMessage() as string, timer: 200 })
    }
  }, [map.game?.messageQueue.length])

  const animations = (): JSX.Element[] => {
    return actionAnimationDetails.map((a, i) =>
      <ActionAnimation key={i} map={map} timer={a.timer} details={a.details}
                       animate={showAnimations} />
    )
  }

  const animate = (index: number) => {
    const interval = showAnimations ? 50 : 500
    setTimeout(() => {
      setActionAnimationDetails(s => {
        const record = s[index]
        if (!record) { return s }
        if (record.timer <= 0 || (!showAnimations && record.timer <= 1000)) {
          delete s[index]
        } else {
          s[index] = { timer: record.timer - interval, details: record.details }
          animate(index)
        }
        return s
      })
      setMapUpdate(s => s + 1)
    }, interval)
  }

  useEffect(() => {
    if (!map.game) { return }
    if (map.game.animationQueue.length > 0) {
      const animation = map.game.animationQueue.pop() as ActionAnimationDetails
      setActionAnimationDetails(s => {
        s[animation.index] = { timer: 2000, details: animation }
        return s
      })
      animate(animation.index)
    }
  }, [map.game?.animationQueue.length])

  useEffect(() => {
    const handleResize = () => {
      setWidth(minWidth(window.innerWidth, scale, map))
      setHeight(minHeight(window.innerHeight, scale, map))
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [
    scale, map, guiCollapse, headerCollapse, horizontalControls, map.game?.playerOneName,
    map.game?.playerTwoName,
  ])

  useEffect(() => {
    setWidth(minWidth(window.innerWidth, scale, map))
    setHeight(minHeight(window.innerHeight, scale, map))
  }, [
    scale, map, guiCollapse, headerCollapse, horizontalControls, map.game?.playerOneName,
    map.game?.playerTwoName,
  ])

  const minimapCallback = (event: React.MouseEvent, calculated: {
    mapSize: Coordinate, scale: number
  }) => {
    const element = event.target as SVGPathElement
    const rect = element.getBoundingClientRect()
    const x = event.clientX - rect.x;
    const y = event.clientY - rect.y;

    const maxX = map.rotated ? map.ySize : map.previewXSize
    const maxY = map.rotated ? map.previewXSize : map.ySize
    let xScale = (width - 200 * scale) / maxX / scale / (mapScale ?? 1)
    let yScale = (height + 50 - 50 / scale - yMapOffset * scale) / maxY / scale / (mapScale ?? 1)
    if (xScale > 1) { xScale = 1}
    if (yScale > 1) { yScale = 1}

    let xNotMap = (1 - calculated.mapSize.x / rect.width) + xScale
    if (xNotMap > 0.999) { xNotMap = 0.999 }
    let xRelative = (x / rect.width - xNotMap/2) / (1 - xNotMap) 
    if (xRelative < 0) { xRelative = 0 }
    if (xRelative > 1) { xRelative = 1}
    let yNotMap = (1 - calculated.mapSize.y / rect.height) + yScale
    if (yNotMap > 0.999) { yNotMap = 0.999 }
    let yRelative = (y / rect.height - yNotMap/2) / (1 - yNotMap)
    if (yRelative < 0) { yRelative = 0 }
    if (yRelative > 1) { yRelative = 1}
    
    setXOffset(xRelative * (1 - xScale))
    setYOffset(yRelative * (1 - yScale))
  }

  const dragCallback = (event: React.MouseEvent) => {
    const x = -event.movementX
    const y = -event.movementY

    setXOffset(o => {
      let xNew = x / scale / (mapScale ?? 1) / map.previewXSize + o
      if (xNew < 0) { xNew = 0 }
      if (xNew > 0.999) { xNew = 0.999 }
      return xNew
    })
    setYOffset(o => {
      let yNew = y / scale / (mapScale ?? 1) / map.ySize + o
      if (yNew < 0) { yNew = 0 }
      if (yNew > 0.999) { yNew = 0.999 }
      return yNew
    })
  }

  useEffect(() => {
    if (map.preview || preview) { return }

    const maxX = map.rotated ? map.ySize : map.previewXSize
    const maxY = map.rotated ? map.previewXSize : map.ySize
    let xScale = (width - 200 * scale) / maxX / scale / (mapScale ?? 1)
    let yScale = (height + 50 - 50 / scale - yMapOffset * scale) / maxY / scale / (mapScale ?? 1)
    if (xScale > 1) { xScale = 1}
    if (yScale > 1) { yScale = 1}
    if (xOffset > 1 - xScale) { setXOffset(1 - xScale) }
    if (yOffset > 1 - yScale) { setYOffset(1 - yScale) }
    const scaleWidth = width / scale
    const scaleHeight = height / scale
    setMinimap(
      <MiniMap map={map} xx={2} yy={5} maxX={scaleWidth} maxY={scaleHeight}
                scale={scale} mapScale={mapScale ?? 1} svgRef={svgRef as React.MutableRefObject<HTMLElement>}
                xScale={xScale} yScale={yScale}
                xOffset={xOffset} yOffset={yOffset} callback={minimapCallback}
                widthCallback={setReinforcementOffset} />
    )
  }, [map, map.rotated, mapScale, width, height, scale, xOffset, yOffset, map.game?.lastAction])

  useEffect(() => {
    if (!checkCancelHideLOS) { return }
    if (map.debug) { return }
    if (showLos) {
      if (map.game?.gameState) {
        map.game.cancelAction()
        clearActionCallback()
      }
      setReinforcementsOverlay(undefined)
    }
  }, [checkCancelHideLOS])

  useEffect(() => {
    if (!checkCancelTerrain) { return }
    if (!map.game) { return }
    map.game.cancelAction()
    clearActionCallback()
    setReinforcementsOverlay(undefined)
  }, [checkCancelTerrain])

  // (semi-)static elements
  useEffect(() => {
    const hexLoader: JSX.Element[] = []
    const detailLoader: JSX.Element[] = []
    const nightLoader: JSX.Element[] = []
    map.showCoords = showCoords
    map.showAllCounters = showStatusCounters
    map.hideCounters = hideCounters
    const scaleWidth = width / scale
    const scaleHeight = height / scale
    const st = showTerrain
    const sc = scale
    map.mapHexes.forEach((row, y) => {
      row.forEach((hex, x) => {
        hexLoader.push(<MapHex key={`${x}-${y}`} hex={hex} />)
        detailLoader.push(<MapHexDetail key={`${x}-${y}-d`} hex={hex} maxX={scaleWidth} maxY={scaleHeight}
                                        selectCallback={(hx, hy) => hexSelection(hx, hy)} showTerrain={st}
                                        terrainCallback={st ? a => setTerrainInfoOverlay(a) :
                                          () => setTerrainInfoOverlay(undefined) }
                                        svgRef={svgRef as React.MutableRefObject<HTMLElement>}
                                        scale={sc} alliedFactions={alliedFactions}
                                        axisFactions={axisFactions} />)
        if (map.night) {
          nightLoader.push(
            <MapHexNight key={`${x}-${y}-n`} hex={hex} maxX={scaleWidth} maxY={scaleHeight} scale={sc}
                        showTerrain={st} terrainCallback={st ?
                          setTerrainInfoOverlay : () => setTerrainInfoOverlay(undefined) }
                        svgRef={svgRef as React.MutableRefObject<HTMLElement>} />
          )
        }
      })
    })
    setHexDisplay(hexLoader)
    setHexDisplayDetail(detailLoader)
    setHexNightOverlay(nightLoader)
  }, [
    map, map.rotated, showTerrain, showCoords, scale,
    map.game?.playerOneScore, map.game?.playerTwoScore
  ])

  // dynamic elements
  useEffect(() => {
    const overlayLoader: JSX.Element[] = []
    map.showCoords = showCoords
    map.showAllCounters = showStatusCounters
    map.hideCounters = hideCounters
    let firingSmoke = false
    const scaleWidth = width / scale
    const scaleHeight = height / scale
    if (map.game?.gameState?.type === stateType.Fire && map.game.fireState.smoke) { firingSmoke = true }
    if (map.game?.gameState?.type === stateType.Move && map.game.moveState.smoke) { firingSmoke = true }
    map.mapHexes.forEach((row, y) => {
      row.forEach((hex, x) => {
        const state = map.game?.gameState
        if (state && map.game?.currentUser === user) {
          const shaded = state.openHex(x, y)
          overlayLoader.push(<MapHexOverlay key={`${x}-${y}-o`} hex={hex}
                                            selectCallback={hexSelection} shaded={shaded}
                                            firingSmoke={firingSmoke} />)
        }
      })
    })
    setHexDisplayOverlays(overlayLoader)
    const action = map.game?.lastSignificantAction
    if (map.game?.gameState?.type === stateType.Fire) {
      const hexes: JSX.Element[] = []
      for (const c of map.game.fireState.targetHexes) {
        if (c.x >= map.width || c.y >= map.height || c.x < 0 || c.y < 0) { continue }
        const target = map.units[c.y][c.x].length < 1
        const hex = map.hexAt(c) as Hex
        hexes.push(
          <MapTargetHexSelection key={`${c.y}-${c.x}`} hex={hex} target={target} active={true}
                                 offboard={map.game.gameState.selection[0].counter.unit.offBoard} />
        )
      }
      setFireTargets(hexes)
    } else if (action && fireActions.includes(action.type) &&
           (map.game?.gameState === undefined || map.game.gameState.type === "reaction" ||
            map.game.gameState.type === "fire_start" || map.game.gameState.type === "init" ||
            map.game.gameState.type === "morale" ||
            map.game.gameState.type === "pass" || (map.game.gameState?.type === "fire" &&
            map.game.fireState.targetSelection.length < 1 && map.game.fireState.reaction))) {
      const hexes: JSX.Element[] = []
      const fireAction = action as FireAction
      const coords: Coordinate[] = []
      for (const t of (fireAction.target.length < 1 ? fireAction.fireHex.start : fireAction.target)) {
        let found = false
        for (const c of coords) {
          if (c.x === t.x && c.y === t.y) { found = true; break }
        }
        if (!found) { coords.push(new Coordinate(t.x, t.y))}
      }
      const fire = action.data.fire_data as GameActionFireData
      for (const t of fire.final) {
        let found = false
        for (const c of coords) {
          if (c.x === t.x && c.y === t.y) { found = true; break }
        }
        if (!found) { coords.push(new Coordinate(t.x, t.y))}
      }
      for (const c of coords) {
        if (c.x >= map.width || c.y >= map.height || c.x < 0 || c.y < 0) { continue }
        const target = map.units[c.y][c.x].length < 1
        const hex = map.hexAt(new Coordinate(c.x, c.y)) as Hex
        const origin = map.game?.findUnitById(fireAction.origin[0].id) as Unit
        let ob = false
        if (origin && origin.offBoard) { ob = true }
        if (!origin && map.game?.replayOffboard.includes(fireAction.origin[0].id)) {
          ob = true
        }
        hexes.push(
          <MapTargetHexSelection key={`${c.y}-${c.x}`} hex={hex} target={target} active={false}
                                 offboard={ob} />
        )
      }
      setFireTargets(hexes)
    } else {
      setFireTargets([])
    }
    if (map.rotated) {
      setCounterDisplay(map.counters.sort((a, b) => {
        if (a.hex?.x === b.hex?.x && a.hex?.y === b.hex?.y) { return a.stackingIndex - b.stackingIndex }
        if (a.hex?.y === b.hex?.y) { return (b.hex?.x ?? 0) - (a.hex?.x ?? 0) }
        return (b.hex?.y ?? 0) - (a.hex?.y ?? 0)
      }).map((counter, i) => {
        if (counter.hasUnit && map.game) {
          counter.unit.setInterfacePlayer(user, map.game)
        }
        return <MapCounter key={i} counter={counter} ovCallback={setOverlay} firingSmoke={firingSmoke} />
      }))
    } else {
      setCounterDisplay(map.counters.map((counter, i) => {
        if (counter.hasUnit && map.game) {
          counter.unit.setInterfacePlayer(user, map.game)
        }
        return <MapCounter key={i} counter={counter} ovCallback={setOverlay} firingSmoke={firingSmoke} />
      }))
    }
    if (map.game?.gameState) {
      setActionCounterDisplay(map.game.gameState.activeCounters.map((counter, i) => {
        if (counter.hasUnit && map.game) {
          counter.unit.setInterfacePlayer(user, map.game)
        }
        return <MapCounter key={i} counter={counter} ovCallback={setOverlay} firingSmoke={firingSmoke} />
      }))
    } else {
      setActionCounterDisplay([])
    }
    setWeather(() =>
      map.preview || preview ? undefined :
        <WeatherDisplay preview={false} map={map} hideCounters={hideCounters}
                        xx={scaleWidth - 192} yy={52 + 50 / scale - 50}
                        ovCallback={setOverlay} />
    )
    setScore(() =>
      map.preview || preview ? undefined :
        <ScoreDisplay map={map} xx={scaleWidth - 192} yy={330 + 50 / scale - 50}
                      maxX={scaleWidth} maxY={scaleHeight} scale={scale} />
    )
    setInitiative(() =>
      map.preview || preview ? undefined :
        <InitiativeDisplay map={map} ovCallback={setOverlay} hideCounters={hideCounters}
                           small={iShrink} xx={scaleWidth - 192} yy={392 + 50 / scale - 50} />
    )
    let xx = scaleWidth - 677 - (checkMin(map) ? 15 : 0) + (tShrink === 2 ? 240 : 0)
    if (map.game && tShrink === 0) { xx = scaleWidth - map.game?.scenario.turns*88 - 316 }
    setTurn(() =>
      map.preview || preview ? undefined :
        <TurnDisplay xx={xx} small={tShrink}
                     yy={52 + 50 / scale - 50} hideCounters={hideCounters} map={map}
                     ovCallback={setOverlay}/>
    )
    setSniper(() => {
      let xx = scaleWidth - 959 - (checkMin(map) ? 15 : 0) + (tShrink === 2 ? 240 : 0)
      if (map.game && tShrink === 0) { xx = scaleWidth - map.game?.scenario.turns*88 - 598 }
      return map.preview || preview || (!map.game?.alliedSniper && !map.game?.axisSniper) ?
        undefined :
        <SniperDisplay xx={xx} yy={52 + 50 / scale - 50}
                       hideCounters={hideCounters} map={map} ovCallback={setOverlay}/>
    })
    if (!replay) {
      setReinforcements(() =>
        map.preview || preview ? undefined :
          <Reinforcements map={map} xx={reinforcementOffset} yy={52 + 50 / scale - 50}
                          maxX={scaleWidth} maxY={scaleHeight} scale={scale}
                          svgRef={svgRef as React.MutableRefObject<HTMLElement>}
                          callback={displayReinforcements} update={{key: true}}/>
      )
    }
    if (map.game?.closeReinforcementPanel) {
      setReinforcementsOverlay(undefined)
      map.game.closeReinforcementPanel = false
    } else if (map.game?.gameState?.type === stateType.Deploy &&
               reinforcementsOverlay === undefined && map.game.currentUser === user) {
      displayReinforcements(map.game.currentPlayer)
    } else if (map.game?.gameState?.type === stateType.Deploy &&
               reinforcementsOverlay === undefined) {
      map.game.clearGameState()
    } else if (!preview) {
      setReinforcementsOverlay(rp => {
        if (!rp) { return undefined }
        const xx = rp.props.xx
        const yy = rp.props.yy
        const player = rp.props.player
        return makeReinfocementPanel(xx, yy, player)
      })
    }
    if (map.game?.openOverlay !== undefined && !preview) {
      setTimeout(() => {
        if (map.game?.openOverlay === undefined) { return }
        setOverlay({
          show: true, x: map.game.openOverlay.coord.x, y: map.game.openOverlay.coord.y,
        })
        map.game.openOverlay = undefined
      }, 500);
    }
    if (map.game?.closeOverlay) {
      setOverlay({ show: false, x: -1, y: -1 })
      setCounterOverlay(undefined)
      map.game.closeOverlay = false
    }
  }, [
    map, map.rotated, showCoords, showStatusCounters, hideCounters, mapUpdate, showTerrain,
    map.currentWeather, map.baseWeather, map.precip, map.precipChance,
    map.windSpeed, map.windDirection, map.windVariable, width, height, scale,
    map.game?.currentPlayer, map.game?.lastActionIndex, map.game?.lastAction?.undone,
    map.game?.initiative, map.game?.currentPlayer, map.game?.turn, iShrink, tShrink,
    map.game?.playerOneScore, map.game?.playerTwoScore, forceUpdate,
    map.game?.closeReinforcementPanel, map.game?.gameState?.type, reinforcementOffset,
  ])

  useEffect(() => {
    if (overlay.x < 0) { return }
    if (!overlay.show) {
      setLosOverlay(undefined)
      setCounterLosOverlay(undefined)
      setCounterOverlay(undefined)
      return
    }
    const scaleWidth = width / scale
    const scaleHeight = height / scale
    let firingSmoke = false
    if (map.game?.gameState?.type === stateType.Fire && map.game.fireState.smoke) { firingSmoke = true }
    if (map.game?.gameState?.type === stateType.Move && map.game.moveState.smoke) { firingSmoke = true }
    const xShift = (map.previewXSize ?? 1) * xOffset
    const yShift = (map.ySize ?? 1) * yOffset - 50 / scale + 50
    if (showLos && !overlay.counters && !map.game?.gameState?.showOverlays) {
      const counters = map.countersAt(new Coordinate(overlay.x, overlay.y)).filter(c => !c.hasFeature)
      if (counters.length < 1) { return }
      if (map.debugLos) { // debugging only, never set in actual games
        setLosOverlay(
          <MapLosDebugOverlay xx={overlay.x} yy={overlay.y} map={map} setOverlay={setOverlay} />
        )
      } else {
        setLosOverlay(
          <MapLosOverlay xx={overlay.x} yy={overlay.y} map={map} setOverlay={setOverlay} />
        )
        setCounterLosOverlay(map.countersAt(new Coordinate(overlay.x, overlay.y)).map((c, i) => {
          if (c.hasUnit && map.game) {
            c.unit.setInterfacePlayer(user, map.game)
          }
          return <MapCounter key={i} counter={c} ovCallback={() => {}} onClick={() => {
                             map.game?.addMessage("switch off line-of-sight overlay to select counters")
                               updateCallback()
                             }} firingSmoke={firingSmoke} />
          }))
      }
    } else if (!overlay.counters) {
      const reshift = map.rotated ? map.previewXSize / map.ySize : 1
      setCounterOverlay(
        <MapCounterOverlay xx={overlay.x} yy={overlay.y} map={map} setOverlay={setOverlay}
                           selectionCallback={unitSelection} updateCallback={
                              () => { counterCallback(); updateCallback() }}
                           maxX={scaleWidth} maxY={scaleHeight}
                           shiftX={xShift / reshift} shiftY={yShift * reshift} mapScale={mapScale ?? 1}
                           scale={scale} svgRef={svgRef as React.MutableRefObject<HTMLElement>}
                           mapUpdate={mapUpdate} firingSmoke={firingSmoke} />
      )
    } else if (!showLos || map.game?.gameState?.showOverlays) {
      setCounterOverlay(
        <MapCounterOverlay counters={overlay.counters} map={map} setOverlay={setOverlay}
                           selectionCallback={unitSelection} updateCallback={
                              () => { counterCallback(); updateCallback() }}
                           maxX={scaleWidth} maxY={scaleHeight}
                           shiftX={xShift} shiftY={yShift} mapScale={mapScale ?? 1} scale={scale}
                           svgRef={svgRef as React.MutableRefObject<HTMLElement>}
                           mapUpdate={mapUpdate} firingSmoke={firingSmoke} />
      )
    }
  }, [overlay.show, overlay.x, overlay.y, overlay.counters, map.debugLos, mapUpdate])

  useEffect(() => {
    setOverlay({ show: false, x: -1, y: -1 })
  }, [showLos])

  useEffect(() => {
    const action = map.game?.lastSignificantAction
    if (map.game?.gameState?.type === stateType.Move || map.game?.gameState?.type === stateType.Assault ||
      map.game?.gameState?.type === stateType.FireDisplace || moveActions.includes(action?.type ?? "")) {
      setMoveTrack(<MoveTrackOverlay map={map} scale={scale} mapScale={mapScale ?? 1}
                                     xOffset={xOffset} yOffset={yOffset} updateCallback={() =>
                                       { counterCallback(); updateCallback() }} selectCallback={hexSelection}
                                     tooltipCallback={(e) => setActionTooltip(e)}
                                     menuCallback={(e) => setActionMenu(e)}
                                     svgRef={svgRef as React.MutableRefObject<HTMLElement>} />)
    } else {
      // TODO: if last sig action was fire, check for displace
      setMoveTrack(undefined)
    }
    if (map.game?.gameState?.type === stateType.Fire || fireActions.includes(action?.type ?? "")) {
      setFireTrack(<FireTrackOverlay map={map} />)
      if (map.game?.gameState?.type === stateType.Fire && map.game.fireState.targetHexes.length > 0) {
        setFireHindrance(<FireHindranceOverlay map={map} />)
      } else {
        setFireHindrance(undefined)
      }
    } else {
      setFireTrack(undefined)
      setFireHindrance(undefined)
    }
    if (map.game?.gameState?.type === stateType.Rout) {
      setRoutTrack(<RoutTrackOverlay map={map} callback={hexSelection} />)
    } else {
      setRoutTrack(undefined)
    }
  }, [
    map.game?.lastSignificantAction, map.game?.lastActionIndex, mapUpdate, forceUpdate, map.game?.gameState,
    scale, mapScale, xOffset, yOffset, map.rotated,
  ])

  useEffect(() => {
    if (map.game?.gameState?.type === stateType.Move &&
        (map.game.moveState.rotateOpen || map.game.moveState.rotatingTurret)) {
      const lastPath = map.game.moveState.lastPath as GameActionPath
      const coord = new Coordinate(lastPath.x, lastPath.y)
      setDirectionSelectionOverlay(
        <DirectionSelector hex={map.hexAt(coord)} selectCallback={directionSelection} />
      )
    } else if (map.game?.gameState?.type === stateType.Assault && map.game.assaultState.rotateOpen) {
      const lastPath = map.game.assaultState.lastPath as GameActionPath
      const coord = new Coordinate(lastPath.x, lastPath.y)
      setDirectionSelectionOverlay(
        <DirectionSelector hex={map.hexAt(coord)} selectCallback={directionSelection} />
      )
    } else if (map.game?.gameState?.type === stateType.Fire && map.game.fireState.rotateOpen) {
      const lastPath = map.game.fireState.lastPath as GameActionPath
      const coord = new Coordinate(lastPath.x, lastPath.y)
      setDirectionSelectionOverlay(
        <DirectionSelector hex={map.hexAt(coord)} selectCallback={directionSelection} />
      )
    } else if (map.game?.gameState?.type === stateType.Deploy) {
      if (map.game.deployState.needsDirection) {
        const loc = map.game.deployState.location as Coordinate
        setDirectionSelectionOverlay(<DirectionSelector hex={map.hexAt(loc)}
                                                        selectCallback={directionSelection} />)
      } else {
        setDirectionSelectionOverlay(undefined)
      }
    } else {
      setDirectionSelectionOverlay(undefined)
    }
  }, [
    map.game?.gameState, mapUpdate, forceUpdate, map.game?.deployState?.needsDirection,
  ])

  const hexSelection = (x: number, y: number) => {
    if (replay) { return }
    if (hexCallback) {
      let doCallback = true
      if (map.game?.gameState?.type === stateType.Deploy) {
        const counter = map.game.availableReinforcements(map.game.currentPlayer)[
          map.game.turn][map.game.deployState.key]
        if (counter.counter.rotates && !map.game.deployState.needsDirection) {
          map.game.deployState.needsDirection = true
          map.game.deployState.toHex(x, y)
          const list = map.units[y][x]
          const last = list[list.length - 1] as Unit
          if (last && last.canTow && !counter.counter.isFeature && (counter.counter as Unit).towSize) {
            directionCallback(normalDir(last.facing + 3))
            doCallback = false
          }
        }
      } else if (map.game?.gameState?.type === stateType.Move) {
        map.game.moveState.move(x, y)
      } else if (map.game?.gameState?.type === stateType.Assault) {
        map.game.assaultState.move(x, y)
      } else if (map.game?.gameState?.type === stateType.Fire) {
        map.game.fireState.toHex(x, y)
      } else if (map.game?.gameState?.type === stateType.Rout) {
        map.game.routState.finishXY(x, y)
      } else if (map.game?.gameState?.type === stateType.FireDisplace) {
        map.game.fireDisplaceState.move(x, y)
      }
      setMapUpdate(s => s + 1)
      if (doCallback) { hexCallback(x, y) }
    }
  }

  const handleSelect = (refresh?: boolean) => {
    if (replay) { return }
    if (refresh) { setMapUpdate(s => s + 1) }
    counterCallback()
  }

  const unitSelection = (selection: CounterSelectionTarget) => {
    if (replay) { return }
    if (map.game?.currentUser !== user) { return }
    if (selection.target.type === "map") {
      select(map, selection, handleSelect)
    } else if (selection.target.type === "reinforcement" && map.game) {
      if (map.game.phase !== gamePhaseType.Deploy) { return }
      if (isRandomDrop(map.game)) { return }
      if (selection.target.turn === 99) { return }
      if (map.game.gameState?.type === stateType.Deploy &&
          map.game.deployState.key !== selection.target.key) {
        map.game.deployState.needsDirection = false
      }
      const counter = map.game.currentPlayer === 1 ?
        map.game.scenario.alliedReinforcements[selection.target.turn][selection.target.key] :
        map.game.scenario.axisReinforcements[selection.target.turn][selection.target.key]
      if (counter.used === counter.x) { return }
      const state = map.game.deployState
      if (state && state.key === selection.target.key) {
        map.game.clearGameState()
        counterCallback()
      } else {
        map.game.setGameState(new DeployState(map.game, selection.target.turn, selection.target.key))
        counterCallback()
      }
      map.clearAllSelections()
      const player = selection.target.player
      const x = reinforcementsOverlay?.props.xx
      const y = reinforcementsOverlay?.props.yy
      setReinforcementsOverlay(makeReinfocementPanel(x, y, player))
    }
    setMapUpdate(s => s + 1)
  }

  const directionSelection = (d: Direction) => {
    directionCallback(d)
    if (map.game?.gameState?.type === stateType.Deploy || map.game?.gameState?.type === stateType.Fire ||
        map.game?.gameState?.type === stateType.Move || map.game?.gameState?.type === stateType.Assault) {
      setMapUpdate(s => s+1)
    }
  }

  const makeReinfocementPanel = (x: number, y: number, player: Player) => {
    if (preview) { return undefined }
    return (
      <ReinforcementPanel map={map} xx={x} yy={y} player={player} scale={scale ?? 1}
                          closeCallback={() => {
                            setReinforcementsOverlay(undefined)
                            if (map.game && map.game.gameState?.type === stateType.Deploy) {
                              map.game.clearGameState()
                            }
                            updateCallback()
                            counterCallback()
                          }}
                          ovCallback={setOverlay} forceUpdate={mapUpdate} />
    )
  }

  const displayReinforcements = (player: Player) => {
    if (replay) { return }
    resetCallback()
    setReinforcementsOverlay(rp => {
      if (!rp || rp.props.player !== player) {
        const xx = reinforcementOffset + (player === 1 ? 0 : 90)
        const yy = 52 + 50 / scale - 50
        return makeReinfocementPanel(xx, yy, player)
      } else {
        return undefined
      }
    })
  }

  useEffect(() => {
    if (!showReinforcements) { return }
    displayReinforcements(showReinforcements)
  }, [showReinforcements])

  useEffect(() => {
    if (map.rotated) {
      setRotateTransform(`rotate(-90 0 0) translate(-${map.previewXSize} 0)`)
      setClipTransform(`translate(${map.previewXSize} 0) rotate(90 0 0)`)
    } else {
      setRotateTransform("")
      setClipTransform("")
    }
    counterCallback()
  }, [map.rotated])

  const mapDisplay = () => {
    if (map.preview || preview) {
      return (
        <g className={"tracking-md-pv"} transform={rotateTransform}>
          {hexDisplay}
          {hexDisplayDetail}
          { map.night ? hexNightOverlay : "" }
          {counterDisplay}
        </g>
      )
    } else {
      let mWidth = width / scale - 202
      let mHeight = height / scale - yMapOffset - 50 / scale + 50
      if (map) {
        const xMax = map.rotated ? map.ySize : map.previewXSize
        const yMax = map.rotated ? map.previewXSize : map.ySize
        if (mWidth > xMax) { mWidth = xMax }
        if (mHeight > yMax) { mHeight = yMax }
      }
      const xShift = ((map.rotated ? map.ySize : map.previewXSize) ?? 1) * xOffset
      const yShift = ((map.rotated ? map.previewXSize : map.ySize) ?? 1) * yOffset
      return (
        <svg x={0} y={yMapOffset + 50 / scale - 50} width={mWidth} height={mHeight}
             viewBox={`${xShift} ${yShift} ${mWidth / (mapScale ?? 1)} ${mHeight / (mapScale ?? 1)}`}
             onMouseDown={() => setMouseDown(true)}
             onMouseUp={() => setMouseDown(false)}
             onMouseLeave={() => setMouseDown(false)}
             onMouseMove={(event) => {
               if (mouseDown && event.buttons === 1) { dragCallback(event) }
             }}>
          <defs>
            <clipPath id="map-clip">
              <path id="map-clip" transform={clipTransform} d={
                roundedRectangle(
                  xShift, yShift, mWidth / (mapScale ?? 1), mHeight / (mapScale ?? 1), 10 / (mapScale ?? 1)
                )
              } />
            </clipPath>
          </defs>
          <g className={"tracking-md-cp"} clipPath="url(#map-clip" transform={rotateTransform}>
            {hexDisplay}
            {hexDisplayDetail}
            { map.night ? hexNightOverlay : "" }
            {fireTargets}
            {fireTrack}
            {counterDisplay}
            { map.game?.gameState?.showOverlays ? hexDisplayOverlays : "" }
            { map.game?.gameState?.showOverlays ? "" : losOverlay }
            { map.game?.gameState?.showOverlays ? "" : counterLosOverlay }
            { map.game?.gameState?.showOverlays && !hideCounters ? actionCounterDisplay : "" }
            {moveTrack}
            {routTrack}
            {fireHindrance}
            {directionSelectionOverlay}
            {animations()}
          </g>
        </svg>
      )
    }
  }

  const background = () => {
    if (map.preview || preview) {
      return <g className={"tracking-md-bg0"}></g>
    }
    const x = 0
    const y = 110 + 50/scale
    const bWidth = width/scale - 202
    const bHeight = height/scale - 110 - 50/scale
    return (
      <g className={"tracking-md-bg"}>
        <path d={roundedRectangle(x, y, bWidth, bHeight, 10)}
              style={{ fill: map.mapBackgroundColor }} />
        { map.baseTerrain === baseTerrainType.Grass ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-grass-bg)" }} /> : "" }
        { map.baseTerrain === baseTerrainType.Arid ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-arid-bg)" }} /> : "" }
        { map.baseTerrain === baseTerrainType.Urban ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-urban-bg)" }} /> : "" }
        { [baseTerrainType.Desert, baseTerrainType.Beach].includes(map.baseTerrain) ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-desert-bg)" }} /> : "" }
        { map.baseTerrain === baseTerrainType.Snow ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-snow-bg)" }} /> : "" }
        { map.baseTerrain === baseTerrainType.Mud ?
            <path opacity={0.25} d={roundedRectangle(x, y, bWidth, bHeight, 10)}
                  style={{ fill: "url(#camo-mud-bg)" }} /> : "" }
      </g>
    )
  }

  return (
    <svg ref={svgRef as React.LegacyRef<SVGSVGElement>}
         className="map-svg" width={width} height={height}
         viewBox={`0 0 ${width / scale} ${height / scale}`}>
      <MapHexPatterns map={map} rotated={map.rotated} />
      {background()}
      {mapDisplay()}
      {weather}
      {initiative}
      {score}
      {turn}
      {sniper}
      {reinforcements}
      {minimap}
      {reinforcementsOverlay}
      {counterOverlay}
      {terrainInfoOverlay}
      {actionTooltip}
      {notification}
      {actionMenu}
      {tipDisplay}
    </svg>
  )
}
