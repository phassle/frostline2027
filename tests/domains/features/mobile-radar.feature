@mobile-goals-scan
Feature: Radar in the mobile Goals drawer

  Scenario: Goals → Scan starts the mobile radar
    Given a new Frostline campaign at 390 by 844 opened from the delivery scene with the tutorial skipped
    And Goals is closed and Scan is not visible
    When I open Goals
    Then Scan is visible and available
    When I tap Scan
    Then Scan reads "Live" and cannot be pressed again
    And the game has an active radar window of up to eight game seconds
    And the cooldown ends after the active radar window
