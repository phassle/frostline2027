Feature: Browser gameplay journeys
  These are reviewer-facing scenarios from the local assembled Worker suite.
  The @journey_ tags bind to Puppeteer trace IDs; the Gherkin is not a second runner.

  @journey_mobile-manual-320x568 @shot_mobile-manual-320x568.png
  Scenario: Open and dismiss the Field Manual on a compact phone
    Given the solo game is open in a 320 by 568 viewport with the tutorial dismissed
    When I open Help
    Then the Field Manual opens at the top with its accessible name, heading focus and first instructions visible
    When I press Tab and Enter on Resume
    Then the manual closes, focus returns to Help, and the game controls are visible

  @journey_mobile-manual-390x844 @shot_mobile-manual-390x844.png
  Scenario: Open and dismiss the Field Manual on a taller phone
    Given the solo game is open in a 390 by 844 viewport with the tutorial dismissed
    When I open Help
    Then the Field Manual opens at the top with its accessible name, heading focus and first instructions visible
    When I press Tab and Enter on Resume
    Then the manual closes, focus returns to Help, and the game controls are visible

  @journey_desktop-gameplay @shot_desktop-fpv.png @shot_desktop-multiplayer.png
  Scenario: Use first-person view and open and close Multiplayer without leaving the solo game
    Given the solo game is open in a 1280 by 800 viewport with the tutorial dismissed
    When I enter first-person view
    Then the aiming overlay is visible and the camera button offers Overview
    When I press F
    Then Overview returns and the aiming overlay is hidden
    When I open Multiplayer and then close it without joining
    Then I can select my units in the same solo game without creating a save

  @journey_mobile-difficulty @shot_mobile-difficulty.png
  Scenario: Change difficulty without resetting a live solo game
    Given a new 390 by 844 solo campaign initially offers Intermediate
    And I selected Beginner and have started playing
    When I pause and switch to Advanced
    Then only the difficulty and its decision interval change
    And the cash, game clock, units and selection are unchanged while paused
    When I resume and then pause again
    Then the clock has advanced and Advanced is still selected

  @journey_opening-390x844 @shot_poster-390.png @shot_delivery-390.png @shot_brief-390.png
  Scenario: Enter Frostline through the new opening on a phone
    Given I visit the normal game address at 390 by 844 with no query string
    Then the cinematic poster is visible before the briefing
    When I tap Play with sound
    Then the sound control reports Sound on
    When the test releases the real poster transition callback
    Then the real delivery scene displays
    When I choose Start game
    Then the delivery closes and the briefing opens with Intermediate selected
    And Next takes me to Take command and Back returns to Cold Pass
    When I skip the tutorial
    Then the game controls are visible and the opening stays closed

  @journey_opening-1280x800 @shot_poster-1280.png @shot_delivery-1280.png @shot_brief-1280.png
  Scenario: Enter Frostline through the new opening on a desktop
    Given I visit the normal game address at 1280 by 800 with no query string
    Then the cinematic poster is visible before the briefing
    When the test releases the real poster transition callback
    Then the real delivery scene displays
    When I choose Start game
    Then the delivery closes and the briefing opens with Intermediate selected
    And Next takes me to Take command and Back returns to Cold Pass
    When I skip the tutorial
    Then the game controls are visible and the opening stays closed
