import React from "react";
import Hex from "../../../engine/Hex";
import { Coordinate, streamType, terrainType } from "../../../utilities/commonTypes";
import {
  bridgeStyle, escapeLayout, hexEdgeCoreStyle, hexEdgeDecorationStyle, hexEdgePath, railroadBedStyle, railroadBridgeStyle,
  railroadPath, railroadtieStyle, railroadTrackStyle, riverPath, riverStyle, roadEdgeStyle, roadOutlineStyle,
  roadPath, roadRotate, roadStyle, sewerLayout, victoryLayout
} from "../../../engine/support/hexLayout";
import { hexHelpLayout } from "../../../engine/support/help";
import { HelpOverlay } from "./HelpOverlay";
import { clearColor } from "../../../utilities/graphics";

interface MapHexDetailProps {
  hex: Hex;
  maxX: number;
  maxY: number;
  selectCallback: (x: number, y: number) => void,
  showTerrain: boolean;
  terrainCallback: (a: JSX.Element | undefined) => void;
  svgRef: React.MutableRefObject<HTMLElement>;
  scale: number;
  alliedFactions?: string[];
  axisFactions?: string[];
}

export default function MapHexDetail({
  hex, maxX, maxY, selectCallback, showTerrain, terrainCallback, svgRef, scale,
  alliedFactions, axisFactions,
}: MapHexDetailProps) {
  const river = () => {
    if (!hex.iRiver) { return "" }
    const path = riverPath(hex)
    return <path d={path} style={riverStyle(hex, hex.riverDirections?.length ?? 0) as object} />
  }

  const road = () => {
    if (!hex.road) { return "" }
    const path = roadPath(hex)
    const bridge = (hex.river && hex.riverType !== streamType.Trench) ||
      [terrainType.Water, terrainType.Shallow].includes(hex.baseTerrain)
    return (
      <g className={"tracking-mhd-rd"}>
        <path d={path} style={roadOutlineStyle(hex) as object} transform={roadRotate(hex)} />
        { bridge ? <path d={path} style={bridgeStyle(hex) as object} transform={roadRotate(hex)} /> : "" }
        <path d={path} style={roadEdgeStyle(hex) as object} transform={roadRotate(hex)} />
        <path d={path} style={roadStyle(hex) as object} transform={roadRotate(hex)} />
      </g>
    )
  }

  const railroadBottom = () => {
    if (!hex.railroad) { return "" }
    const path = railroadPath(hex)
    const bridge = hex.river || hex.baseTerrain === terrainType.Water || hex.baseTerrain == terrainType.Shallow
    return (
      <g className={"tracking-mhd-rr"}>
        { bridge ? <path d={path} style={railroadBridgeStyle() as object} /> :
            <path d={path} style={railroadBedStyle() as object} /> }
        <path d={path} style={railroadtieStyle() as object} />
      </g>
    )
  }

  const railroad = () => {
    if (!hex.railroad) { return "" }
    const path = railroadPath(hex)
    return (
      <g className={"tracking-mhd-rr2"}>
        <path d={path} style={railroadTrackStyle() as object} />
      </g>
    )
  }

  const edge = () => {
    const path = hexEdgePath(hex)
    if (!path) { return "" }
    return (
      <g className={"tracking-mhd-e"}>
        <path d={path} style={hexEdgeCoreStyle(hex) as object} />
        <path d={path} style={hexEdgeDecorationStyle(hex) as object} />
      </g>
    )
  }

  const sewer = () => {
    const layout = sewerLayout(hex)
    if (!layout) { return "" }
    return <path d={layout.path} style={layout.style as object} />
  }

  const victory = () => {
    const layout = victoryLayout(hex)
    if (!layout) { return "" }
    return <circle cx={layout.x} cy={layout.y} r={layout.r} style={layout.style as object}
                   transform={ hex.map.rotated ? `rotate(90, ${layout.x} ${layout.y})` : "" } />
  }

  const escape = () => {
    const layout = escapeLayout(hex, alliedFactions, axisFactions)
    if (!layout) { return "" }
    return <circle opacity="0.5" cx={layout.x} cy={layout.y} r={layout.r}
                   style={layout.style as object}
                   transform={ hex.map.rotated ? `rotate(90, ${layout.x} ${layout.y})` : "" } />
  }

  const outline = (
    <polygon points={hex.hexCoords}
             style={{ strokeWidth: 1, stroke: "rgba(0,0,0,0.16)", fill: clearColor }} />
  )

  const updateTerrainInfo = (e: React.MouseEvent) => {
    if (showTerrain) {
      if (svgRef.current) {
        const x = (e.clientX - svgRef.current.getBoundingClientRect().x + 10) / scale
        const y = (e.clientY - svgRef.current.getBoundingClientRect().y + 10) / scale
        const layout = hexHelpLayout(hex, new Coordinate(x, y), new Coordinate(maxX, maxY), scale)
        terrainCallback(HelpOverlay(layout))
      }
    } else {
      terrainCallback(undefined)
    }
  }

  const interactionOverly = (
    <polygon points={hex.hexCoords} style={{ fill: clearColor }}
             onClick={() => selectCallback(hex.coord.x, hex.coord.y)}
             onContextMenu={e => {
              e.preventDefault()
              selectCallback(hex.coord.x, hex.coord.y)
             }}
             onMouseLeave={() => terrainCallback(undefined)}
             onMouseMove={e => updateTerrainInfo(e)} />
  )

  return (
    <g className={"tracking-mhd-cp"}>
      {river()}
      {railroadBottom()}
      {road()}
      {railroad()}
      {sewer()}
      {outline}
      {edge()}
      {victory()}
      {escape()}
      {interactionOverly}
    </g>
  )
}
