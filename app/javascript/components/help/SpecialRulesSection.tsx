import React from "react";
import { SectionProps } from "../game/HelpDisplay";

export default function SpecialRulesSection({ section }: SectionProps) {
  return (
    <div>
      <p>
        Most special rules are either covered in relevant sections (e.g., targeting modifiers from
        elite or green crews) or are simple enough to not need addtional explanation. More involved
        special rules are covered here.
      </p>
      <h3>{section}.1. Unobserved Units and Decoys</h3>
      <p>
        Some scenarios start with one side or both unobserved and include &quot;decoy&quot; units.
        Unobserved leaders, infantry, cavalry, and infantry weapons (only) look exactly like decoys
        to their opponent (other types of units start observed), showing only what type of unit they
        are (or might be), and what their size and movement are, allowing the player to try and
        deceive their opponent as to which of their units are real and which aren&apos;t. Unobserved
        units also display that status to the player that controls them so they can see if
        they&apos;re unobserved or not.
      </p>
      <p>
        Units become &quot;observed&quot; whenever an opponent moves next to them, or fires at them
        and hits them (misses have no effect, nore does ineffective fire), or an unobserved unit
        fires, moves next to an opponent, captures a victory hex, or moves into a minefield. Failing
        a sniper check (i.e., triggering a sniper morale check) will also cause a unit to be
        observed, as well as a blaze starting or spreading to a hex with an unobserved unit.
        Whenever one unit in a hex is observed, all units in the hex are observed with it, even if
        they wouldn&apos;t otherwise be affected by the event that caused a unit to be observed
        (e.g., fire doesn&apos;t affect infantry weapons, but if the unit carrying it is uncovered,
        so is the weapon). Once observed, normal units display normally to both sides, but decoys
        are removed from play (they do not count for the purposes of score).
      </p>
      <p>
        Decoys behave like normal units in limited ways. They can move or assault move, decoy
        weapons can be carried, decoy squads can be split (but only when being deployed). However,
        decoy weapons can&apos;t be picked up or dropped, special move or assault actions can&apos;t
        be performed by decoys (e.g., entrenching or laying smoke). Decoys cannot move into victory
        hexes or mines (but can assault move into mines, since the attack is not triggered. Assault
        moves into victory hexes is forbidden, however). Decoys also cannot fire. As is implied
        above, decoys do trigger sniper checks. Note that doing any action a decoy can&apos;t do
        that does&apos;t explicitly reveal a unit will implicitly reveal that a unit is not a decoy
        to your opponent. Decoy teams can be joined, but only if they match the other team.
      </p>
      <h3>{section}.2. Random Drop Deployment</h3>
      <p>
        Random drops are used in certain airborne scenarios; in a random drop deployment, instead of
        a the normal deployment process, all squads are split into teams, all teams and leaders are
        randomly placed in random deployment hexes. If the chosen hex is already occupied by a unit
        (of either side), is next to an enemy unit, is a victory hex, a new hex will be chosen.
      </p>
      <p>
        All teams and leaders so placed must immediately do a morale check with an additional -2
        modifier (done automatically on the sever), so some teams and leaders will start broken. Any
        infantry weapons will then be randomly placed on teams (or leaders in the case of offboard
        artillery).
      </p>
      <p>
        In scenarios with this special rule, the opponent cannot perform any{" "}
        <strong>rout all</strong> actions during the same turn that the deployment was performed (or
        turn one if deployment was performed in setup).
      </p>
      <h3>{section}.3. Random Drops with Decoys</h3>
      <p>
        In scenarios with both hidden units and decoys, decoys will break on deploy and rally and
        rout normally; those scenarios include a base morale for all decoy leaders and teams.
      </p>
      <h3>{section}.4. Cavalry</h3>
      <p>
        Cavalry has several special rules, and all three types of cavalry (horse, bicycle,
        motorcycle) are handled slightly differently.
      </p>
      <ul>
        <li>
          All cavalry is considered soft targets, and are targeted with any other infantry in the
          same hex. Unlike other vehicles, mounted infantry are also targeted when the carrying
          cavalry units are targeted (they are not &quot;inside&quot; the vehicle).
        </li>
        <li>
          Unlike other vehicles, infantry (but <em>not</em> carried infantry weapons, except radios)
          may fire when mounted.
        </li>
        <li>
          Like other unarmored vehicles, bicycle and motorcycle cavalry are eliminated on a hit.
          Like other infantry, horse cavalry take a morale check on a hit, however, unlike other
          infantry, horse cavalry doesn&apos;t break, but are eliminated on failing a morale check.
        </li>
        <li>
          Cavalry are vehicles, and trigger a moral check for any carried infantry when eliminated
          (except during an opponent&apos;s assault move, see below); however, since an additional
          morale check will not be triggered if a morale check is already needed, and any attack
          against a stack with cavalry already triggers one on the infantry. This can apply to mine
          attacks, however (e.g., when AT mines destroy a motorcycle carrying infantry).
        </li>
        <li>
          If a mine attack hits, it triggers a morale check on any carried infantry, regardless of
          whether or not the cavalry fails the morale check (if horse cavalry).
        </li>
        <li>
          Unlike other vehicles, horse cavalry (or any cavalry if carrying infantry) must make
          sniper checks if a sniper is present.
        </li>
        <li>
          If an opponent assault moves into a hex with cavalry, the cavalry is removed. If the
          cavalry was carrying any units, the units are automatically dismounted (but don&apos;t
          require a morale check).
        </li>
        <li>Horses and bicycles can use paths; motorcycles cannot. Horses can enter woods.</li>
      </ul>
      <h3>{section}.5. Escape Hexes</h3>
      <p>
        Some scenarios include escape hexes; units can escape the map by moving if they have have
        movement left when they reach that hex (any road movement bonus doesn&apos;t apply) or units
        in that hex can escape the map with an assault move (whether or not the hex is contested).
      </p>
    </div>
  );
}
