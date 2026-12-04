const { When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const ExperiencePage = require('../../pages/experience');

let experiencePage;

function isCLMS56(world) {
    let configuredUrl = '';
    try {
        configuredUrl = require('../../utilities/environmentConfig').resolveAppUrl();
    } catch (error) {}
    return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
        `${world.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
    );
}

async function loadLatestPersistedIdentity(world) {
    const latestCreatedEmployeeModule = await import('../../utilities/latestCreatedEmployee.js');
    const environment = isCLMS56(world) ? 'clms56' : 'clms55';
    const persisted = latestCreatedEmployeeModule.getLatestCreatedEmployee(environment);
    const persistedForActiveEnvironment = persisted?.environment === environment ? persisted : null;

    const identityNumber = String(
        persistedForActiveEnvironment?.identityNumber ||
        world.createdIdentityNumber ||
        world.cardModuleIdentityNumber ||
        world.createdAadhaar ||
        world.generatedAadhaar ||
        world.aadhaarNumber ||
        ''
    ).trim();

    if (!identityNumber) {
        throw new Error(`Experience employee identity is missing for ${environment}. Run the Card flow or verify latest-created-employee.json.`);
    }

    world.featureEmployeeSearchValue = identityNumber;
    world.persistedExperienceIdentityNumber = identityNumber;
    return identityNumber;
}

When('User searches for the persisted employee identity number created by the Card flow', async function () {
    experiencePage = new ExperiencePage(this.page);
    const identityNumber = await loadLatestPersistedIdentity(this);
    await experiencePage.searchAndSelectPersistedEmployee(identityNumber);
});

When('User selects the matching persisted employee row for Experience', async function () {
    // The search step opens the matching row directly, while this step remains
    // a backward-compatible Experience feature action.
    const identityNumber = this.persistedExperienceIdentityNumber;
    if (!experiencePage || !identityNumber) {
        throw new Error('Experience persisted employee lookup was not initialized.');
    }
});

When('User clicks on the "Experience" tab', async function () {
    experiencePage = new ExperiencePage(this.page);
    await experiencePage.clickExperienceTab();
});

When('User clicks on the Create option in Experience tab', async function () {
    await experiencePage.clickCreate();
});

When('User enters Company Name {string} in Experience form', async function (companyName) {
    await experiencePage.enterCompanyName(companyName);
});

When('User selects today\'s date in From Date calendar', async function () {
    if (isCLMS56(this)) {
        await experiencePage.selectCLMS56Dates();
    } else {
        await experiencePage.selectDates();
    }
});

When('User selects next one year date in To Date calendar', async function () {
    if (isCLMS56(this)) {
        await experiencePage.selectCLMS56Dates();
    }
});

When('User enters Designation {string}', async function (designation) {
    await experiencePage.enterDesignation(designation);
});

When('User checks the HR Verified checkbox', async function () {
    await experiencePage.checkHRVerified();
});

When('User unchecks the HR Verified checkbox', async function () {
    await experiencePage.uncheckHRVerified();
});

When('User checks the All Skill Set checkbox', async function () {
    await experiencePage.toggleAllSkillSet();
});

When('User unchecks the Low-Skilled checkbox', async function () {
    await experiencePage.uncheckLowSkilled();
});

Then('All skill set checkboxes (High, Low, Mid-Skilled) should be automatically selected', async function () {
    const areChecked = await experiencePage.verifySkillsAutoSelected();
    expect(areChecked).toBeTruthy();
});

When('User clicks on the Save button for Experience', async function () {
    await experiencePage.handleBrowserDialog();
    await experiencePage.clickSave();

    this.attach(JSON.stringify({
        ActionType: 'NEW EXPERIENCE ENTRY (ADD)',
        CompanyName: 'Nilkamal Furniture',
        Dates: 'Dynamic (From 1 year prior to Join Date up to Join Date - 1)',
        Designation: 'finance regional manager',
        SkillsSelected: 'All (High, Low, Mid-Skilled)',
        HRVerified: 'Checked'
    }, null, 2), 'application/json');
});

When('User clicks on the Update button for Experience', async function () {
    await experiencePage.handleBrowserDialog();
    await experiencePage.clickUpdate();

    this.attach(JSON.stringify({
        ActionType: 'EXPERIENCE UPDATE FLOW',
        ChangesMade: {
            CompanyModifiedTo: 'Rayat School',
            LowSkilledCheckbox: 'Unchecked',
            HRVerifiedStatus: 'Toggled/Unchecked in subsequent step'
        }
    }, null, 2), 'application/json');
});

When('User clicks on the Edit icon in Experience grid', async function () {
    await experiencePage.clickEdit();
});

When('User handles the browser confirmation dialog', async function () {
    // Dialog listener is installed immediately before Save/Update.
});

When('User clicks on the Cancel button for Experience', async function () {
    await experiencePage.clickCancel();
});

Then('A success popup with message {string} should appear for Experience', async function (expectedMsg) {
    const msg = await experiencePage.getPopupMessage(expectedMsg);
    expect(msg.trim()).toContain(expectedMsg);
});

Then('User clicks the {string} button on the Experience popup', async function (btnText) {
    if (await experiencePage.okButton.isVisible().catch(() => false)) {
        await experiencePage.okButton.click();
        return;
    }

    const namedButton = this.page.getByRole('button', { name: btnText, exact: false }).first();
    if (await namedButton.isVisible().catch(() => false)) await namedButton.click();
});

Then('User verifies the saved experience details match on the UI for {string}', async function (companyName) {
    const identityNumber = this.persistedExperienceIdentityNumber || '';
    const found = await experiencePage.verifyExperienceDetails(companyName, identityNumber);
    expect(found).toBeTruthy();
});