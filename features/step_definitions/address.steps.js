const { When, Then } = require('@cucumber/cucumber');
const { AddressPage } = require('../../pages/address.js'); 
const { ContractorEmployeeDetailsPage } = require('../../pages/mastermodule/contractorEmployeeDetails.js');

When('User clicks on the "Address" tab', async function () {
    const addressPage = new AddressPage(this.page);

    if (addressPage.isCLMS56()) {
        await addressPage.waitForCLMS56AddressReady();

        const employeeRows = this.page.locator('table tbody tr');
        await employeeRows.first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});

        const tab = await addressPage.getCLMS56FirstVisible([
            '#lnkEmployeeAddress',
            'a#lnkEmployeeAddress',
            '[role="tab"]:has-text("Address")',
            'a.nav-link:has-text("Address")',
            'a.nav-tab:has-text("Address")',
            'a[href*="Address" i]',
            'button:has-text("Address")'
        ], 20000);
        if (!tab) throw new Error('CLMS 5.6 Address tab was not attached or visible after employee details were ready.');

        await tab.scrollIntoViewIfNeeded();
        await tab.click();
        await addressPage.waitForCLMS56AddressReady();
        return;
    }

    await addressPage.clickAddressTab();
});

When('User leaves address fields blank and clicks on the Save button', async function () {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.clearCLMS56AddressForm();
        await addressPage.clickCLMS56SaveOrUpdate();
        return;
    }
    await addressPage.clickSave();
});

When('User enters Permanent Address details {string} and pincode {string}', async function (address1, pincode) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.fillCLMS56PermanentAddress(address1, pincode);
        return;
    }
    await addressPage.fillPermanentAddress(address1, pincode);
});

When('User updates Permanent Address details {string} and pincode {string}', async function (address1, pincode) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.fillCLMS56PermanentAddress(address1, pincode);
        return;
    }
    await addressPage.fillPermanentAddress(address1, pincode);
});

When('User selects Country {string}, State {string}, and City {string}', async function (country, state, city) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.selectCLMS56PermanentDropdowns(country, state, city);
        return;
    }
    await addressPage.selectPermanentDropdowns(country, state, city);
});

When('User selects current date in Permanent Address Effective From calendar', async function () {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.selectCLMS56EffectiveFromCurrentDate();
        this.contractorEmployeeDetailsPage = new ContractorEmployeeDetailsPage(this.page);
        this.contractorEmployeeDetailsPage.saveButton = this.page.locator('#btnSaveEmployeeAddress, #btnUpdateEmployeeAddress').first();
        return;
    }
    await addressPage.selectEffectiveFromCurrentDate();
});

When('User checks the "Same As Permanent Address" checkbox', async function () {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.toggleCLMS56SameAsPermanentCheckbox();
        return;
    }
    await addressPage.toggleSameAsPermanentCheckbox();
});

Then('Current Address fields should match with Permanent Address details {string}', async function (address1) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.verifyCLMS56CopiedAddressData(address1);
        return;
    }
    await addressPage.verifyCopiedAddressData(address1);
});

When('User clicks on the Save button for Address', async function () {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.clickCLMS56SaveOrUpdate();
        return;
    }
    await addressPage.clickSave();
});

Then('User verifies the saved address details match on the UI {string}', async function (address1) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.verifyCLMS56CopiedAddressData(address1);
        return;
    }
    await addressPage.verifyCopiedAddressData(address1);
});

Then('A success popup with message {string} should appear', async function (expectedMessage) {
    const addressPage = new AddressPage(this.page);
    if (addressPage.isCLMS56()) {
        await addressPage.verifyCLMS56PopupMessage(expectedMessage);
        return;
    }

    await addressPage.verifyPopupMessage(expectedMessage);
});