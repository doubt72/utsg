export type TipCode = "welcome" | "deploy" | "mg deploy" | "unit select" | "done deploy" |
  "undo" | "initiative" | "fire group" | "move stack" | "initiative roll" | "reaction fire" |
  "morale check" | "move with smoke" | "activated unit" | "tired unit" | "broken unit" |
  "exhausted unit" | "rout all" | "fire info" | "rally phase" | "next to opponent" |
  "short move" | "vehicle select" | "turret"

export const tipDone = "tipsdone"
export const tipNoMove = "tipsnomore"

export function checkTip(code: TipCode): boolean {
  if (localStorage.getItem(tipNoMove) === "true") { return true }
  const check = localStorage.getItem(tipDone)
  if (!check) { return false }
  const split = check.split(",")
  for (let i = 0; i < split.length; i++) {
    if (code === split[i]) { return true }
  }
  return false
}

export function recordTip(newCode: TipCode) {
  const tips = localStorage.getItem(tipDone)
  if (tips) {
    localStorage.setItem(tipDone, `${tips},${newCode}`)
  } else {
    localStorage.setItem(tipDone, newCode)
  }
}

export function noMoreTips() {
  localStorage.setItem(tipNoMove, "true")
}

export function tipTitle(code: TipCode): string {
  if (code === "welcome") {
    return "Welcome to A Hex Too Far"
  } else if (code === "deploy") {
    return "Deployment"
  } else if (code === "mg deploy") {
    return "Deploying Support and Crewed Weapons"
  } else if (code === "unit select") {
    return "Unit Statistics"
  } else if (code === "vehicle select") {
    return "Vehicle Movement"
  } else if (code === "turret") {
    return "Rotating Turrets"
  } else if (code === "done deploy") {
    return "Game Controls"
  } else if (code === "initiative") {
    return "Initiative"
  } else if (code === "undo") {
    return "Undoing Actions"
  } else if (code === "fire group") {
    return "Making a Fire Group"
  } else if (code === "move stack") {
    return "Moving Stacks"
  } else if (code === "initiative roll") {
    return "Initiative Rolls"
  } else if (code === "reaction fire") {
    return "Reaction Fire"
  } else if (code === "rally phase") {
    return "Rallying units"
  } else if (code === "morale check") {
    return "Morale Checks"
  } else if (code === "short move") {
    return "Moving Units Failing Morale Check"
  } else if (code === "activated unit") {
    return "Extra Actions"
  } else if (code === "tired unit") {
    return "Tired Units"
  } else if (code === "broken unit") {
    return "Broken Units"
  } else if (code === "exhausted unit") {
    return "Exhausted Units"
  } else if (code === "move with smoke") {
    return "Laying Smoke"
  } else if (code === "rout all") {
    return "Routing Enemy Units"
  } else if (code === "fire info") {
    return "Fire Odds"
  } else if (code === "next to opponent") {
    return "Enemy Contact"
  }
  return "missing title"
}

export function tipMessage(code: TipCode): string {
  let rc: string[] = []
  if (code === "welcome") {
    rc = [
      "During game play, as new game situations occur, new",
      "dialogs will appear with tips on how to interact with the",
      "game interface. Each dialog can either be dismissed (the",
      "current tip will not appear again), or the current and all",
      "future dialogs can be dismissed. If you ever want to reset",
      "all game tips so that they will appear again, they can be",
      "reset on the user profile page. These tip windows can also",
      "be dragged around and left up while playing the game.",
    ]
  } else if (code === "deploy") {
    rc = [
      "To deploy units, select units in your deployment panel",
      "(which can be opened and closed with the icons next to the",
      "minimap to the top left), then click on the map. Squads can",
      "also be split or re-joined from the control bar once selected",
      "before deployment, and units on the map can be selected to",
      "be undeployed if no units are selected in the reinforcement",
      "panel. The panel can also be dragged around the map if it's",
      "in the way.",
    ]
  } else if (code === "mg deploy") {
    rc = [
      "Infantry support weapons (e.g., machine guns) and crewed",
      "weapons (e.g., guns) should be deployed on top of the unit",
      "you want to carry or man them. Once deployment is",
      "complete they will automatically be assigned or manned."
    ]
  } else if (code === "unit select") {
    rc = [
      "All of a unit's properties are described in the help overlay",
      "which can be viewed by mousing over the question mark",
      "icon at the top left of a unit counter when the counter is",
      "expanded; clicking on the icon will open the counter help in",
      "the documentation.",
    ]
  } else if (code === "vehicle select") {
    rc = [
      "Vehicles move differently than infantry; vehicles have facing",
      "and can only move forward and back, or use their movement",
      "to turn.",
    ]
  } else if (code === "turret") {
    rc = [
      "Some vehicles have turrets which can be rotated separately",
      "from a vehicle's hull, either while moving or during a firing",
      "action. Use the rotating hull/turret button above to toggle",
      "between options; rotating the turret during movement does",
      "not cost any addtional movement.",
    ]
  } else if (code === "done deploy") {
    rc = [
      "To play the game, each player takes various \"actions\" which",
      "can be selected from the control bar above. If units are",
      "selected, more actions are possible; buttons will also appear",
      "below the units for the most commonly used actions, and",
      "units can also be controlled via menus with right-clicks.",
      "Finally, if enabled in a user's profile, hotkeys are also",
      "available and will be indicated in the control bar buttons."
    ]
  } else if (code === "initiative") {
    rc = [
      "Initiative is a key concept in the game; after every action the",
      "initiative shifts towards the opponent's side. Initiative is",
      "tracked on the initiative track to the right of the map, and",
      "the initiative cost of an action is show in parentheses on the",
      "action button."
    ]
  } else if (code === "initiative roll") {
    rc = [
      "After taking an action, players must make an initiative roll. If",
      "the initiative roll is successful (i.e., if the number rolled is",
      "equal or above the number under the initiative marker on the",
      "initiative track to the right of the map), the player maintains",
      "initiative and may take another action, otherwise the other",
      "player gets to take an action. Initiative checks on the player's",
      "side of the track are automatically successful."
    ]
  } else if (code === "rally phase") {
    rc = [
      "Players can attempt to rally or repair one unit per turn,",
      "except: if there is an unbroken leader in a hex, units in that",
      "hex can also attempt to rally or repair for free (not counting",
      "vehicles). If a leader rallies during a turn, it can be used to",
      "rally or repair other additional units."
    ]
  } else if (code === "undo") {
    rc = [
      "If the previous action did not involve dice or an initiative",
      "check, it is possible it may be undone with the undo button",
      "above. Once dice are rolled or an initiative check is made,",
      "actions are final."
    ]
  } else if (code === "fire group") {
    rc = [
      "Infantry fire groups may be created with the help of a leader;",
      "to make a fire group, select an infantry unit in a stack with a",
      "leader, start a fire action, then select the leader, then select",
      "any other units in range of the leader. Units carrying a",
      "machine gun can also make a fire group of the two units",
      "without including a leader."
    ]
  } else if (code === "move stack") {
    rc = [
      "Infantry may be moved as a stack or as individual units;",
      "when both types of movements are possible, the move",
      "(and/or assault) buttons are split between move one and",
      "move group in the control bar. Using the button below the",
      "unit or hotkey will default to moving the full stack."
    ]
  } else if (code === "reaction fire") {
    rc = [
      "Whenever your units move or fire, and there are opponent",
      "units in range that can fire at your units, your opponent can",
      "make a reaction fire action. If reacting to movement, fire can",
      "target any hex that you move through, and if a unit is hit and",
      "fails a morale check, it may not finish its movement."
    ]
  } else if (code === "morale check") {
    rc = [
      "If an infantry unit is hit by opponent fire, it must take a morale",
      "check. If it fails the morale check, the unit breaks (if it ties, it",
      "is pinned). If a broken unit fails a morale check, the unit is",
      "eliminated. If the hit was a critical hit, the morale check is",
      "made at a penalty."
    ]
  } else if (code === "short move") {
    rc = [
      "When a unit moving as part of a stack fails a morale check or",
      "is pinned due to reaction fire, players may choose to finish",
      "the move with the other units, or they can move all of the",
      "units back to where the unit was hit."
    ]
  } else if (code === "activated unit") {
    rc = [
      "Units that have already taken a fire or movement action (i.e.,",
      "units that have already been activated) can usually take a",
      "second fire or movement action, albeit with penalty (rushing",
      "or intensive firing), and the unit will become exhausted after",
      "the second action and be tired next turn."
    ]
  } else if (code === "tired unit") {
    rc = [
      "Units that were exhausted in the previous turn start the next",
      "turn with a status of tired, and have penalties for taking move",
      "or fire actions."
    ]
  } else if (code === "exhausted unit") {
    rc = [
      "Exhausted units can take no further action and will be tired",
      "next turn."
    ]
  } else if (code === "broken unit") {
    rc = [
      "When an infantry unit fails a morale check, it breaks. Broken",
      "units may be routed by an oppenent if they fail a rout morale",
      "check, or the player may rout their own units to get them out",
      "of danger."
    ]
  } else if (code === "move with smoke") {
    rc = [
      "Some units are smoke capable and can lay smoke while",
      "moving. Smoke degrades any attacks that pass through",
      "those hexes."
    ]
  } else if (code === "rout all") {
    rc = [
      "When attempting to rout enemy units, there is a chance that",
      "enemy units will rally, which increases each time the action is",
      "atempted in the same turn. The odds can be seen by",
      "mousing over broken enemy units. Also, the rout enemy",
      "action can not be attempted twice in a row."
    ]
  } else if (code === "fire info") {
    rc = [
      "When firing at opponent units, you can see the odds of",
      "hitting the unit, etc. by mousing over targeted units."
    ]
  } else if (code === "next to opponent") {
    rc = [
      "Infantry units can assault move one hex into hexes occupied",
      "by opposing units; this is the only way to initiate close",
      "combat."
    ]
  }
  return rc.join("\n")
}
