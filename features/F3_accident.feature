@accident

Feature: Employee Accident Management and Its Operation

  Background:

    Given User opens the CLMS login application page
    When User enters username "admin" and password "sa"
    And User clicks on the Login button
    And User clicks on the Contractor Employee menu option
    And User clicks on the Create button
    And User verifies Aadhaar Card input field is visible
    And User enters dynamic valid Aadhaar number
    And User stores the dynamically created identity number for card scenarios
    And User clicks on the Verify link if visible
    And User should see Submit and Skip Verification options and click Skip Verification
    And User fills mandatory Personal details with First Name "Siddhi", Last Name "Bhoparikar", Gender "M", and DOB "20-Dec-2000"
    And User fills Contract Period details with Contract From "16-Aug-2025" and Contract Period In Days "144"
    And User fills all mandatory Deployment details with Subsidiary "A.k enterprise", Division "Sales", Department "Software", Category "Staff Employee", Grade "B", Designation "Jr Engineer", Location "Pune", Skilled Level "Semi-Skilled", and Contractor "GG ROOT"
    And User verifies default Status is "Active"
    And User clicks on the Save button
    And User clicks on OK button on success popup
    And User searches created employee status in grid by identity number
    And User clicks on Edit icon for the created employee
    And User selects the 1st entry from the employee grid

  Scenario: Verify Employee Accident calculation of No Of Days and Report Generation
    When User clicks on Employee Accident Register tab
    And User checks the Create option visibility and clicks on it
    And User selects the 1st date of current month in Date Of Accident
    And User selects the 1st date of current month in Date Of Report
    And User enters Name Of Accident as "car Accident .2"
    And User selects Todays date in Date Of Return
    Then User extracts No Of Days from UI and validates calculation correctly
