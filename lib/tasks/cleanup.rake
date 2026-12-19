# frozen_string_literal: true

namespace :db do
  desc "clean up old game data"
  task cleanup: :environment do
    puts "removing tagged games"
    ids = [187] # 189, 190, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208
    Game.where(id: ids).delete_all

    puts "cleaning up old scenario version"
    ScenarioVersion.all.each do |sv|
      if Game.where(scenario: sv.scenario, scenario_version: sv.version).count < 1
        puts "removing version: #{sv.scenario} #{sv.version}"
        sv.delete
      end
    end

    # Special actions
    # Game.where(scenario: "420").update(scenario_version: "1.0")
  end
end
