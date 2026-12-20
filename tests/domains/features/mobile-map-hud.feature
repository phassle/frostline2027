Feature: Map-first mobile controls
  The map is the main surface, and side panels do not stay open by default.

  Scenario: A new Beginner match fits on a phone inside an in-app browser
    Given a new Frostline campaign at 390 by 505
    When I choose Beginner and close the briefing
    Then the next coach step is visible as a compact strip
    And Build, Goals and the minimap are closed
    And Attack stays within the viewport
    And the HUD covers less than one third of the viewport
    When I press Tip
    Then I see the full coach advice

  Scenario: Drawers are mutually exclusive and close for map actions
    When I open Goals and then Build
    Then only Build is open
    When I choose a Factory
    Then Build closes so I can place it on the map
    When I open Map and tap the minimap
    Then the minimap closes
    When I open More
    Then Multiplayer remains available

  Scenario: Returning from first person restores the mobile controls
    When I enter first person and open More
    Then Multiplayer and Music remain available instead of the menu closing itself
    When I return to the overview
    Then Build and the regular mobile controls are visible again
