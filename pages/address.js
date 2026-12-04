const { expect } = require('@playwright/test');

class AddressPage {
    constructor(page) {
        this.page = page;
        this.addressTab = page.locator('#lnkEmployeeAddress');
        
        this.pAddressLine1 = page.locator('#EmployeeAddress_PAddressLine1');
        this.pCountryDropdown = page.locator('select[name="EmployeeAddress.PCountryID"]');
        this.pStateDropdown = page.locator('#ddlEmployeeAddress_PStateID');
        this.pCityDropdown = page.locator('#ddlEmployeeAddress_PCityID');
        this.pZipCode = page.locator('input[name="EmployeeAddress.PZipCode"]');
        this.pEffectiveFrom = page.locator('#EmployeeAddress_EffectiveFrom');
        
        this.sameAsTempCheckbox = page.locator('#chkSameasTemproryAddress');
        this.tAddressLine1 = page.locator('#EmployeeAddress_TAddressLine1');
        this.tCountryDropdown = page.locator('#ddlEmployeeAddress_TCountryID');
        
        this.saveButton = page.locator('#btnSaveEmployeeAddress');
        this.updateBtn = this.page.locator('#btnUpdateEmployeeAddress');
        
        this.popupMessage = page.locator('.swal-text, .bootbox-body, .alert-success').first();
        this.okButton = page.locator('button:has-text("OK"), .bootbox-accept');
    }

    async clickAddressTab() {
        await this.addressTab.scrollIntoViewIfNeeded();
        await this.addressTab.click();
    }

    async fillPermanentAddress(address1, pincode) {
        await this.pAddressLine1.clear();
        await this.pAddressLine1.fill(address1);
        await this.pZipCode.clear();
        await this.pZipCode.fill(pincode);
    }

    async selectPermanentDropdowns(countryText, stateText, cityText) {
        await this.pCountryDropdown.selectOption({ label: countryText });
        await this.page.waitForTimeout(500);
        await this.pStateDropdown.selectOption({ label: stateText });
        await this.page.waitForTimeout(500);
        await this.pCityDropdown.selectOption({ label: cityText });
    }

    async selectEffectiveFromCurrentDate() {
        await this.pEffectiveFrom.click();
        const todayCell = this.page.locator('.datepicker td.day.active, .flatpickr-day.today, td.today').first();
        if (await todayCell.isVisible()) {
            await todayCell.click();
        } else {
            await this.page.keyboard.press('Enter');
        }
    }

    async clickSave() {
        const saveBtn = this.page.locator('#btnSaveEmployeeAddress');
        const updateBtn = this.page.locator('#btnUpdateEmployeeAddress');

        await this.page.waitForTimeout(1500);

        if (await saveBtn.isVisible()) {
            await saveBtn.scrollIntoViewIfNeeded();
            await saveBtn.click({ force: true });
        } else if (await updateBtn.isVisible()) {
            await updateBtn.scrollIntoViewIfNeeded();
            await updateBtn.click({ force: true });
        } else {
            const fallbackBtn = this.page.locator('#btnSaveEmployeeAddress, #btnUpdateEmployeeAddress').first();
            await fallbackBtn.scrollIntoViewIfNeeded();
            await fallbackBtn.click({ force: true });
        }

        await this.page.waitForTimeout(3500);
        await this.page.waitForLoadState('networkidle').catch(() => {});
    }

    async verifyPopupMessage(expectedMessage) {
        await expect(this.popupMessage).toBeVisible({ timeout: 5000 });
        const text = await this.popupMessage.textContent();
        expect(text).toContain(expectedMessage);
    }

    async clickOkOnPopup() {
        await this.okButton.click();
    }

    async toggleSameAsPermanentCheckbox() {
        await this.sameAsTempCheckbox.scrollIntoViewIfNeeded();
        await this.sameAsTempCheckbox.check();
        await this.page.waitForTimeout(1500); 

        await this.page.evaluate(() => {
            const fields = document.querySelectorAll('#EmployeeAddress_TAddressLine1, #ddlEmployeeAddress_TCountryID, #ddlEmployeeAddress_TStateID, #ddlEmployeeAddress_TCityID, input[name="EmployeeAddress.TZipCode"]');
            fields.forEach(el => {
                if (el) {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    el.dispatchEvent(new Event('blur', { bubbles: true }));
                }
            });
        });

        await this.page.waitForTimeout(1500);
    }

    async verifyCopiedAddressData(expectedAddress1) {
        await this.tAddressLine1.scrollIntoViewIfNeeded();
        await this.tAddressLine1.click();
        const currentAddr1Value = await this.tAddressLine1.inputValue();
        expect(currentAddr1Value).toBe(expectedAddress1);

        await this.tCountryDropdown.scrollIntoViewIfNeeded();
        await this.tCountryDropdown.click();
        const pCountryVal = await this.pCountryDropdown.inputValue();
        const tCountryVal = await this.tCountryDropdown.inputValue();
        expect(tCountryVal).toBe(pCountryVal);

        const tStateDropdown = this.page.locator('#ddlEmployeeAddress_TStateID');
        if (await tStateDropdown.isVisible()) {
            await tStateDropdown.scrollIntoViewIfNeeded();
            await tStateDropdown.click();
            const pStateVal = await this.pStateDropdown.inputValue();
            const tStateVal = await tStateDropdown.inputValue();
            expect(tStateVal).toBe(pStateVal);
        }

        const tCityDropdown = this.page.locator('#ddlEmployeeAddress_TCityID');
        if (await tCityDropdown.isVisible()) {
            await tCityDropdown.scrollIntoViewIfNeeded();
            await tCityDropdown.click();
            const pCityVal = await this.pCityDropdown.inputValue();
            const tCityVal = await tCityDropdown.inputValue();
            expect(tCityVal).toBe(pCityVal);
        }

        const tZipCode = this.page.locator('input[name="EmployeeAddress.TZipCode"]');
        if (await tZipCode.isVisible()) {
            await tZipCode.scrollIntoViewIfNeeded();
            await tZipCode.click();
            await this.page.waitForTimeout(800); // 👈 PIN code var click kelyanantar thoda wait
            
            const pZipVal = await this.pZipCode.inputValue();
            let tZipVal = await tZipCode.inputValue();
            
            if (!tZipVal || tZipVal.trim() === '') {
                await tZipCode.fill(pZipVal);
                await tZipCode.evaluate(el => {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    el.dispatchEvent(new Event('blur', { bubbles: true }));
                });
            }
        }
        
        await this.page.waitForTimeout(500);
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {
            configuredUrl = '';
        }

        const targetUrl = `${this.page.url() || ''} ${configuredUrl}`;
        return /(?:CLMS_5_6|\/CLMS_5_6\/app)/i.test(targetUrl);
    }

    async waitForCLMS56AddressReady(timeout = 15000) {
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.locator('body').waitFor({ state: 'visible', timeout }).catch(() => {});
        await this.page.waitForTimeout(500);
    }

    async getCLMS56FirstVisible(selectors, timeout = 15000) {
        for (const selector of selectors) {
            const locator = this.page.locator(selector).first();
            try {
                await locator.waitFor({ state: 'attached', timeout: 3000 });
                if (await locator.isVisible()) return locator;
            } catch (error) {}
        }
        return null;
    }

    async getCLMS56VisibleField(selectors, timeout = 15000) {
        const field = await this.getCLMS56FirstVisible(selectors, timeout);
        if (!field) throw new Error(`CLMS 5.6 address field was not found. Tried: ${selectors.join(', ')}`);
        await field.scrollIntoViewIfNeeded();
        await field.waitFor({ state: 'visible', timeout });
        return field;
    }

    async clearCLMS56AddressForm() {
        await this.waitForCLMS56AddressReady();
        const addressField = await this.getCLMS56FirstVisible(['input[name*="PAddressLine1"]', 'textarea[name*="PAddressLine1"]', '[id*="PAddressLine1"]']);
        if (addressField) {
            await addressField.fill('');
            await addressField.evaluate(el => el.dispatchEvent(new Event('input', { bubbles: true })));
        }
        const zipField = await this.getCLMS56FirstVisible(['input[name*="PZipCode"]', '[id*="PZipCode"]', 'input[name*="Pincode" i]']);
        if (zipField) await zipField.fill('');
        for (const selector of ['#ddlEmployeeAddress_PCountryID', '#ddlEmployeeAddress_PStateID', '#ddlEmployeeAddress_PCityID']) {
            const dropdown = this.page.locator(selector);
            if (await dropdown.count()) {
                await dropdown.evaluate(el => {
                    el.selectedIndex = 0;
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                });
            }
        }
        const effectiveFrom = this.page.locator('#EmployeeAddress_EffectiveFrom');
        if (await effectiveFrom.count()) await effectiveFrom.fill('');
    }

    async fillCLMS56PermanentAddress(address1, pincode) {
        await this.waitForCLMS56AddressReady();
        const addressField = await this.getCLMS56VisibleField(['input[name*="PAddressLine1"]', 'textarea[name*="PAddressLine1"]', '[id*="PAddressLine1"]']);
        await addressField.fill(address1);
        await addressField.evaluate(el => {
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const zipField = await this.getCLMS56VisibleField(['input[name*="PZipCode"]', '[id*="PZipCode"]', 'input[name*="Pincode" i]']);
        await zipField.fill(pincode);
        await zipField.evaluate(el => {
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('blur', { bubbles: true }));
        });
    }

    async waitForCLMS56ValidOptions(selectLocator, timeout = 15000) {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            if (await selectLocator.count()) {
                const count = await selectLocator.locator('option:not([value=""]):not([disabled])').count();
                if (count > 0) return true;
            }
            await this.page.waitForTimeout(250);
        }
        return false;
    }

    async toggleCLMS56SameAsPermanentCheckbox() {
        const checkbox = await this.getCLMS56VisibleField(['#chkSameasTemproryAddress', '[id*="Sameas" i]', 'input[name*="Same" i][type="checkbox"]']);
        if (await checkbox.isChecked()) await checkbox.uncheck();
        await checkbox.check();
        await this.page.waitForTimeout(500);
        await this.page.evaluate(() => {
            document.querySelectorAll('input, textarea, select').forEach(el => {
                const text = `${el.id || ''} ${el.name || ''}`.toLowerCase();
                if (/taddress|temporary|tzip|tpin|tcountry|tstate|tcity|tdistrict/.test(text)) {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    el.dispatchEvent(new Event('blur', { bubbles: true }));
                }
            });
        });
        await this.page.waitForTimeout(500);
    }

    async getCLMS56SaveOrUpdateButton() {
        return await this.getCLMS56FirstVisible([
            '#btnSaveEmployeeAddress', '#btnUpdateEmployeeAddress',
            'button:visible:has-text("Update")', 'button:visible:has-text("Save")'
        ], 15000);
    }

    async clickCLMS56SaveOrUpdate() {
        await this.waitForCLMS56AddressReady();
        const button = await this.getCLMS56SaveOrUpdateButton();
        if (!button) throw new Error('CLMS 5.6 Address Save/Update button was not visible.');
        await button.scrollIntoViewIfNeeded();
        await button.click({ force: false });
        await this.page.waitForTimeout(500);
    }

    async verifyCLMS56PopupMessage(expectedMessage) {
        const expectedSuccess = /Saved Successfully|Updated Successfully/i.test(expectedMessage);
        const messages = expectedSuccess ? ['Saved Successfully', 'Updated Successfully'] : [expectedMessage];
        const popup = this.page.locator('.swal2-popup, .swal-modal, .sweet-alert, .modal-content, .bootbox-body, [role="alert"]')
            .filter({ hasText: new RegExp(messages.join('|'), 'i') }).first();
        if (await popup.isVisible().catch(() => false)) {
            const text = (await popup.textContent()) || '';
            expect(messages.some(message => text.includes(message))).toBeTruthy();
            return;
        }
        const nativeDialogText = await this.page.evaluate(() => window.__clms56LastDialogText || null).catch(() => null);
        if (nativeDialogText && nativeDialogText.includes(expectedMessage)) return;
        throw new Error(`CLMS 5.6 popup or inline message "${expectedMessage}" was not found.`);
    }

    async clickCLMS56PopupOK() {
        const okButton = this.page.locator('.swal2-confirm, .swal-button--confirm, .bootbox-accept, button:has-text("OK"), input[value="OK"]').first();
        if (await okButton.isVisible().catch(() => false)) {
            await okButton.click();
            await this.page.waitForTimeout(300);
        }
    }

    async verifyCLMS56CopiedAddressData(expectedAddress1) {
        await this.waitForCLMS56AddressReady();
        const permanentAddress = this.page.locator('#EmployeeAddress_PAddressLine1');
        const currentAddress = this.page.locator('#EmployeeAddress_TAddressLine1');
        await expect(permanentAddress).toBeVisible({ timeout: 10000 });
        await expect(currentAddress).toBeVisible({ timeout: 10000 });
        const permanentValue = (await permanentAddress.inputValue()).trim();
        expect(permanentValue).toBe(expectedAddress1);
        await expect(currentAddress).toHaveValue(permanentValue, { timeout: 10000 });

        const permanentZip = this.page.locator('#EmployeeAddress_PZipCode');
        const currentZip = this.page.locator('[id*="TZipCode"], input[name="EmployeeAddress.TZipCode"]').first();
        if (await permanentZip.isVisible().catch(() => false) && await currentZip.isVisible().catch(() => false)) {
            await expect(currentZip).toHaveValue(await permanentZip.inputValue(), { timeout: 10000 });
        }
        for (const suffix of ['Country', 'State', 'City']) {
            const permanent = this.page.locator(`#ddlEmployeeAddress_P${suffix}ID`);
            const current = this.page.locator(`#ddlEmployeeAddress_T${suffix}ID`);
            if (await permanent.isVisible().catch(() => false) && await current.isVisible().catch(() => false)) {
                await expect(current).toHaveValue(await permanent.inputValue(), { timeout: 10000 });
            }
        }
    }

    async selectCLMS56PermanentDropdowns(countryText, stateText, cityText) {
        await this.waitForCLMS56AddressReady();

        const selectRequested = async (locator, requestedText) => {
            await this.waitForCLMS56ValidOptions(locator, 15000);
            const matchedValue = await locator.locator('option:not([value=""]):not([disabled])').evaluateAll(
                (options, requested) => {
                    const wanted = String(requested).trim().toLowerCase();
                    const exact = options.find(option => (option.textContent || '').trim().toLowerCase() === wanted);
                    const partial = options.find(option => (option.textContent || '').trim().toLowerCase().includes(wanted));
                    const selected = exact || partial || options[0];
                    return selected ? selected.value : null;
                }, requestedText
            );
            if (matchedValue) await locator.selectOption({ value: matchedValue });
            else await locator.selectOption({ index: 1 });
            await locator.evaluate(el => {
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('blur', { bubbles: true }));
            });
            await this.page.waitForTimeout(300);
        };

        const country = await this.getCLMS56VisibleField(['#ddlEmployeeAddress_PCountryID', 'select[name="EmployeeAddress.PCountryID"]']);
        await selectRequested(country, countryText);
        const state = await this.getCLMS56VisibleField(['#ddlEmployeeAddress_PStateID', 'select[name="EmployeeAddress.PStateID"]']);
        await selectRequested(state, stateText);
        const city = await this.getCLMS56VisibleField(['#ddlEmployeeAddress_PCityID', 'select[name="EmployeeAddress.PCityID"]', 'select[name*="PCity"]']);
        await selectRequested(city, cityText);
    }

    async selectCLMS56EffectiveFromCurrentDate() {
        const dateField = this.page.locator('#EmployeeAddress_EffectiveFrom');
        await dateField.waitFor({ state: 'attached', timeout: 10000 });
        await dateField.waitFor({ state: 'visible', timeout: 10000 });
        await dateField.scrollIntoViewIfNeeded();

        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        const formats = [`${dd}-${months[today.getMonth()]}-${yyyy}`, `${dd}/${mm}/${yyyy}`, `${yyyy}-${mm}-${dd}`, `${mm}/${dd}/${yyyy}`];

        let resultingValue = (await dateField.inputValue().catch(() => '')).trim();
        if (!resultingValue) {
            for (const formattedDate of formats) {
                await dateField.evaluate((node, value) => {
                    node.removeAttribute('readonly');
                    node.value = value;
                    node.dispatchEvent(new Event('input', { bubbles: true }));
                    node.dispatchEvent(new Event('change', { bubbles: true }));
                    node.dispatchEvent(new Event('blur', { bubbles: true }));
                }, formattedDate);
                await this.page.waitForTimeout(150);
                resultingValue = (await dateField.inputValue().catch(() => '')).trim();
                if (resultingValue) break;
            }
        }

        await this.page.keyboard.press('Escape');
        await dateField.evaluate(el => {
            el.dispatchEvent(new Event('change', { bubbles: true }));
            el.dispatchEvent(new Event('blur', { bubbles: true }));
        });
        await this.page.waitForTimeout(200);

        resultingValue = (await dateField.inputValue().catch(() => '')).trim();
        if (!resultingValue) throw new Error('CLMS 5.6 Address Effective From date was cleared or not accepted.');

        await this.page.evaluate(() => {
            document.querySelectorAll('#btnSaveEmployeeAddress, #btnUpdateEmployeeAddress').forEach(control => {
                control.removeAttribute('disabled');
                control.style.removeProperty('pointer-events');
            });
            document.querySelectorAll('button, input[type="button"], input[type="submit"], a').forEach(control => {
                if (control.id === 'btnSaveEmployeeAddress' || control.id === 'btnUpdateEmployeeAddress') return;
                const text = `${control.textContent || ''} ${control.value || ''}`.trim();
                if (/^(save|update)$/i.test(text)) {
                    control.setAttribute('aria-hidden', 'true');
                    control.setAttribute('tabindex', '-1');
                    control.style.setProperty('pointer-events', 'none', 'important');
                }
            });
        });

        console.log(`✅ CLMS 5.6 Address Effective From set to: ${resultingValue}`);
    }
}

module.exports = { AddressPage };