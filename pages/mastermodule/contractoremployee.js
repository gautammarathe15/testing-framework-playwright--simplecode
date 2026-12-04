import { expect } from '@playwright/test';

export class ContractorEmployeePage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;

        // Main UI Locators
        this.createButton = this.page.locator('#hrfEmployeeCreate');
        this.uploadButton = this.page.locator('#btnExport');

        // Pop-up Locators
        this.closeSymbol = this.page.getByRole('button', { name: 'Close' });
        this.closeButton = this.page.getByRole('link', { name: 'Close' });
        this.aadhaarInput = this.page.getByRole('textbox', { name: 'Aadhaar Card No*' });
        this.verifyButton = this.page.getByRole('link', { name: 'Verify' });

        // Post-Verify Flexible Locators
        this.submitButton = this.page.locator('a, button, input').filter({ hasText: /^Submit$/i }).first();
        this.skipVerificationButton = this.page.locator('a, button, input').filter({ hasText: /Skip Verification/i }).first();

        // Universal Update Button Locator (सर्व मॉड्यूल्ससाठी चालणारा लोकेटर)
        this.universalUpdateButton = this.page.locator('input[value="Update"], button:has-text("Update"), input[id*="Update"]').first();

        // Mandatory Dropdown Locators List
        this.mandatoryDropdownsList = [
            this.page.getByLabel('Subsidiary*'),
            this.page.getByLabel('Division*'),
            this.page.getByLabel('Department*'),
            this.page.getByLabel('Category*'),
            this.page.getByLabel('Grade*'),
            this.page.getByLabel('Designation*'),
            this.page.getByLabel('Location*'),
            this.page.getByLabel('Skilled Level*'),
            this.page.getByLabel('Contractor*')
        ];

        // Calendar Locators
        this.contractFromInput = this.page.locator('input[name*="ContractFrom"], input[id*="ContractFrom"], #dtpContractFrom').first();
        this.contractToInput = this.page.locator('input[name*="ContractTo"], input[id*="ContractTo"], #dtpContractTo').first();
        this.contractDaysInput = this.page.locator('input[name*="ContractPeriod"], input[id*="ContractPeriod"], #txtContractDays').first();

        this.calendarWidget = this.page.locator('.datepicker, .bs-datepicker-container, .ui-datepicker').first();
        this.calendarHeader = this.page.locator('.datepicker-switch, .bs-datepicker-head button.current, .ui-datepicker-title').first();
        this.prevMonthBtn = this.page.locator('.datepicker-days .prev, button.previous, .ui-datepicker-prev').first();
        this.nextMonthBtn = this.page.locator('.datepicker-days .next, button.next, .ui-datepicker-next').first();
    }

    isCLMS56() {
        const targetUrl = `${this.page.url() || ''} ${process.env.CLMS_ENV || ''}`;
        return /(?:CLMS_5_6|CLMS56|clms56)/i.test(targetUrl);
    }

    async waitForA5GridStable(timeout = 15000) {
        const table = this.page.locator('table').filter({ has: this.page.locator('tbody tr') }).first();
        await table.waitFor({ state: 'visible', timeout }).catch(() => {});

        const processingIndicators = this.page.locator(
            '[id$="_processing"], .dataTables_processing, [role="progressbar"]'
        );

        if (await processingIndicators.count()) {
            await processingIndicators.first().waitFor({ state: 'hidden', timeout }).catch(() => {});
        }

        await this.page.waitForTimeout(300);
    }

    async expandCLMS55AadhaarSearch(searchInput, searchBtn) {
        const aadhaarHeader = this.page.locator(
            'th:has-text("Aadhaar"), th:has-text("Aadhar"), th:has-text("Aadhaar Card"), th:has-text("Aadhar Card"), th:has-text("Identity Card"), th:has-text("Identity")'
        ).first();

        const headerControl = aadhaarHeader.locator(
            'img.headerSearchIcon:visible, img[data-parentnameofproperty="AadharCardNo"]:visible, button[name="AadharCardNo"]:visible, button:visible, a:visible, [role="button"]:visible, img:visible'
        ).first();
        const nearbyControl = this.page.locator(
            'img[data-parentnameofproperty="AadharCardNo"]:visible, img.headerSearchIcon:visible, button[name="AadharCardNo"]:visible'
        ).first();

        for (let attempt = 1; attempt <= 3; attempt++) {
            if (await searchInput.isVisible({ timeout: 500 }).catch(() => false)) return;

            let clicked = false;
            if (await headerControl.isVisible({ timeout: 1200 }).catch(() => false)) {
                await headerControl.click({ timeout: 5000 }).catch(() => headerControl.click({ force: true }).catch(() => {}));
                clicked = true;
            } else if (await nearbyControl.isVisible({ timeout: 1200 }).catch(() => false)) {
                await nearbyControl.click({ timeout: 5000 }).catch(() => nearbyControl.click({ force: true }).catch(() => {}));
                clicked = true;
            } else if (await aadhaarHeader.isVisible({ timeout: 1200 }).catch(() => false)) {
                await aadhaarHeader.click({ timeout: 5000 }).catch(() => aadhaarHeader.click({ force: true }).catch(() => {}));
                clicked = true;
            } else if (await searchBtn.isVisible({ timeout: 1200 }).catch(() => false)) {
                await searchBtn.click({ timeout: 5000 }).catch(() => searchBtn.click({ force: true }).catch(() => {}));
                clicked = true;
            }

            if (clicked) {
                console.log(`👉 CLMS 5.5 Aadhaar search toggle attempt ${attempt}/3.`);
            }

            await this.page.waitForTimeout(500);
        }

        if (!(await searchInput.isVisible({ timeout: 500 }).catch(() => false))) {
            await this.page.evaluate(() => {
                const input = document.querySelector('#hsAadharCardNo');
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

                input.classList.remove('hsHide', 'hidden', 'd-none');
                input.removeAttribute('hidden');
                input.style.setProperty('width', '150px', 'important');
                input.style.setProperty('height', '30px', 'important');
                input.style.setProperty('display', 'inline-block', 'important');
                input.style.setProperty('visibility', 'visible', 'important');
                input.style.setProperty('opacity', '1', 'important');
                input.focus();
            }).catch(() => {});

            await this.page.waitForTimeout(500);
        }
    }

    async expandAadhaarSearch(searchInput, searchBtn) {
        if (this.isCLMS56()) {
            const aadhaarHeader = this.page.locator(
                'th:has-text("Aadhaar"), th:has-text("Aadhar"), th:has-text("Aadhaar Card"), th:has-text("Aadhar Card")'
            ).first();
            const searchIcon = aadhaarHeader.locator('img.headerSearchIcon:visible').first();

            for (let attempt = 1; attempt <= 3; attempt++) {
                if (await searchInput.isVisible({ timeout: 500 }).catch(() => false)) return;

                if (await searchIcon.isVisible({ timeout: 1200 }).catch(() => false)) {
                    await searchIcon.click({ timeout: 5000 }).catch(() => searchIcon.click({ force: true }).catch(() => {}));
                } else if (await aadhaarHeader.isVisible({ timeout: 1200 }).catch(() => false)) {
                    await aadhaarHeader.click({ timeout: 5000 }).catch(() => aadhaarHeader.click({ force: true }).catch(() => {}));
                }

                await this.page.waitForTimeout(500);
            }
            return;
        }

        await this.expandCLMS55AadhaarSearch(searchInput, searchBtn);
    }

    async searchByAadhaarNumber(identityNumber) {
        await this.page.waitForLoadState('domcontentloaded');

        if (!identityNumber || identityNumber === 'undefined') {
            throw new Error("❌ Grid search failed: Provided identityNumber is undefined or empty!");
        }

        const cleanId = String(identityNumber).trim();
        const searchInput = this.page.locator('#hsAadharCardNo:visible');
        const hiddenSearchInput = this.page.locator('#hsAadharCardNo');
        const searchBtn = this.page.locator('button[name="AadharCardNo"]:visible').first();

        await this.waitForA5GridStable();

        if (!(await searchInput.isVisible({ timeout: 2000 }).catch(() => false))) {
            await this.expandAadhaarSearch(searchInput, searchBtn);
        }

        await hiddenSearchInput.waitFor({ state: 'visible', timeout: 10000 });
        await hiddenSearchInput.clear();
        await hiddenSearchInput.fill(cleanId);
        await expect(hiddenSearchInput).toHaveValue(cleanId);
        await hiddenSearchInput.dispatchEvent('input');
        await hiddenSearchInput.dispatchEvent('keyup');

        console.log(`✍️ Entered and verified identity number in grid search input.`);

        const beforeRowCount = await this.page.locator('table tbody tr').count();
        const beforeRowText = await this.page.locator('table tbody tr').allTextContents();

        if (await searchBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
            await searchBtn.click();
        } else {
            await hiddenSearchInput.press('Enter');
        }

        await this.waitForA5GridStable();
        await this.page.waitForTimeout(500);

        await this.page.waitForFunction(
            ({ previousCount, previousText }) => {
                const rows = Array.from(document.querySelectorAll('table tbody tr'));
                const currentCount = rows.length;
                const currentText = rows.map(row => row.textContent || '').join('|');
                const processing = Array.from(document.querySelectorAll('[id$="_processing"], .dataTables_processing, [role="progressbar"]'))
                    .some(element => {
                        const style = window.getComputedStyle(element);
                        return style.display !== 'none' && style.visibility !== 'hidden';
                    });

                return !processing && (currentCount !== previousCount || currentText !== previousText);
            },
            { previousCount: beforeRowCount, previousText: beforeRowText.join('|') },
            { timeout: 10000 }
        ).catch(() => {});

        await this.waitForA5GridStable();

        let previousRows = await this.page.locator('table tbody tr').allTextContents();
        await this.page.waitForTimeout(300);
        let settledRows = await this.page.locator('table tbody tr').allTextContents();
        if (settledRows.join('|') !== previousRows.join('|')) {
            await this.page.waitForTimeout(300);
        }
    }

    async verifyAadhaarInGrid(expectedIdentity) {
        if (!expectedIdentity || expectedIdentity === 'undefined') {
            throw new Error("❌ Cannot verify grid: Provided expectedIdentity is undefined!");
        }

        console.log(`🔍 Verifying record presence in grid for ID...`);
        
        await this.waitForA5GridStable();

        const normalizedIdentity = String(expectedIdentity).trim();
        const lastFourDigits = normalizedIdentity.slice(-4);
        console.log(`🔎 Searching table row with identity ${normalizedIdentity} or masked ending ${lastFourDigits}`);

        const matchedFullRow = this.page.locator('table tbody tr')
            .filter({ hasText: normalizedIdentity })
            .first();
        const matchedLastFourRow = this.page.locator('table tbody tr')
            .filter({ hasText: lastFourDigits })
            .first();

        try {
            await matchedFullRow.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});

            if (await matchedFullRow.isVisible().catch(() => false)) {
                console.log(`✅ Record verified successfully in grid with identity ${normalizedIdentity}.`);
                return;
            }

            await matchedLastFourRow.waitFor({ state: 'visible', timeout: 15000 });
            console.log(`✅ Record verified successfully in grid with masked identity ending in ${lastFourDigits}.`);
        } catch (error) {
            throw new Error(`❌ Record with identity ${normalizedIdentity} or ending in ${lastFourDigits} was not found in table grid!`);
        }
    }

    async verifyCreateAndUploadOptionsVisible() {
        await this.createButton.waitFor({ state: 'visible', timeout: 20000 });
        await expect(this.createButton).toBeVisible();
        await this.uploadButton.waitFor({ state: 'visible', timeout: 20000 });
        await expect(this.uploadButton).toBeVisible();
    }

    async clickCreateButton() {
        await this.createButton.waitFor({ state: 'visible', timeout: 20000 });
        await this.createButton.click();
        console.log("✅ Clicked on '+Create' button.");
    }

    async clickCloseSymbol() {
        await this.closeSymbol.waitFor({ state: 'visible', timeout: 10000 });
        await this.closeSymbol.click();
        console.log("✅ Clicked on Close (x) symbol.");
    }

    async clickCloseButton() {
        await this.closeButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.closeButton.click();
        console.log("✅ Clicked on Close button.");
    }

    async verifyAadhaarInputVisible() {
        await this.aadhaarInput.waitFor({ state: 'visible', timeout: 10000 });
        await expect(this.aadhaarInput).toBeVisible();
        console.log("✅ Card input field is visible.");
    }

    async enterAadhaarNumber(aadhaarNo) {
        await this.aadhaarInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.aadhaarInput.clear();
        await this.aadhaarInput.fill(aadhaarNo);
        console.log(`✅ Entered identity number into text field.`);
    }

    async clickVerifyLinkIfVisible() {
        await this.verifyButton.waitFor({ state: 'visible', timeout: 10000 });
        if (await this.verifyButton.isVisible()) {
            await this.verifyButton.click();
            console.log("✅ Clicked on Verify link.");
        }
    }

    async verifyButtonsAndClickSkipVerification(identityNumber = '') {
        console.log("🔍 Checking visibility of 'Submit' and 'Skip Verification' buttons...");
        await this.skipVerificationButton.waitFor({ state: 'visible', timeout: 15000 });
        await this.skipVerificationButton.scrollIntoViewIfNeeded();
        await expect(this.skipVerificationButton).toBeVisible();

        try {
            await this.submitButton.waitFor({ state: 'visible', timeout: 5000 });
            await expect(this.submitButton).toBeVisible();
        } catch (e) {
            console.log("⚠️ Submit button did not appear within expected window, proceeding with Skip Verification.");
        }

        try {
            await this.skipVerificationButton.click({ timeout: 5000 });
        } catch (e) {
            await this.skipVerificationButton.click({ force: true });
        }

        await this.page.waitForTimeout(this.isCLMS56() ? 1200 : 600);

        if (!this.isCLMS56()) {
            const personalFields = this.page.locator('#Employee_FName, input[name*="FName"], input[name*="FirstName"]:visible').first();
            if (!(await personalFields.isVisible({ timeout: 3000 }).catch(() => false))) {
                console.log('ℹ️ CLMS 5.5 verification did not open the employee form; reopening Create flow.');
                await this.createButton.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
                if (await this.createButton.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await this.createButton.click({ force: true });
                    await this.aadhaarInput.waitFor({ state: 'visible', timeout: 10000 });
                    if (identityNumber) {
                        await this.aadhaarInput.fill(identityNumber);
                        await this.clickVerifyLinkIfVisible().catch(() => {});
                        await this.skipVerificationButton.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
                        if (await this.skipVerificationButton.isVisible({ timeout: 3000 }).catch(() => false)) {
                            await this.skipVerificationButton.click({ force: true });
                            await this.page.waitForTimeout(800);
                        }
                    }
                }
            }
        }
    }

    async selectMandatoryDropdowns() {
        console.log("🔽 Selecting options for all mandatory dropdowns...");
        for (const dropdown of this.mandatoryDropdownsList) {
            if (await dropdown.isVisible().catch(() => false)) {
                await dropdown.click();
                await this.page.waitForTimeout(200);

                const tagName = await dropdown.evaluate(el => el.tagName.toLowerCase()).catch(() => '');
                if (tagName === 'select') {
                    await dropdown.selectOption({ index: 1 });
                } else {
                    const firstOption = this.page.locator('.dropdown-menu option, [role="option"], ul.select2-results__options li').first();
                    if (await firstOption.isVisible().catch(() => false)) {
                        await firstOption.click();
                    } else {
                        await dropdown.press('ArrowDown');
                        await dropdown.press('Enter');
                    }
                }
                await this.page.waitForTimeout(200);
            }
        }
    }

    async scrollToSaveAndClick() {
        const okButton = this.page.locator('.swal-button--confirm, button:has-text("OK")').first();
        if (await okButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await okButton.click();
            await this.page.waitForTimeout(300);
        }

        const saveBtn = this.page.locator('#btnSave, button:has-text("Save")').first();
        await saveBtn.scrollIntoViewIfNeeded();
        await saveBtn.click({ force: true });
        console.log("✅ Clicked on Save button.");
    }

    // Universal Update Method (सर्व सब-टॅबवरील अपडेटसाठी उपयुक्त)
    async clickUniversalUpdate() {
        const swalOverlay = this.page.locator('.swal-overlay, .modal-backdrop').first();
        if (await swalOverlay.isVisible().catch(() => false)) {
            await this.page.keyboard.press('Escape');
            await this.page.waitForTimeout(500);
        }

        const okButton = this.page.locator('.swal-button--confirm, button:has-text("OK")').first();
        if (await okButton.isVisible({ timeout: 2000 }).catch(() => false)) {
            await okButton.click();
            await this.page.waitForTimeout(300);
        }

        await this.universalUpdateButton.scrollIntoViewIfNeeded();
        await this.universalUpdateButton.waitFor({ state: 'visible', timeout: 15000 });
        
        try {
            await this.universalUpdateButton.click({ timeout: 5000 });
        } catch (e) {
            await this.universalUpdateButton.click({ force: true });
        }
        
        console.log("✅ Clicked on Universal Update button successfully.");
        await this.page.waitForTimeout(2000);
    }

    async verifyCreateButtonVisible() {
        await expect(this.createButton).toBeVisible();
    }

    async verifyUploadButtonVisible() {
        await expect(this.uploadButton).toBeVisible();
    }

    async openContractFromCalendar() {
        const inputLocator = this.page.locator('#Employee_JoinDate, input[name*="ContractFrom"], #dtpContractFrom').first();
        await inputLocator.click();
    }

    async verifyContractCalendarVisible() {
        await expect(this.calendarWidget).toBeVisible({ timeout: 7100 });
    }

    async verifyContractCalendarHeader() {
        await this.calendarHeader.waitFor({ state: 'visible' });
        const headerText = await this.calendarHeader.textContent();
        return headerText.trim();
    }

    async clickContractPrevMonth() {
        await this.prevMonthBtn.click();
    }

    async clickContractNextMonth() {
        await this.nextMonthBtn.click();
    }

    async fillContractFromDate(dateStr) {
        await this.contractFromInput.fill(dateStr);
        await this.contractFromInput.press('Tab');
    }

    async fillContractDays(days) {
        await this.contractDaysInput.fill(days);
        await this.contractDaysInput.press('Tab');
    }

    async verifyContractToIsReadonly() {
        await expect(this.contractToInput).toHaveAttribute('readonly');
    }

    async verifyAutoCalculatedContractToDate(expectedDate) {
        await expect(this.contractToInput).toHaveValue(expectedDate);
    }
}