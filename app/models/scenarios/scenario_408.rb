# frozen_string_literal: true

module Scenarios
  class Scenario408 < Base
    ID = "408"
    NAME = "Operation Landcrab"
    ALLIES = ["usa"].freeze
    AXIS = ["jap"].freeze
    STATUS = ""
    VERSION = "1.0"

    DATE = [1943, 5, 18].freeze
    LAYOUT = [15, 11, "x"].freeze

    ALLIED_UNITS = {
      "0": { list: [
        :usa_leader_5_1,
        [2, :usa_leader_4_1],
        [8, :usa_rifle_s],
        :usa_m2_browning,
        [2, :usa_m1917_browning],
        :usa_radio_105mm,
      ] },
    }.freeze

    AXIS_UNITS = {
      "0": { list: [
        :jap_leader_5_2,
        :jap_leader_5_1,
        [6, :jap_b_division_s],
        [3, :jap_type_92_hmg],
        [2, :jap_type_92_70mm],
      ] },
    }.freeze

    class << self
      def generate
        {
          turns: 5,
          first_deploy: 2,
          first_action: 1,
          date:,
          location: "Attu Island, Alaska",
          author: "The Establishment",
          description:,
          map_data:,
          allied_units:,
          axis_units:,
        }
      end

      def description
        [
          "Operation Landcrab was the U.S. military assault on Attu Island in
          the Aleutian chain, launched on May 11, 1943.  It was part of the
          Aleutian Islands Campaign aimed at reclaiming American territory
          seized by the Japanese in 1942.  Attu and nearby Kiska were the only
          parts of the continental United States occupied by enemy forces
          during the war. The operation involved approximately 11,000 U.S.
          Army troops, primarily from the 7th Infantry Division, who landed on
          the island expecting light resistance.  Instead, they encountered
          harsh weather, rugged terrain, and fierce Japanese opposition
          entrenched in mountainous positions.",
          "The battle lasted nearly three weeks and was marked by brutal
          close-quarters combat, freezing temperatures, and supply challenges.
          The Japanese defenders, numbering around 2,300, fought fanatically,
          culminating in a massive banzai charge on May 29 that resulted in
          the deaths of most of the remaining Japanese troops.  Fewer than 30
          Japanese soldiers were taken prisoner.  American forces suffered over
          3,800 casualties, including more than 500 killed, many from exposure
          and disease.",
        ]
      end

      def map_data
        {
          start_weather: "dry",
          base_weather: "dry",
          precip: [5, "fog"],
          wind: [3, 6, true],
          hexes:,
          layout:,
          allied_dir: 4,
          axis_dir: 1,
          victory_hexes: [
            [12, 2, 2], [12, 4, 2], [12, 6, 2], [12, 8, 2], [6, 5, 1],
          ],
          allied_setup: {
            "0" => [
              ["0-7", "*"],
            ],
          },
          axis_setup: {
            "0" => [
              ["12-14", "*"],
            ],
          },
          base_terrain: "s",
        }
      end

      def hexes
        [
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 2 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [2, 6], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", s: { t: "t", d: [3, 6] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [2, 6], t: "t" }, h: 1 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", s: { t: "t", d: [3, 5] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { t: "t", d: [2, 6] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [2, 6], t: "t" }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", s: { t: "t", d: [3, 5] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { t: "t", d: [2, 6] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [2, 6], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { t: "t", d: [3, 5] }, h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", s: { d: [2, 6], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
          [
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o" },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 1 },
            { t: "o", h: 2 },
            { t: "o", s: { d: [3, 5], t: "t" }, h: 2 },
            { t: "o", h: 2 },
            { t: "o", h: 2 },
          ],
        ]
      end
    end
  end
end
