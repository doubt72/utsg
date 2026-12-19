import React, { useState }  from "react";
import { noMoreTips, recordTip, TipCode, tipMessage, tipTitle } from "../../engine/control/tips";
import { roundedRectangle } from "../../utilities/graphics";

interface TipDisplayProps {
  code: TipCode,
  x: number,
  y: number,
  scale: number,
  callBack: () => void;
}

export default function TipDisplay({ code, x, y, scale, callBack }: TipDisplayProps) {
  const [shiftX, setShiftX] = useState<number>(0)
  const [shiftY, setShiftY] = useState<number>(0)
  const [mouseDown, setMouseDown] = useState<boolean>(false)
  const [buttonOne, setButtonOne] = useState<boolean>(false)
  const [buttonTwo, setButtonTwo] = useState<boolean>(false)

  const lines = tipMessage(code).split("\n")
  const length = lines.length

  const dragCallback = (event: React.MouseEvent) => {
    const x = event.movementX / scale
    const y = event.movementY / scale
    if (event.buttons !== 1) { return }

    setShiftX(o => { return x + o })
    setShiftY(o => { return y + o })
  }

  const b1Path = roundedRectangle(x+shiftX+480, y+shiftY+52 + 28*length, 150, 28, 6)
  const b2Path = roundedRectangle(x+shiftX+310, y+shiftY+52 + 28*length, 150, 28, 6)

  return (
    <g className="tracking-td" >
      <g onMouseDown={() => setMouseDown(true)}
         onMouseUp={() => setMouseDown(false)}
         onMouseLeave={() => setMouseDown(false)}
         onMouseMove={(event) => {
           if (mouseDown) { dragCallback(event) }
         }} >
        <path d={roundedRectangle(x+shiftX, y+shiftY, 640, 92 + 28*length)} style={{ fill: "#000" }} />
        <text x={x+shiftX+10} y={y+shiftY+28} fontSize={24} textAnchor="start" style={{ fill: "#FFF" }} >
          { tipTitle(code) }
        </text>
        { lines.map((l, i) => {
          return (
            <text key={i} x={x+shiftX+10} y={y+shiftY+60 + 28*i} fontSize={24} textAnchor="start"
                  style={{ fill: "#CCC" }} >
              { lines[i] }
            </text>
          )
        })}
        { mouseDown ?
          <path d={roundedRectangle(x - 1000, y - 1000, 2640, 28*length+2092)}
                style={{ fill: "rgba(0,0,0,0)" }} /> : "" }
      </g>
      <g opacity={buttonOne ? 0.875 : 1}
         onMouseEnter={() => setButtonOne(true)}
         onMouseLeave={() => setButtonOne(false)}
         onClick={() => {
           recordTip(code)
           callBack()
         }}>
        <path d={b1Path} style={{ fill: "#CCC" }} />
        <text x={x+shiftX+555} y={y+shiftY+73 + 28*length} fontSize={24} textAnchor="middle"
              style={{ fill: "#000" }}>
          dismiss
        </text>
      </g>
      <g opacity={buttonTwo ? 0.875 : 1}
         onMouseEnter={() => setButtonTwo(true)}
         onMouseLeave={() => setButtonTwo(false)}
         onClick={() => {
           noMoreTips()
           callBack()
         }}>
        <path d={b2Path} style={{ fill: "#CCC" }} />
        <text x={x+shiftX+385} y={y+shiftY+73 + 28*length} fontSize={24} textAnchor="middle"
              style={{ fill: "#000" }}>
          dismiss all
        </text>
      </g>
    </g>
  )
}
