const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const DocumentPage = require('../../pages/document');
const path = require('path');
const fs = require('fs');

When('User navigates to Document tab', async function () {
    this.documentPage = new DocumentPage(this.page);
    await this.documentPage.navigateToDocument();
});

When('User clicks on Create New Document tab', async function () {
    await this.documentPage.clickCreate();
});

Then('User should see valid file format text {string} is visible', async function (expectedText) {
    await expect(this.documentPage.validFormatText).toBeVisible();
    const text = await this.documentPage.validFormatText.textContent();
    expect(text).toContain(expectedText);
});

Then('User should see Save and Cancel buttons are visible', async function () {
    await expect(this.documentPage.saveBtn).toBeVisible();
    await expect(this.documentPage.cancelBtn).toBeVisible();
});

When('User clicks on Save Document button', async function () {
    await this.documentPage.clickSave();
});

When('User clicks on Update Document button', async function () {
    await this.documentPage.clickUpdate();
});

Then('User should see document popup message {string}', async function (expectedMessage) {
    const message = await this.documentPage.getPopupMessage();
    expect(message.trim()).toContain(expectedMessage);
});

Then('User clicks OK on document popup', async function () {
    await this.documentPage.handlePopup();
});

When('User selects Document Category as {string}', async function (categoryName) {
    if (categoryName === 'Salary') {
        await this.documentPage.selectCategory(this.documentPage.isCLMS56() ? { label: categoryName } : '9');
    } else if (categoryName === 'Permanent address proof') {
        await this.documentPage.selectCategory(this.documentPage.isCLMS56() ? { label: categoryName } : '1');
    } else {
        await this.documentPage.selectCategory({ label: categoryName });
    }
});

When('User selects Document Type as {string}', async function (docType) {
    await this.documentPage.selectDocumentType(docType);
});

When('User uploads invalid file format with .xlsx extension', async function () {
    const fileName = 'contractor_employee.xlsx';
    const absolutePath = path.resolve(__dirname, '../../testdata', fileName);
    if (!fs.existsSync(absolutePath)) {
        fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
        fs.writeFileSync(absolutePath, 'dummy text content');
    }
    await this.documentPage.uploadFile(fileName);
});

When('User uploads a valid file {string}', async function (fileName) {
    await this.documentPage.uploadFile(fileName);
});

Then('User verifies document details in the list table', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Saved Identity proof / Passport document row was not found').not.toBeNull();
});

When('User captures current document details as old details', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Identity proof / Passport document row was not found').not.toBeNull();
    const cells = row.locator('td');
    this.oldDetails = {
        category: (await cells.nth(0).textContent().catch(() => '') || '').trim(),
        type: (await cells.nth(1).textContent().catch(() => '') || '').trim(),
        date: (await cells.nth(2).textContent().catch(() => '') || '').trim()
    };
});

When('User checks if edit pencil icon is visible and clicks on it', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Document row for edit was not found').not.toBeNull();
    await this.documentPage.clickEdit(row);
});

Then('User verifies updated document details in the list table and generates comparison report', async function () {
    const row = await this.documentPage.getDocumentRow('Permanent address proof', 'Passport');
    expect(row, 'Updated Permanent address proof / Passport document row was not found').not.toBeNull();

    const cells = row.locator('td');
    const newCategory = (await cells.nth(0).textContent().catch(() => '') || '').trim();
    const newType = (await cells.nth(1).textContent().catch(() => '') || '').trim();
    const newDate = (await cells.nth(2).textContent().catch(() => '') || '').trim();

    expect(newCategory).toContain('Permanent address proof');
    expect(newType).toContain('Passport');

    const oldDetails = this.oldDetails || {};
    console.log('\n==================================================');
    console.log('         DOCUMENT UPDATE COMPARISON REPORT          ');
    console.log('==================================================');
    console.log('| Field           | Old Details          | New Details          |');
    console.log('|-----------------|----------------------|----------------------|');
    console.log(`| Document Cat.   | ${(oldDetails.category || '').padEnd(20)} | ${newCategory.padEnd(20)} |`);
    console.log(`| Document Type   | ${(oldDetails.type || '').padEnd(20)} | ${newType.padEnd(20)} |`);
    console.log(`| Date / File     | ${(oldDetails.date || '').padEnd(20)} | ${newDate.padEnd(20)} |`);
    console.log('==================================================\n');
});

When('User checks if delete icon is visible and clicks on it', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Document row for delete cancellation was not found').not.toBeNull();

    let dialogHandled = false;
    const dialogPromise = new Promise(resolve => {
        this.page.once('dialog', async dialog => {
            dialogHandled = true;
            await dialog.dismiss().catch(() => {});
            resolve(true);
        });
    });

    await this.documentPage.clickDelete(row);

    await Promise.race([
        dialogPromise,
        new Promise(resolve => setTimeout(resolve, 1200))
    ]);

    if (!dialogHandled) {
        await this.documentPage.clickSweetAlertCancel();
    }
    await this.documentPage.waitForPopupOrLoad();
});

Then('User verifies document details still exist in the list table', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Document row unexpectedly disappeared after cancellation').not.toBeNull();
});

When('User clicks on delete icon again and accepts the alert', async function () {
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Document row for delete confirmation was not found').not.toBeNull();

    let dialogHandled = false;
    const dialogPromise = new Promise(resolve => {
        this.page.once('dialog', async dialog => {
            dialogHandled = true;
            await dialog.accept().catch(() => {});
            resolve(true);
        });
    });

    await this.documentPage.clickDelete(row);

    await Promise.race([
        dialogPromise,
        new Promise(resolve => setTimeout(resolve, 1200))
    ]);

    if (!dialogHandled) {
        await this.documentPage.clickSweetAlertConfirm();
    }
    await this.documentPage.waitForPopupOrLoad();
});

Then('User verifies document details are removed from the list table', async function () {
    await this.page.waitForTimeout(this.documentPage.isCLMS56() ? 1500 : 1000);
    const row = await this.documentPage.getDocumentRow('Identity proof', 'Passport');
    expect(row, 'Deleted Identity proof / Passport document row is still present').toBeNull();
});