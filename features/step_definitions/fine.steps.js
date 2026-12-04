const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const DisciplinaryPage = require('../../pages/fine.js');

async function getLatestCreatedEmployeeModule() {
    return import('../../utilities/latestCreatedEmployee.js');
}

function isCLMS56(world) {
    let configuredUrl = '';
    try { configuredUrl = require('../../utilities/environmentConfig').resolveAppUrl(); } catch (error) {}
    return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
        `${world.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
    );
}

async function createFineEmployee(world) {
    const environment = isCLMS56(world) ? 'clms56' : 'clms55';
    const latestEmployeeModule = await getLatestCreatedEmployeeModule();
    const contractorEmployeeModule = await import('../../pages/mastermodule/contractoremployee.js');
    const { ContractorEmployeePage } = contractorEmployeeModule;
    const { ContractorEmployeeDetailsPage } = require('../../pages/mastermodule/contractorEmployeeDetails.js');

    const employeePage = new ContractorEmployeePage(world.page);
    await employeePage.clickCreateButton();

    const identityNumber = '3' + Date.now().toString().slice(-11);
    await employeePage.enterAadhaarNumber(identityNumber);
    await employeePage.clickVerifyLinkIfVisible();
    await employeePage.verifyButtonsAndClickSkipVerification();

    const detailsPage = new ContractorEmployeeDetailsPage(world.page);
    await detailsPage.fillPersonalMandatoryDetails('Fine', 'Automation', 'M', isCLMS56(world) ? '18-11-2001' : '18/11/2001');

    if (isCLMS56(world)) {
        await detailsPage.fillContractPeriodDetails('18-11-2026', 30);
        await detailsPage.selectA5DeploymentDropdowns();
    } else {
        await detailsPage.fillContractPeriodDetails('26-Dec-2025', 365);
        await detailsPage.selectMandatoryDropdowns();
    }

    await detailsPage.scrollToSaveAndClick();
    if (isCLMS56(world)) {
        const successText = world.page.locator('.swal-text, .modal-body, .alert-success').first();
        const visible = await successText.isVisible({ timeout: 7000 }).catch(() => false);
        if (visible) {
            const ok = world.page.locator('.swal-button--confirm, button:has-text("OK"), button:has-text("Ok")').first();
            if (await ok.isVisible({ timeout: 3000 }).catch(() => false)) await ok.click({ force: true }).catch(() => {});
        } else {
            await world.page.waitForTimeout(3000);
        }
    } else {
        await detailsPage.verifySaveSuccess();
    }

    latestEmployeeModule.persistLatestCreatedEmployee(identityNumber, environment);
    world.fineEmployeeIdentityNumber = identityNumber;
    world.createdIdentityNumber = identityNumber;
    world.createdAadhaar = identityNumber;
    world.generatedAadhaar = identityNumber;
    world.featureEmployeeSearchValue = identityNumber;
    console.log(`✅ Created and persisted fresh Fine employee ${identityNumber} for ${environment}.`);
    return identityNumber;
}

When('User creates and selects a separate employee for Fine', { timeout: 120000 }, async function () {
    this.disciplinaryPage = new DisciplinaryPage(this.page);
    const identityNumber = await createFineEmployee(this);

    await this.page.goto(
        `${require('../../utilities/environmentConfig').resolveAppUrl()}/Employee/Index`,
        { waitUntil: 'domcontentloaded', timeout: 30000 }
    ).catch(() => {});

    const latestEmployeeModule = await getLatestCreatedEmployeeModule();
    const environment = isCLMS56(this) ? 'clms56' : 'clms55';
    const persisted = latestEmployeeModule.getLatestCreatedEmployee(environment);
    const persistedIdentity = String(persisted?.identityNumber || '').trim();
    if (!persistedIdentity) throw new Error(`No persisted dynamic Fine employee identity exists for ${environment}.`);
    if (persistedIdentity !== identityNumber) throw new Error(`Persisted Fine identity ${persistedIdentity} does not match fresh employee ${identityNumber}.`);

    await this.disciplinaryPage.searchAndSelectPersistedEmployee(persistedIdentity);
});

Given('User clicks on the Fine Option menu', async function () {
    await this.disciplinaryPage.navigateToDisciplinary();
});

When('User clicks on the create disciplinary option', async function () {
    await this.disciplinaryPage.clickCreate();
});

When('User extracts date from employee to date and sets it as Date of Offence', async function () {
    await this.disciplinaryPage.setDateOfOffenceFromToDate();
});

When('User selects Code of Misconduct as Failure to Act', async function () {
    await this.disciplinaryPage.selectCodeOfMisconduct("2");
});

When('User fills the Code of Misconduct details as {string}', async function (issueText) {
    await this.disciplinaryPage.fillIssueDetails(issueText);
});

When('User enters Action taken as MR. MARATHE', async function () {
    await this.disciplinaryPage.fillActionTaken("MR. MARATHE");
});

When('User selects the current month in ForMonth', async function () {
    await this.disciplinaryPage.selectCurrentMonth();
});

When('User clicks on the Save Disciplinary Action button', async function () {
    await this.disciplinaryPage.clickSave();
});

Then('User should see the validation popup with message {string}', async function (expectedMessage) {
    const message = await this.disciplinaryPage.getPopupMessage();
    expect(message.trim()).toContain(expectedMessage);
    await this.disciplinaryPage.handlePopup();
});

Then('User should see successful disciplinary record saved or success message', async function () {
    await this.disciplinaryPage.getPopupMessage();
    await this.disciplinaryPage.handlePopup();
});

Then('User clicks on OK button on the success popup', async function () {
    await this.disciplinaryPage.handlePopup();
});

Then('User should see the saved entry with issue {string} and action taken {string} in the disciplinary table', async function (expectedIssue, expectedAction) {
    const validation = await this.disciplinaryPage.verifyRecordInTable(expectedIssue, expectedAction);
    expect(validation.hasIssue).toBeTruthy();
    expect(validation.hasAction).toBeTruthy();
});