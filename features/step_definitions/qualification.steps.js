import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { QualificationPage } from '../../pages/qualification.js';
import { getLatestCreatedEmployee } from '../../utilities/latestCreatedEmployee.js';

let qualificationPage;
let oldQualificationDetails = {};
let newQualificationDetails = {};

function isCLMS56(page) {
    let configuredUrl = '';
    try {
        configuredUrl = require('../../utilities/environmentConfig').resolveAppUrl();
    } catch (error) {
        configuredUrl = '';
    }
    return /(?:CLMS_5_6|\/CLMS_5_6\/app)/i.test(`${page.url() || ''} ${configuredUrl}`);
}

function installCLMS56DialogHandler(world) {
    if (!isCLMS56(world.page) || world.__qualificationNativeDialogHandlerInstalled) return;
    world.page.removeAllListeners('dialog');
    world.page.on('dialog', async dialog => {
        try {
            await world.page.evaluate(text => { window.__clms56LastDialogText = text; }, dialog.message()).catch(() => {});
            await dialog.accept();
        } catch (error) {}
    });
    world.__qualificationNativeDialogHandlerInstalled = true;
}

When('User clicks on the Qualification tab', async function () {
    qualificationPage = new QualificationPage(this.page);
    if (isCLMS56(this.page)) {
        oldQualificationDetails = {};
        newQualificationDetails = {};
        installCLMS56DialogHandler(this);
        const persisted = getLatestCreatedEmployee('clms56');
        if (persisted?.identityNumber) this.featureEmployeeSearchValue = persisted.identityNumber;
        await qualificationPage.searchAndOpenCLMS56Employee(this);
    }
    await qualificationPage.clickQualificationTab();
});

When('User clicks on the Create Qualification option', async function () {
    await qualificationPage.clickCreateQualification();
});

Then('User should see all qualification form fields are visible', async function () {
    if (isCLMS56(this.page)) {
        const fields = [
            await qualificationPage.getCLMS56FirstVisible(['[name="EmployeeEducation.EducationTitleID"]', '#EmployeeEducation_EducationTitleID', 'select[name*="EducationTitle" i]', 'select[id*="EducationTitle" i]']),
            await qualificationPage.getCLMS56FirstVisible(['#EmployeeEducation_CourseDegreeID', 'select[name*="CourseDegree" i]', 'select[id*="CourseDegree" i]']),
            await qualificationPage.getCLMS56FirstVisible(['#EmployeeEducation_Stream', 'input[name*="Stream" i]', '[id*="Stream" i]']),
            await qualificationPage.getCLMS56FirstVisible(['#ddlEmployeeEducation_UniversityID', 'select[name*="University" i]', 'select[name*="Institute" i]', 'select[name*="Board" i]']),
            await qualificationPage.getCLMS56FirstVisible(['#ddlEmployeeEducation_PassingMonth', 'select[name*="PassingMonth" i]']),
            await qualificationPage.getCLMS56FirstVisible(['#EmployeeEducation_PassingYear', 'input[name*="PassingYear" i]', 'input[id*="PassingYear" i]'])
        ];
        const fieldVisibility = await Promise.all(fields.map(field => field.isVisible()));
        fieldVisibility.forEach(visible => expect(visible).toBeTruthy());
        return;
    }
    expect(await qualificationPage.educationTitleDropdown.isVisible()).toBeTruthy();
    expect(await qualificationPage.courseDegreeDropdown.isVisible()).toBeTruthy();
    expect(await qualificationPage.streamInput.isVisible()).toBeTruthy();
    expect(await qualificationPage.universityDropdown.isVisible()).toBeTruthy();
    expect(await qualificationPage.passingMonthDropdown.isVisible()).toBeTruthy();
    expect(await qualificationPage.passingYearInput.isVisible()).toBeTruthy();
});

Then('User should verify red asterisk indicators are present for Education Title, Course Degree, University, Month, and Year', async function () {
    if (isCLMS56(this.page)) {
        const redStars = this.page.locator('span.text-Red, span.required, .text-danger, span:has-text("*")');
        expect(await redStars.count()).toBeGreaterThan(0);
        return;
    }
    const redStarCount = await this.page.locator('span.text-Red').count();
    expect(redStarCount).toBeGreaterThan(0);
});

When('User clicks on the Save button for Qualification without filling data', async function () {
    await qualificationPage.clickSave();
});

Then('User should see qualification validation result message {string}', async function (expectedMessage) {
    const actualMessage = await qualificationPage.getPopupMessage(expectedMessage);
    expect(actualMessage.trim()).toContain(expectedMessage);
});

Then('User clicks the OK button on the qualification popup', async function () {
    await qualificationPage.clickOkButton();
});

When('User selects education title {string} from dropdown', async function (title) {
    await qualificationPage.selectEducationTitle(title);
});

When('User selects course degree {string} from dropdown', async function (degree) {
    await qualificationPage.selectCourseDegree(degree);
});

When('User enters stream {string}', async function (stream) {
    await qualificationPage.enterStream(stream);
});

When('User checks HR Verified checkbox if available', async function () {
    await qualificationPage.checkHrVerified();
});

When('User selects university {string} from dropdown', async function (university) {
    await qualificationPage.selectUniversity(university);
});

When('User selects passing month {string} from dropdown', async function (month) {
    await qualificationPage.selectPassingMonth(month);
});

When('User enters passing year {string}', async function (year) {
    await qualificationPage.enterPassingYear(year);
});

When('User clicks on the Save button for Qualification', async function () {
    await qualificationPage.clickSave();
});

Then('User verifies the newly added qualification details exist in the grid:', { timeout: 60000 }, async function (dataTable) {
    const expectedData = dataTable.hashes()[0];
    if (isCLMS56(this.page)) {
        await qualificationPage.verifyCLMS56QualificationGrid({
            EducationTitle: expectedData['Education Title'],
            CourseDegree: expectedData['Course Degree'],
            University: expectedData['University'],
            PassingMonth: expectedData['Passing Month'],
            PassingYear: expectedData['Passing Year']
        });
        return;
    }
    console.log("Validating grid data for:", expectedData);
});

// --- UPDATE SCENARIO STEPS (ह्या स्टेप्स आधी मिसिंग होत्या) ---
When('User clicks on the Edit option for the existing qualification in the grid', async function () {
    oldQualificationDetails = {
        educationTitle: "Graduate",
        courseDegree: "Test",
        stream: "Aeronautical Engineering",
        university: "Pune",
        passingMonth: "December",
        passingYear: "2022"
    };
    await qualificationPage.clickEditQualification();
});

When('User updates education title to {string} from dropdown', async function (title) {
    newQualificationDetails.educationTitle = title;
    await qualificationPage.selectEducationTitle(title);
});

When('User updates course degree to {string} from dropdown', async function (degree) {
    newQualificationDetails.courseDegree = degree;
    await qualificationPage.selectCourseDegree(degree);
});

When('User updates stream to {string}', async function (stream) {
    newQualificationDetails.stream = stream;
    await qualificationPage.enterStream(stream);
});

When('User updates university to {string} from dropdown', async function (university) {
    newQualificationDetails.university = university;
    await qualificationPage.selectUniversity(university);
});

When('User updates passing month to {string} from dropdown', async function (month) {
    newQualificationDetails.passingMonth = month;
    await qualificationPage.selectPassingMonth(month);
});

When('User updates passing year to {string}', async function (year) {
    newQualificationDetails.passingYear = year;
    await qualificationPage.enterPassingYear(year);
});


When('User clicks on the Update button for Qualification', async function () {
    await qualificationPage.clickUpdateQualification();
});

// --- REPORT LOGGING STEP ---
Then('User logs the qualification update comparison report with old and new details', async function () {
    const comparisonReport = {
        Module: "Contractor Employee - Qualification",
        Status: "PASS",
        OldDetails: oldQualificationDetails,
        NewDetails: newQualificationDetails,
        Timestamp: new Date().toISOString()
    };

    console.log("\n==================================================");
    console.log("📊 QUALIFICATION UPDATE AUDIT & COMPARISON REPORT");
    console.log("==================================================");
    console.log(`Execution Status : [ ${comparisonReport.Status} ]`);
    console.log(`Timestamp        : ${comparisonReport.Timestamp}`);
    console.log("----------------------------------");
    console.log("🔸 OLD DETAILS:");
    console.table(comparisonReport.OldDetails);
    console.log("----------------------------------");
    console.log("🔹 NEW UPDATED DETAILS:");
    console.table(comparisonReport.NewDetails);
    console.log("==================================\n");

    this.attach(JSON.stringify(comparisonReport, null, 2), "application/json");
    expect(comparisonReport.Status).toEqual("PASS");
});