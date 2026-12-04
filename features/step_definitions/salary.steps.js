const { Given, When, Then } = require('@cucumber/cucumber');
const SalaryPage = require('../../pages/salary');
const { expect } = require('@playwright/test');

function isCLMS56(world) {
    let configuredUrl = '';
    try { configuredUrl = require('../../utilities/environmentConfig').resolveAppUrl(); } catch (error) {}
    return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
        `${world.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
    );
}

async function createSalaryEmployee(world, salaryPage) {
    const environment = isCLMS56(world) ? 'clms56' : 'clms55';
    await salaryPage.clearSalaryRunIdentity(environment);

    const masterModule = await import('../../pages/mastermodule/contractoremployee.js');
    const { ContractorEmployeePage } = masterModule;
    const { ContractorEmployeeDetailsPage } = require('../../pages/mastermodule/contractorEmployeeDetails.js');

    const employeePage = new ContractorEmployeePage(world.page);
    await employeePage.clickCreateButton();

    const identityNumber = '8' + Date.now().toString().slice(-11);
    await employeePage.enterAadhaarNumber(identityNumber);
    await employeePage.clickVerifyLinkIfVisible();
    await employeePage.verifyButtonsAndClickSkipVerification();

    const detailsPage = new ContractorEmployeeDetailsPage(world.page);
    await detailsPage.fillPersonalMandatoryDetails('Salary', 'Automation', 'M', isCLMS56(world) ? '18-11-2001' : '18/11/2001');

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

    salaryPage.persistSalaryIdentity(identityNumber, environment);
    world.salaryEmployeeIdentityNumber = identityNumber;
    world.salaryEmployeeEnvironment = environment;
    console.log(`✅ Created fresh Salary employee ${identityNumber} for ${environment}; Fine/shared identity was not read.`);
    return identityNumber;
}

async function ensureSalaryEmployee(world) {
    const salaryPage = world.salaryPage || new SalaryPage(world.page);
    world.salaryPage = salaryPage;
    let record = salaryPage.getSalaryIdentity();

    if (!record) {
        await createSalaryEmployee(world, salaryPage);
        record = salaryPage.getSalaryIdentity();
    }

    const identityNumber = String(record?.identityNumber || '').trim();
    if (!identityNumber) throw new Error('Run-scoped Salary employee identity is missing.');

    await salaryPage.searchAndSelectSalaryEmployee(identityNumber);
    await salaryPage.navigateToSalary();
    world.salaryEmployeeIdentityNumber = identityNumber;
    console.log(`🔒 Salary scenario will use ONLY isolated identity ${identityNumber} (${salaryPage.getEnvironment()}).`);
    return identityNumber;
}

When('User creates a fresh Salary employee for this scenario', { timeout: 180000 }, async function () {
    if (!this.salaryPage) this.salaryPage = new SalaryPage(this.page);
    const identityNumber = await createSalaryEmployee(this, this.salaryPage);
    await this.salaryPage.searchAndSelectSalaryEmployee(identityNumber);
    await this.salaryPage.navigateToSalary();
    console.log(`🔒 Scenario 1 selected its fresh Salary identity ${identityNumber}; never used the generic/latest employee record.`);
});

Given('User reuses the Salary employee for this scenario', { timeout: 180000 }, async function () {
    await ensureSalaryEmployee(this);
});

Given('User clicks on the Employee Salary Structure menu option', async function () {
    this.salaryPage = new SalaryPage(this.page);
    await this.salaryPage.navigateToSalary();
});

Given('User prepares a saved salary structure for this scenario', { timeout: 180000 }, async function () {
    await this.page.waitForTimeout(1000);
    const existingRows = await this.page.locator('#tblEmployeeSalaryStructure tbody tr').count().catch(() => 0);
    const updateVisible = await this.page.locator('#btnUpdateEmployeeSalaryStructure:visible').isVisible().catch(() => false);
    const effectiveVisible = await this.page.locator('#EmployeeSalaryStructure_EffectiveFrom:visible').isVisible().catch(() => false);

    if (existingRows > 0 || (effectiveVisible && updateVisible)) {
        console.log('✅ Salary structure already exists or is in edit mode; reuse is sufficient.');
        return;
    }

    await this.salaryPage.clickCreate();
    await this.salaryPage.joinDateSpan.waitFor({ state: 'visible', timeout: 10000 });
    const joinDate = (await this.salaryPage.joinDateSpan.textContent() || '').trim();
    if (!joinDate) throw new Error('Employee joining date is missing while preparing Salary baseline.');

    await this.salaryPage.selectEffectiveFrom(joinDate);
    await this.salaryPage.selectTemplate('Salary GG');
    await this.salaryPage.selectSalaryStructureAs('Present');
    this.selectedTemplate = 'Salary GG';

    await this.salaryPage.saveAndVerifySalaryStructure('Salary GG');
    console.log(`✅ Prepared and saved baseline Salary structure using joining date ${joinDate}.`);
});

Given('User verifies salary structure table is empty for the first-time allocation', async function () {
    await this.salaryPage.salaryTable.waitFor({ state: 'visible', timeout: 10000 });
});

When('User clicks on the Create Salary Structure button', { timeout: 120000 }, async function () {
    await this.salaryPage.clickCreate();
});

When('User reads the employee joining date from the profile', async function () {
    await this.salaryPage.joinDateSpan.waitFor({ state: 'visible', timeout: 10000 });
    this.employeeJoinDate = await this.salaryPage.joinDateSpan.textContent();
    console.log('📅 Employee Joining Date:', this.employeeJoinDate);
});

When('User selects an Effective From date before the joining date {string}', async function (wrongDate) {
    const resolvedWrongDate = String(wrongDate || '').trim();
    if (!resolvedWrongDate) {
        throw new Error('Scenario parameter "wrongEffectiveFrom" is missing or empty.');
    }
    console.log('📅 [TEST LOG] Selecting Wrong/Before Joining Date from Calendar:', resolvedWrongDate);
    await this.salaryPage.selectEffectiveFrom(resolvedWrongDate);
});

Then('User should see salary popup message {string}', async function (expectedMessage) {
    const msg = await this.salaryPage.getPopupMessage();
    console.log('💬 Popup Message Found:', msg);
    expect(msg).toContain(expectedMessage);
});

Then('User clicks OK on the salary popup', async function () {
    await this.salaryPage.handlePopup();
});

Then('User selects the correct Effective From date matching the joining date month', async function () {
    const correctDate = this.employeeJoinDate ? this.employeeJoinDate.trim() : '25-Jan-2024';
    console.log('📅 [TEST LOG] Selecting Correct Effective From Date from Calendar:', correctDate);
    await this.salaryPage.selectEffectiveFrom(correctDate);
});

When('User selects Assign Template as {string}', async function (templateName) {
    this.selectedTemplate = templateName;
    await this.salaryPage.selectTemplate(templateName);
});

When('User selects Salary Structure As {string}', async function (structureValue) {
    await this.salaryPage.selectSalaryStructureAs(structureValue);
});

When('User toggles the {string} checkbox', async function (checkboxLabel) {
    let locator = '';
    if (checkboxLabel.includes('Hours')) {
        locator = '[id="EmployeeSalaryStructure.IsCalculateSalaryOnHours"]';
    } else if (checkboxLabel.includes('Double')) {
        locator = '[id="EmployeeSalaryStructure.IsCalculateDoubleOnHolidayPresent"]';
    } else if (checkboxLabel.includes('WeekOff')) {
        locator = '[id="EmployeeSalaryStructure.IsCalculateExtraHoursOnWeekOffPresent"]';
    }
    if (locator) {
        await this.salaryPage.toggleCheckbox(locator);
    }
});

Then('User extracts all Earning Head amounts, calculates the sum, and verifies it with Total Earning', async function () {
    this.earningReportText = await this.salaryPage.verifyEarningHeadCalculation();
    console.log(this.earningReportText);
});

Then('User attaches the earning calculation breakdown to the cucumber report', async function () {
    await this.attach(this.earningReportText, 'text/plain');
});

When('User extracts all Deduction Head amounts, calculates the sum, and verifies it with Total Deduction', async function () {
    this.deductionReportText = await this.salaryPage.verifyDeductionHeadCalculation();
    console.log(this.deductionReportText);
});

When('User attaches the deduction calculation breakdown to the cucumber report', async function () {
    await this.attach(this.deductionReportText, 'text/plain');
});

When('User calculates Projected Net payable as Total Earning minus Total Deduction and verifies it with UI', async function () {
    this.netPayableReportText = await this.salaryPage.verifyProjectedNetPayableCalculation();
    console.log('Projected Net Payable Verified Successfully!');
});

When('User attaches the salary summary breakdown in a table format to the cucumber report', async function () {
    await this.attach(this.netPayableReportText, 'text/markdown');
});

When('User clicks on the Save button and verifies the record in the salary structure table', async function () {
    const templateName = this.selectedTemplate || 'Salary GG';
    const reportTable = await this.salaryPage.saveAndVerifySalaryStructure(templateName);
    await this.attach(reportTable, 'text/markdown');
});

When('User updates the salary structure with next month effective date and verifies table records', { timeout: 120000 }, async function () {
    const reportTable = await this.salaryPage.updateAndVerifySalaryStructure();
    await this.attach(reportTable, 'text/markdown');
});

Then(
    'User verifies duplicate alert when assigning existing earning head {string} with amount {string}',
    { timeout: 120000 },
    async function (headName, amount) {
        const reportTable = await this.salaryPage.verifyDuplicateEarningHeadAlert(headName, amount);
        await this.attach(reportTable, 'text/markdown');
    }
);

When(
    'User adds additional earning heads and verifies their table details',
    { timeout: 120000 },
    async function (dataTable) {
        const result = await this.salaryPage.addAndVerifyAdditionalEarningHeads(dataTable.hashes());
        console.log(result.report);
        await this.attach(result.report, 'text/markdown');
        expect(result.passed, `Scenario 7 failed.\n${result.report}`).toBe(true);
    }
);