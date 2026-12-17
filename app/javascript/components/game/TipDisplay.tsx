import React  from "react";

export type TipCode = "welcome" | "deploy" | "mg deploy" | "unit select" | "done deploy" |
  "fire group" | "moves stack" | "rout all" | "undo" | "vehicle select" | "rally phase" |
  "move with smoke" | "activated unit" | "tired unit" | "next to opponent" |
  "broken unit"

interface TipDisplayProps {
  code: TipCode
}

export default function TipDisplay({ code }: TipDisplayProps) {
  const done = "tipsdone"
  const nomore = "tipsnomore"

  const recordTip = (newCode: TipCode) => {
    const tips = localStorage.getItem(done)
    if (tips) {
      localStorage.setItem(done,`${tips},${newCode}`)
    } else {
      localStorage.setItem(done,newCode)
    }
  }

  const noMoreTips = () => {
    localStorage.setItem(nomore, "true")
  }

  const checkTip = (code: TipCode): boolean => {
    if (localStorage.getItem(nomore) === "true") { return true }
    const check = localStorage.getItem(done)
    if (!check) { return false }
    const split = check.split(",")
    for (let i = 0; i < split.length; i++) {
      if (code === split[i]) { return true }
    }
    return false
  }
  noMoreTips()
  recordTip(code)

  return (
    <g>
      { checkTip(code) }
    </g> 
  )
}