import React from "react";

export default function DevNotesSection() {
  return (
    <div>
      <p>
        <span className="inline-game-title">A Hex Too Far</span> started, essentially, as a tech
        demo that escaped containment. I was fooling around with React, discovered that SVG elements
        could be React components... And here we are. With a bit of noodling with web sockets along
        the way.
      </p>
      <p>
        The game took inspiration from a lot of things, from Combat Commander to Advanced Squad
        Leader to some of the rules in some other games like The Last Hundred Yards and Fighting
        Formations (even Commands & Colors and who knows what else via osmosis), but a lot of it
        also came from trial-and-error trying to solve issues identified when playtesting, random
        ideas that sounded interesting that came from random people (some of which who have been
        credited below), and some of the ideas just came from an offhand comment at the right time.
        A few ideas may have even been completely original, but I don&apos;t remember which ones
        those might have been anymore, and that kind of misses the point anyway.
      </p>
      <p>
        So what was the vision? The main design yardsticks were simplicity, transparency, and (of
        course) fun. Fun is both obvious and subjective, but the primary tool to achieve that goal
        was chaos; I wanted the game to be significantly unpredictable (but without failing to
        reward skill; there are still an endless supply of hard decisions to make). For
        transparency, the game rules are effectively board game rules, and could be used for a board
        game implementation of the game without any meaningful changes, with (maybe) a few
        exceptions for choices that were made to move along async play when possible.
      </p>
      <p>
        As for simplicity, the main design goal was to keep the rule set small enought to keep unit
        &quot;attributes&quot; simple enough to fit on a counter (and not in fine print). I allowed
        myself the use of (a few very obvious) colors and (a few) shapes to extend the
        possibilities, but it was still a significant limit. In particular, weapons classes are
        fairly simple; there are several classes of weapons, but most importantly infantry and
        machine guns can&apos;t touch armored vehicles, and most vehicles have one type of ranged
        weapon limited to one class, so &quot;high velocity&quot; weapons are good against tanks but
        less effective against infantry, and &quot;high explosive&quot; weapons are the opposite.
        It&apos;s a massive simplification, and not at all realistic (in reality, tanks and guns
        typically had both types of ammunition and better guns tended to be better at everything
        &mdash; or more precisely, better at armor piercing and on par with lower-velocity
        high-explosive ammunition), but it&apos;s simple and makes for a bit of a
        rock-paper-scissors kind of system.
      </p>
      <p>
        The initial goal had been more radical simplicity, but in the end that had to give way to
        the higher goal of fun. This resulted in some weird things like the slightly odd close
        combat rolls (which are tuned for chaos and a wide range of outcomes), the elevation
        line-of-sight rules (which are... original, but somewhat reminiscent of the rules in a
        couple other games, though they don&apos;t <em>quite</em> line up with any other game, I
        don&apos;t think. To be honest, though, I&apos;ve tended to avoid scenarios in other games
        with elevation due to not wanting to deal with the complications; here letting the computer
        handle it makes it a bit more palatable. As an aside, line-of-sight with or without
        elevation is the gnarliest part of the code base, and hence the most heavily tested &mdash;
        even with the <em>major</em> simplification of making line-of-sight apply to full hexes and
        not the detail &mdash; something inspired by Commands & Colors but also a concession to the
        difficulty of doing anything else). Finally, critical hits aren&apos;t <em>that</em>{" "}
        complicated, but in the end I added them because it made the game just work better.
      </p>
      <p>
        So how did it turn out? I&apos;m pretty happy with the result, the combined-arms
        rock-paper-scissors nature to the combat was what I wanted from the beginning. (Or sometimes
        having to compensate if you don&apos;t have all the supporting units to make that work.)
        Infantry are (minus some special weapons) completely ineffective against tanks at range, but
        tanks are extremely vulnerable to infantry up close. Tanks are powerful but inflexible glass
        hammers (any penetrating hit kills), and infantry are resilient and harder to kill (first
        breaking before being eliminated, but also able to rally and use cover). Leaders can be used
        to bolster infantry, combine their attacks, and help them recover, but are otherwise mostly
        useless and expensive to lose. And then you have guns which are good at range, but
        aren&apos;t mobile but otherwise have the strengths and weaknesses of infantry.
      </p>
      <p>
        The result is a game that isn&apos;t particularly realistic but has the right vibes. Tanks
        are the king of open terrain, but infantry will savage unsupported tanks in urban or wooded
        environments. Early war &quot;shitmobiles&quot; aren&apos;t much good against anything but
        other tanks and infantry in the open (where the infantry will spend as little time as
        possible), but late- and post-war tanks are terrifying when they can maneuver. And the chaos
        makes everything unpredictable with the very limited rallying making battles increasingly
        bloody and intense as attacks and defenses fall apart. Close combat is risky and uncertain.
        Artillery ranges from whimsical to dangerous in close quarters because it&apos;s so
        inaccurate. Tank duels are high-stakes when lighter weapons can kill even the heaviest tanks
        if the shooter is lucky enough. And there&apos;s a bit of a cat-and-mouse feel to the game
        as often the threat of actions can shape the battle as much as the actions that are actually
        taken.
      </p>
      <p>
        There&apos;s also a bit of push-your-luck going on, for example with intensive fire making
        weapon breakdowns much more likely, resulting in trade-offs and hard decisions. Do I try to
        get the first shot, or wait and hope to withstand the attack to try and get a more favorable
        opportunity shot? And there&apos;s the initiative system as the game flows back and forth.
      </p>
      <p>
        And most importantly, the game plays fairly quickly while everything plays out. Were the
        dice unfair to you? They always are, but you can always try again in another quick game. In
        the end, the game &quot;feels&quot; right to me.
      </p>
      <p>
        Another one of the goals of the system was the ability to cover almost everything either in
        the core rules or with a few special rules. Urban warfare, desert warfare, jungle warfare,
        big tank battles, small infantry actions, massive battles of attrition, with everything
        in-between in a wide range of conditions. Urban snipers. Finnish ski troop mobility
        advantages in winter. Japanese bonzai charges (as idiotic as they were in reality, they
        still can make for interesting scenarios) and other &quot;special weapon&quot; tactics.
        Hidden units (as if there were counters on top hiding the stacks) or special mobility via
        caves or simply being able to have reinforcements pop up in unexpected locations. Random
        paradrops and all the organizational chaos that implies. Mines and wire, but also engineer
        units to clear them. Realistic use of cavalry (as mobile infantry). Given that I got several
        hundres scenarios covering everything I wanted to cover, I feel pretty good about that.
        Including some scenarios that work pretty well here but would be tedious as hell on the
        table due to scale or mechanics (including elevation but more thinking of hidden units).
      </p>
      <p>
        Lastly, considering some more mechanical aspects: I wanted a d10 system because it gives a
        wider range of (i.e., finer) possible outcomes than a d6 system (though there is a single
        exception for determining artillery drift direction). I also basically use a logarithmic
        system for firepower and armor making dice thresholds simple shifts. A power progression for
        the firepower &mdash; 64 sounds really big, but it&apos;s only five shifts from a firepower
        of 20, the same distance from a firepower of 6; a flat logarithmic 0-9 for armor, from armor
        that probably wouldn&apos;t actually have stopped machine gun rounds to the heaviest
        vehicles of the time.
      </p>
    </div>
  );
}
