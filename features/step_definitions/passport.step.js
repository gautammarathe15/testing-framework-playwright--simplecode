const { When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const PassportPage = require('../../pages/otherdetailspage/passport');

let passportPage;

When('User enters Passport number {string} with expiry date {string}', async function (passportValue, expiryDate) {
    passportPage = new PassportPage(this.page);

    if (passportPage.isCLMS56()) {
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.locator('body').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    }

    await passportPage.enterPassportDetails(passportValue, expiryDate);
    this.testedPassport = passportValue;
});

When('User clicks on the Update or Save button for Passport', async function () {
    await passportPage.clickUpdate();
});

Then('User should see Passport validation result message {string}', async function (expectedMessage) {
    let actualMessage = await passportPage.getValidationMessage();

    console.log("\n==================================");
    console.log("📋 PASSPORT TEST EXECUTION REPORT:");
    console.log("- Tested Passport     :", this.testedPassport || "(Blank)");
    console.log("- Expected Message    :", expectedMessage);
    console.log("- Actual Message      :", actualMessage);
    console.log("==================================\n");

    if (passportPage.isCLMS56()) {
        const normalize = value => String(value || '').replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();
        const normalizedActual = normalize(actualMessage);
        const normalizedExpected = normalize(expectedMessage);

        if (!normalizedActual) {
            throw new Error(`CLMS 5.6 returned no Passport validation or success result. Expected: ${normalizedExpected}`);
        }

        expect(normalizedActual).toContain(normalizedExpected);
        return;
    }

    // Existing CLMS 5.5 assertion remains unchanged.
    expect(actualMessage).toContain(expectedMessage);
});


Then('User should see Passport validation result message "Passport Number: {string} Is InValid"', async function (invalidPassport) {
    let expectedMessage = `Passport Number: "${invalidPassport}"  Is InValid.`;
    let actualMessage = await passportPage.getValidationMessage();

    console.log("\n==================================");
    console.log("📋 PASSPORT TEST EXECUTION REPORT:");
    console.log("- Tested Passport     :", invalidPassport);
    console.log("- Expected Message    :", expectedMessage);
    console.log("- Actual Message      :", actualMessage);
    console.log("==================================\n");

    if (passportPage.isCLMS56()) {
        const normalize = value => String(value || '').replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();
        const normalizedActual = normalize(actualMessage);
        const normalizedExpected = normalize(expectedMessage);
        if (!normalizedActual) {
            throw new Error(`CLMS 5.6 returned no Passport validation result. Expected: ${normalizedExpected}`);
        }
        expect(normalizedActual).toContain(normalizedExpected);
        return;
    }

    // Existing CLMS 5.5 assertion remains unchanged.
    expect(actualMessage.trim()).toBe(expectedMessage.trim());
});