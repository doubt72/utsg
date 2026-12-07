import React, { Dispatch, SetStateAction } from "react";
import { DesignStack, SelectionType, showHex } from "./ScenarioDesigner";
import { BorderType, BuildingShape, BuildingStyle, Direction, Elevation, RoadCenterType, RoadType, StreamType, TerrainType } from "../utilities/commonTypes";
import { alliedCodeToName, axisCodeToName, normalDir } from "../utilities/utilities";

interface DesignerMapTabProps {
  designStack: DesignStack;
  resizeMapCallback: (x: number, y: number) => void;
  selectionType: SelectionType;
  setSelectionType: Dispatch<SetStateAction<SelectionType>>;
}

export default function DesignerMapTab({
  designStack, resizeMapCallback, selectionType, setSelectionType
}: DesignerMapTabProps) {
  const data = designStack.data[designStack.index]
  const metadata = data.metadata

  return (
    <form>
      <div className="flex mb05em">
        <div style={{width: "200px"}}>
          <label className="design-label">map size</label>
          <select name="size" value={selectionType.mapSize} className="form-input"
                  onChange={({ target }) => {
                    const x = Number(target.value.substring(0, 2))
                    const y = Number(target.value.substring(3))
                    resizeMapCallback(x, y)
                  }} >
            <option key={"p2x1"} value={"15x11"}>15x11 (2x1 pages)</option>
            <option key={"p2x2"} value={"15x23"}>15x23 (2x2 pages)</option>
            <option key={"p2x3"} value={"15x36"}>15x36 (2x3 pages)</option>
            <option key={"p3x1"} value={"23x11"}>23x11 (3x1 pages)</option>
            <option key={"p3x2"} value={"23x23"}>23x23 (3x2 pages)</option>
            <option key={"p3x3"} value={"23x36"}>23x36 (3x3 pages)</option>
            <option key={"p4x1"} value={"32x11"}>32x11 (4x1 pages)</option>
            <option key={"p4x2"} value={"32x23"}>32x23 (4x2 pages)</option>
            <option key={"p4x3"} value={"32x36"}>32x36 (4x3 pages)</option>
          </select>
        </div>
      </div>
      <div className={`designer-radio-all${ selectionType.set === "vp" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="vp"
               checked={ selectionType.set === "vp" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "vp" }}
               )} />
        <label className="design-label flex-fill">vps</label>
        <div className="mr1em">
          { alliedCodeToName(data.allies[0]) }: {
            (metadata.map_data.victory_hexes?.filter(vp => vp[2] === 1).length ?? 0) * 10
          }
        </div>
        <div>
          { axisCodeToName(data.axis[0]) }: {
            (metadata.map_data.victory_hexes?.filter(vp => vp[2] === 2).length ?? 0) * 10
          }
        </div>
      </div>
      <div className={`designer-radio-all${ selectionType.set === "esc" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="esc"
               checked={ selectionType.set === "esc" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "esc" }}
               )} />
        <label className="design-label flex-fill">escape hexes</label>
      </div>
      <div className={`designer-radio${ selectionType.set === "terrain" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="terrain"
               checked={ selectionType.set === "terrain" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "terrain" }}
               )} />
        <label className="design-label flex-fill">terrain:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "terrain" ? " designer-selected" : ""}`} >
        <div style={{width: "150px"}}>
          <label className="design-label">type</label>
          <select name="terrain" value={selectionType.terrain} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, terrain: target.value as TerrainType }
                    })
                  }} >
            <option key={"o"} value={"o"}>open</option>
            <option key={"f"} value={"f"}>forest</option>
            <option key={"b"} value={"b"}>brush</option>
            <option key={"d"} value={"d"}>orchard</option>
            <option key={"g"} value={"g"}>field</option>
            <option key={"s"} value={"s"}>sand</option>
            <option key={"m"} value={"m"}>marsh</option>
            <option key={"j"} value={"j"}>jungle</option>
            <option key={"p"} value={"p"}>palm trees</option>
            <option key={"r"} value={"r"}>rough</option>
            <option key={"t"} value={"t"}>soft ground</option>
            <option key={"x"} value={"x"}>debris</option>
            <option key={"c"} value={"c"}>crater</option>
            <option key={"v"} value={"v"}>cave</option>
            <option key={"w"} value={"w"}>water</option>
            <option key={"y"} value={"y"}>shallow water</option>
            <option key={"e"} value={"e"}>sewer</option>
          </select>
        </div>
        <div className="ml1em unselectable" style={{width: "70px"}}>
          <label className="design-label">dir</label>
          <br />
          { showHex(selectionType.dir, () => {
            setSelectionType(s => {
              return { ...s, dir: normalDir(selectionType.dir + 0.5) }
            })
          }) }
          : { selectionType.dir }
        </div>
      </div>
      <div className={`designer-radio${ selectionType.set === "elevation" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="elevation"
               checked={ selectionType.set === "elevation" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "elevation" }}
               )} />
        <label className="design-label flex-fill">elevation:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "elevation" ? " designer-selected" : ""}`} >
        <div style={{width: "120px"}}>
          <label className="design-label">height</label>
          <select name="tdir" value={selectionType.elevation} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, elevation: Number(target.value) as Elevation }
                    })
                  }} >
            {
              [-1, 0, 1, 2, 3, 4, 5].map(n => {
                return <option key={`e${n+1}`} value={n}>height {n}</option>
              })
            }
          </select>
        </div>
      </div>
      <div className={`designer-radio${ selectionType.set === "building" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="building"
               checked={ selectionType.set === "building" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "building" }}
               )} />
        <label className="design-label flex-fill">buldings:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "building" ? " designer-selected" : ""}`} >
        <div style={{width: "200px"}}>
          <label className="design-label">type</label>
          <select name="buildings" value={selectionType.building} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, building: target.value as BuildingShape }
                    })
                  }} >
            <option key={"l"} value={"l"}>lone with eaves</option>
            <option key={"s"} value={"s"}>side with eaves</option>
            <option key={"m"} value={"m"}>middle with eaves</option>
            <option key={"x"} value={"x"}>cross</option>
            <option key={"l2"} value={"l2"}>lone no eaves</option>
            <option key={"s2"} value={"s2"}>side no eaves</option>
            <option key={"m2"} value={"m2"}>middle no eaves</option>
            <option key={"c"} value={"c"}>silo</option>
            <option key={"t"} value={"t"}>tank</option>
            <option key={"h"} value={"h"}>huts</option>
            <option key={"bs1"} value={"bs1"}>big side</option>
            <option key={"bs2"} value={"bs2"}>big side 2</option>
            <option key={"bs3"} value={"bs3"}>big side 3</option>
            <option key={"bs4"} value={"bs4"}>big side 4</option>
            <option key={"bm"} value={"bm"}>big middle</option>
            <option key={"bm2"} value={"bm2"}>big middle 2</option>
            <option key={"bc1"} value={"bc1"}>big corner</option>
            <option key={"bc2"} value={"bc2"}>big corner 2</option>
            <option key={"bc3"} value={"bc3"}>big corner 3</option>
            <option key={"bc4"} value={"bc4"}>big corner 4</option>
            <option key={"bic1"} value={"bic1"}>big inner corner 1</option>
            <option key={"bic2"} value={"bic2"}>big inner corner 2</option>
          </select>
        </div>
        <div className="ml1em unselectable" style={{width: "75px"}}>
          <label className="design-label">dir</label>
          <br />
          { showHex(selectionType.dir, () => {
            setSelectionType(s => {
              return { ...s, dir: normalDir(selectionType.dir + 0.5) }
            })
          }) }
          : { selectionType.dir }
        </div>
        <div style={{width: "100px"}}>
          <label className="design-label">style</label>
          <select name="bstyle" value={selectionType.buildStyle} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, buildStyle: target.value as BuildingStyle }
                    })
                  }} >
            <option key={"f"} value={"f"}>rural</option>
            <option key={"u"} value={"u"}>urban</option>
          </select>
        </div>
      </div>
      <div className={`designer-radio${ selectionType.set === "border" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="border"
               checked={ selectionType.set === "border" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "border" }}
               )} />
        <label className="design-label flex-fill">borders:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "border" ? " designer-selected" : ""}`} >
        <div style={{width: "150px"}}>
          <label className="design-label">type</label>
          <select name="border" value={selectionType.border} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, border: target.value as BorderType }
                    })
                  }} >
            <option key={"f"} value={"f"}>fence</option>
            <option key={"w"} value={"w"}>wall</option>
            <option key={"b"} value={"b"}>bocage</option>
            <option key={"c"} value={"c"}>cliff</option>
          </select>
        </div>
        {
          [1, 2, 3, 4, 5, 6].map(n => {
            return (
              <div key={`d${n}`} className="ml1em" style={{width: "20px"}}>
                <label className="design-label">{n}</label>
                <input type="checkbox" className="mr1em"
                       name={`b${n}`}
                       checked={selectionType.borderEdges.includes(n as Direction)}
                       onChange={() => setSelectionType(s => {
                         let edges = s.borderEdges
                         if (edges.includes(n as Direction)) {
                           edges = edges.filter(i => i !== n)
                         } else {
                           edges.push(n as Direction)
                           edges.sort()
                         }
                         return { ...s, borderEdges: edges }
                       })} />
              </div>
            )
          })
        }
      </div>
      <div className={`designer-radio${ selectionType.set === "road" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="road"
               checked={ selectionType.set === "road" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "road" }}
               )} />
        <label className="design-label flex-fill">roads:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "road" ? " designer-selected" : ""}`} >
        <div style={{width: "150px"}}>
          <label className="design-label">type</label>
          <select name="road" value={selectionType.road} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, road: target.value as RoadType }
                    })
                  }} >
            <option key={"t"} value={"t"}>tarmac</option>
            <option key={"d"} value={"d"}>dirt</option>
            <option key={"p"} value={"p"}>path</option>
            <option key={"a"} value={"a"}>airfield</option>
          </select>
        </div>
        {
          [1, 2, 3, 4, 5, 6].map(n => {
            return (
              <div key={`d${n}`} className="ml1em" style={{width: "20px"}}>
                <label className="design-label">{n}</label>
                <input type="checkbox" className="mr1em"
                       name={`r${n}`}
                       checked={selectionType.roadDirs.includes(n as Direction)}
                       onChange={() => setSelectionType(s => {
                         let edges = s.roadDirs
                         if (edges.includes(n as Direction)) {
                           edges = edges.filter(i => i !== n)
                         } else {
                           edges.push(n as Direction)
                           edges.sort()
                         }
                         return { ...s, roadDirs: edges }
                       })} />
              </div>
            )
          })
        }
      </div>
      <div className={`designer-details${ selectionType.set === "road" ? " designer-selected" : ""}`} >
        <div style={{width: "150px"}}>
          <label className="design-label">center offset</label>
          <select name="rcenter" value={selectionType.roadCenter} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      let rc: RoadCenterType | undefined | "u" = target.value as RoadCenterType | "u"
                      if (rc === "u") { rc = undefined }
                      return { ...s, roadCenter: rc as RoadCenterType | undefined }
                    })
                  }} >
            <option key={"u"} value={"u"}>none</option>
            <option key={"l"} value={"l"}>left</option>
            <option key={"r"} value={"r"}>right</option>
          </select>
        </div>
        <div className="ml1em unselectable" style={{width: "70px"}}>
          <label className="design-label">dir</label>
          <br />
          { showHex(selectionType.roadTurn, () => {
            setSelectionType(s => {
              return { ...s, roadTurn: normalDir(selectionType.roadTurn + 1) }
            })
          }) }
          : { selectionType.roadTurn }
        </div>
      </div>
      <div className={`designer-radio${ selectionType.set === "stream" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="stream"
               checked={ selectionType.set === "stream" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "stream" }}
               )} />
        <label className="design-label flex-fill">streams:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "stream" ? " designer-selected" : ""}`} >
        <div style={{width: "150px"}}>
          <label className="design-label">type</label>
          <select name="stream" value={selectionType.stream} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, stream: target.value as StreamType }
                    })
                  }} >
            <option key={"s"} value={"s"}>stream</option>
            <option key={"g"} value={"g"}>gully</option>
            <option key={"t"} value={"t"}>trench</option>
          </select>
        </div>
        {
          [1, 2, 3, 4, 5, 6].map(n => {
            return (
              <div key={`d${n}`} className="ml1em" style={{width: "20px"}}>
                <label className="design-label">{n}</label>
                <input type="checkbox" className="mr1em"
                       name={`s${n}`}
                       checked={selectionType.streamDirs.includes(n as Direction)}
                       onChange={() => setSelectionType(s => {
                         let edges = s.streamDirs
                         if (edges.includes(n as Direction)) {
                           edges = edges.filter(i => i !== n)
                         } else {
                           edges.push(n as Direction)
                           edges.sort()
                         }
                         return { ...s, streamDirs: edges }
                       })} />
              </div>
            )
          })
        }
      </div>
      <div className={`designer-radio${ selectionType.set === "railroad" ? " designer-selected" : ""}`} >
        <input type="radio" className="mr05em"
               name="select"
               value="railroad"
               checked={ selectionType.set === "railroad" }
               onChange={() => setSelectionType(s =>
                 { return { ...s, set: "railroad" }}
               )} />
        <label className="design-label flex-fill">railroads:</label>
      </div>
      <div className={`designer-details${ selectionType.set === "railroad" ? " designer-selected" : ""}`} >
        <div className="mr1em" style={{width: "100px"}}>
          <label className="design-label">toggle</label>
          <select name="railroad" value={selectionType.railroad} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      return { ...s, railroad: target.value as "+" | "-" }
                    })
                  }} >
            <option key={"+"} value={"+"}>add</option>
            <option key={"-"} value={"-"}>remove</option>
          </select>
        </div>
        <div className="mr1em" style={{width: "70px"}}>
          <label className="design-label">start</label>
          <select name="rrstart" value={selectionType.rrStart} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      let rre = selectionType.rrEnd
                      if (Number(target.value) === rre) {
                        rre = normalDir(rre + 1)
                      }
                      return { ...s, rrStart: normalDir(Number(target.value)), rrEnd: rre }
                    })
                  }} >
            {
              [1, 2, 3, 4, 5, 6].map(n => {
                return <option key={`rs${n+1}`} value={n}>{n}</option>
              })
            }
          </select>
        </div>
        <div className="mr1em" style={{width: "70px"}}>
          <label className="design-label">end</label>
          <select name="rrend" value={selectionType.rrEnd} className="form-input"
                  onChange={({ target }) => {
                    setSelectionType(s => {
                      let rrs = selectionType.rrStart
                      if (Number(target.value) === rrs) {
                        rrs = normalDir(rrs - 1)
                      }
                      return { ...s, rrEnd: normalDir(Number(target.value)), rrStart: rrs }
                    })
                  }} >
            {
              [1, 2, 3, 4, 5, 6].map(n => {
                return <option key={`re${n+1}`} value={n}>{n}</option>
              })
            }
          </select>
        </div>
      </div>
    </form>
  )
}
