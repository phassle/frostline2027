Feature: Sharing a multiplayer room
  Scenario: Join a newly created room with the whole room code
    Given the host opens the main Frostline site and starts a free-for-all room
    Then the lobby displays the full 16-character code issued by the server
    When a second browser enters that full code in Multiplayer and joins
    Then both browsers see two players with separate HQs in the same room
