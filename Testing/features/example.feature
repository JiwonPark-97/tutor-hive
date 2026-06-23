Feature: User Login

  Scenario: Successful login with valid credentials
    Given I am on the login page
    When I enter a valid username and password
    Then I should see the appointments page

  Scenario: Failed login with invalid credentials
    Given I am on the login page
    When I enter an invalid username and password
    Then I should see an error message

  Scenario: Successful login to Profile page with valid credentials
    Given I am on the login page
    When I click on Profile button
    Then I enter a valid username and password with next being profile page
    Then I should see the Profile page

  Scenario: Redirect to Login Page when I click Profile
    Given I am on the login page
    When I click on Profile button
    Then I should see the login page
    


