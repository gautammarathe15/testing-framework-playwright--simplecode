class FinePage {
    constructor(page) {
        this.page = page;
        this.disciplinaryTab = page.locator('#lnkEmployeeDisciplinaryAction');
        this.createBtn = page.locator('#hrfEmployeeDisciplinaryActionCreate');
        this.employeeJoinDateSpan = page.locator('#spnEmployeeJoinDate');
        this.employeeToDateSpan = page.locator('#spnEmployeeToDate');
        this.dateOfOffenceInput = page.locator('#DateOfOffence');
        this.misconductDropdown = page.locator('#OmissionID');
        this.issueInput = page.locator('#Issue');
        this.actionTakenInput = page.locator('[name="ActionTaken"]');
        this.forMonthInput = page.locator('#ForMonth');
        this.saveBtn = page.locator('#btnSaveEmployeeDisciplinaryAction');
        this.swalText = page.locator('.swal-text');
        this.swalOkBtn = page.locator('.swal-button--confirm');
    }

    isCLMS56() {
        let configuredUrl = '';
        try { configuredUrl = require('../utilities/environmentConfig').resolveAppUrl(); } catch (error) {}
        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
            `${this.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
        );
    }

    async searchAndSelectPersistedEmployee(identityNumber) {
        const resolvedIdentity = String(identityNumber || '').trim();
        if (!resolvedIdentity) throw new Error('Fine employee search requires a persisted identity.');

        await this.page.waitForLoadState('domcontentloaded').catch(() => {});

        if (!this.isCLMS56()) {
            const { ContractorEmployeePage } = require('./mastermodule/contractoremployee.js');
            try {
                await new ContractorEmployeePage(this.page).searchByAadhaarNumber(resolvedIdentity);
            } catch (error) {
                console.log(`⚠️ Fine 5.5 standard grid search fallback: ${error.message}`);
                await this.page.evaluate(() => {
                    const input = document.querySelector('#hsAadharCardNo') || document.querySelector('input[name="AadharCardNo"]');
                    if (!input) return;
                    let element = input;
                    while (element) {
                        element.classList.remove('hsHide', 'hidden', 'd-none');
                        element.removeAttribute('hidden');
                        element.style.setProperty('display', 'inline-block', 'important');
                        element.style.setProperty('visibility', 'visible', 'important');
                        element.style.setProperty('opacity', '1', 'important');
                        if (element.tagName === 'TH') break;
                        element = element.parentElement;
                    }
                });
                const fallbackInput = this.page.locator('#hsAadharCardNo');
                await fallbackInput.waitFor({ state: 'visible', timeout: 10000 });
                await fallbackInput.fill(resolvedIdentity);
                await fallbackInput.dispatchEvent('input');
                await fallbackInput.dispatchEvent('keyup');
                await fallbackInput.press('Enter');
                await this.page.waitForTimeout(3000);
            }
        } else {
            const aadhaarHeader = this.page.locator('th:has-text("Aadhaar"), th:has-text("Aadhar")').first();
            await aadhaarHeader.waitFor({ state: 'visible', timeout: 15000 });

            const searchIcon = aadhaarHeader.locator('img.headerSearchIcon:visible, img:visible, button:visible, a:visible').first();
            if (await searchIcon.isVisible({ timeout: 3000 }).catch(() => false)) {
                await searchIcon.click({ force: true });
            } else {
                await aadhaarHeader.click({ force: true });
            }
            await this.page.waitForTimeout(500);

            const gridSearchInput = this.page.locator('#hsAadharCardNo, input[name="AadharCardNo"], input[name*="Aadhar"], input[name*="AadharCard"]').first();
            await this.page.evaluate(() => {
                const input = document.querySelector('#hsAadharCardNo') || document.querySelector('input[name="AadharCardNo"]');
                if (!input) return;
                let element = input;
                while (element) {
                    element.classList.remove('hsHide', 'hidden', 'd-none');
                    element.removeAttribute('hidden');
                    element.style.setProperty('display', 'inline-block', 'important');
                    element.style.setProperty('visibility', 'visible', 'important');
                    element.style.setProperty('opacity', '1', 'important');
                    if (element.tagName === 'TH') break;
                    element = element.parentElement;
                }
            });

            await gridSearchInput.waitFor({ state: 'attached', timeout: 10000 });
            await gridSearchInput.fill(resolvedIdentity.slice(-4));
            await gridSearchInput.dispatchEvent('input');
            await gridSearchInput.dispatchEvent('keyup');

            const searchButton = this.page.locator('button[name="AadharCardNo"]:visible, button[name*="Aadhar"]:visible').first();
            if (await searchButton.isVisible({ timeout: 2000 }).catch(() => false)) {
                await searchButton.click({ force: true });
            } else {
                await gridSearchInput.press('Enter');
            }
            await this.page.waitForTimeout(5000);
        }

        const rows = this.page.locator('table tbody tr:visible');
        const suffix = resolvedIdentity.slice(-4);
        let rowCount = 0;
        for (let attempt = 0; attempt < 8; attempt++) {
            await this.page.waitForTimeout(750);
            rowCount = await rows.count();
            if (rowCount > 0) {
                let found = false;
                for (let index = 0; index < rowCount; index++) {
                    const row = rows.nth(index);
                    const text = await row.innerText().catch(() => '');
                    const html = await row.evaluate(el => el.outerHTML || '').catch(() => '');
                    if (text.includes(resolvedIdentity) || text.includes(suffix) || html.includes(resolvedIdentity) || html.includes(suffix)) {
                        found = true;
                        const editLink = row.locator('a.EditLink, a.fa-pencil, a[title="Edit"], a[href*="Edit"], .fa-edit').first();
                        await editLink.waitFor({ state: 'visible', timeout: 15000 });
                        await editLink.click({ force: true });
                        await this.page.waitForTimeout(2000);
                        return;
                    }
                }
                if (found) return;
            }
        }

        throw new Error(`Fine employee row did not match persisted identity ${resolvedIdentity}; no fallback row was selected.`);
    }

    async navigateToDisciplinary() {
        await this.disciplinaryTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.disciplinaryTab.click();
    }

    async clickCreate() {
        if (this.isCLMS56()) {
            const create = this.page.locator('#hrfEmployeeDisciplinaryActionCreate, a:has-text("Create"), button:has-text("Create")').first();
            await create.waitFor({ state: 'visible', timeout: 15000 });
            await create.click({ force: true });
            await this.page.waitForTimeout(1000);
            return;
        }
        await this.createBtn.waitFor({ state: 'visible', timeout: 15000 });
        await this.createBtn.click();
    }

    async setDateOfOffenceFromToDate() {
        // Ajchya date chya aadhichi valid date sathi Join Date extract karu (e.g., "01-Jan-2025")
        await this.employeeJoinDateSpan.waitFor({ state: 'visible', timeout: 10000 });
        const joinDateText = await this.employeeJoinDateSpan.textContent() || '';
        const trimmedDate = joinDateText.trim(); 
        console.log("--- Extracted Employee Join Date (Valid Past Date): ---", trimmedDate);

        const parts = trimmedDate.split(/[-/]/);
        if (parts.length === 3) {
            const day = parts[0];
            const monthName = parts[1]; // e.g., "Jan"
            const year = parts[2]; // e.g., "2025"

            // 1. Open Date of Offence calendar
            await this.dateOfOffenceInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.dateOfOffenceInput.click();
            await this.page.waitForTimeout(500);

            // 2. Navigate calendar views (Days -> Months -> Years)
            const switchBtn = this.page.locator('.datepicker-days .datepicker-switch');
            if (await switchBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                await switchBtn.click();
                await this.page.waitForTimeout(400);

                const monthSwitch = this.page.locator('.datepicker-months .datepicker-switch');
                if (await monthSwitch.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await monthSwitch.click();
                    await this.page.waitForTimeout(400);

                    // Select Year
                    const yearCell = this.page.locator('.datepicker-years span.year', { hasText: year });
                    if (await yearCell.isVisible({ timeout: 2000 }).catch(() => false)) {
                        await yearCell.click();
                        await this.page.waitForTimeout(400);
                    }
                }

                // Select Month
                const monthCell = this.page.locator('.datepicker-months span.month', { hasText: monthName });
                if (await monthCell.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await monthCell.click();
                    await this.page.waitForTimeout(400);
                }
            }

            // 3. Select Day
            const dayNum = Number.parseInt(day, 10);
            const dayCell = this.page.locator('.datepicker-days tr td.day:not(.old):not(.new)', { hasText: new RegExp(`^${dayNum}$`) }).first();
            if (await dayCell.isVisible({ timeout: 2000 }).catch(() => false)) {
                await dayCell.click();
                await this.page.waitForTimeout(500);
            }
        }
    }

    async selectCodeOfMisconduct(valueOption) {
        if (this.isCLMS56()) {
            const dropdown = this.page.locator('#OmissionID').filter({ visible: true }).first();
            if (await dropdown.count()) {
                await dropdown.evaluate((select) => {
                    const options = Array.from(select.options);
                    const target = options.find(option => /failure|act/i.test(option.text));
                    select.value = target ? target.value : (options[1]?.value || options[0]?.value || '');
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                });
                return;
            }
            const visibleSelect = this.page.locator('select:visible').first();
            await visibleSelect.waitFor({ state: 'visible', timeout: 5000 });
            await visibleSelect.evaluate((select) => {
                if (select.options.length > 1) select.selectedIndex = 1;
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });
            return;
        }
        await this.misconductDropdown.waitFor({ state: 'visible', timeout: 10000 });
        await this.misconductDropdown.selectOption({ value: valueOption });
    }

    async fillIssueDetails(issueText) {
        if (this.isCLMS56()) {
            const input = this.page.getByLabel(/Code of Misconduct Details|Issue/i)
                .or(this.page.locator('#Issue, textarea[name*="Issue"]')).first();
            await input.waitFor({ state: 'visible', timeout: 10000 });
            await input.fill(issueText);
            return;
        }
        await this.issueInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.issueInput.fill(issueText);
    }

    async fillActionTaken(actionText) {
        if (this.isCLMS56()) {
            const input = this.page.getByLabel(/Action Taken/i)
                .or(this.page.locator('[name="ActionTaken"], input[name*="Action"]')).first();
            await input.waitFor({ state: 'visible', timeout: 10000 });
            await input.fill(actionText);
            return;
        }
        await this.actionTakenInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.actionTakenInput.fill(actionText);
    }

    async selectCurrentMonth() {
        if (this.isCLMS56()) {
            const input = this.page.getByLabel(/Month/i)
                .or(this.page.locator('#ForMonth, input[name*="ForMonth"], input[name*="Month"]')).first();
            await input.waitFor({ state: 'visible', timeout: 10000 });
            await input.fill(new Date().toISOString().slice(0, 7));
            await input.dispatchEvent('change');
            return;
        }
        await this.forMonthInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.forMonthInput.scrollIntoViewIfNeeded();
        await this.forMonthInput.click({ force: true });
        await this.page.waitForTimeout(500);

        const currentMonthCell = this.page.locator('.datepicker-months span.month.active, .datepicker-months span.month').first();
        if (await currentMonthCell.isVisible({ timeout: 3000 }).catch(() => false)) {
            await currentMonthCell.click({ force: true });
        }
        await this.page.waitForTimeout(500);
    }

    async clickSave() {
        await this.saveBtn.waitFor({ state: 'visible', timeout: 10000 });
        await this.saveBtn.click();
        await this.page.waitForTimeout(2000);
    }

    async handlePopup() {
        if (await this.swalOkBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await this.swalOkBtn.click({ force: true });
        }
        await this.page.waitForTimeout(1500);
    }

    async verifyRecordInTable(expectedIssue, expectedAction) {
        const tableContainer = this.page.locator('#divEmployeeDisciplinaryAction');
        await tableContainer.waitFor({ state: 'visible', timeout: 15000 });

        const tableText = await tableContainer.textContent();
        const cleanedTableText = tableText ? tableText.replace(/\s+/g, ' ').trim() : '';
        
        return {
            hasIssue: cleanedTableText.toLowerCase().includes(expectedIssue.toLowerCase()),
            hasAction: cleanedTableText.toLowerCase().includes(expectedAction.toLowerCase())
        };
    }

    async getPopupMessage() {
        await this.swalText.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
        return await this.swalText.textContent() || '';
    }
}

module.exports = FinePage;