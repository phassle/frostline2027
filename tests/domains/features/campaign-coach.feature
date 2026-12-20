Feature: Optional solo campaign coaching
  The coach recommends one action without issuing it. Only destroying the rival HQ wins the campaign.

  Scenario: Beginner gets a visible next step on a phone
    Given a new solo campaign at 390 by 844
    When I choose Beginner and close the briefing
    Then the coach opens with the HQ victory condition and one concrete next step
    And it does not cover the Attack button
    When I toggle Help me twice
    Then the coach closes and opens again in the same match

  Scenario: Intermediate is opt-in and classic is unaffected
    Given a new solo campaign with the default Intermediate difficulty
    When I close the briefing
    Then Help me is available and the coach starts closed
    When I press Help me
    Then I see a recommended next step
    Given a classic match
    Then the new coach is unavailable
