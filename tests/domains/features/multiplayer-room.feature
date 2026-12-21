Feature: Sharing a multiplayer room
  Scenario: Join a newly created room with the whole room code
    Given the host opens the main Frostline site and starts a free-for-all room
    Then the lobby displays the full 16-character code issued by the server
    When a second browser enters that full code in Multiplayer and joins
    Then both browsers see two players with separate HQs in the same room
    And neither browser opens a direct peer connection
    And both clients communicate through the Frostline server relay

  Scenario: A full room keeps its existing players
    Given a multiplayer room has a host and seven admitted guests
    When another guest tries to join
    Then the room reports that it is full without allocating another base
    And an already admitted guest can reconnect
