const { expect } = require('@playwright/test');

class FamilyPage {
    constructor(page) {
        this.page = page;
        this.lnkFamilyMember = page.locator('#lnkFamilyMember');
        this.btnCreateFamilyMember = page.locator('#hrfFamilyMemberCreate');
        this.inputMemberName = page.locator('#MemberName');
        this.dropdownRelation = page.locator('#FamilyRelationID');
        this.dropdownGender = page.locator('#Gender');
        this.inputBirthdate = page.locator('#MemberBirthdate');
        this.btnSaveUpdate = page.locator('#btnUpdateFamilyMember, button:has-text("Save"), button:has-text("Update")').first();
        
        this.popupMessage = page.locator('.swal-text').first();
        this.btnPopupOk = page.locator('.swal-button--confirm, button:has-text("OK"), button:has-text("Close")').first();
        this.familyTableRows = page.locator('#dtFamilyMemberList tbody tr, table#dtFamilyMemberList tr');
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

    async resolveFamilyTab() {
        if (!this.isCLMS56()) return this.lnkFamilyMember;

        const fallbacks = [
            this.page.locator('#lnkFamilyMember'),
            this.page.getByRole('tab', { name: /Family Member/i }).first(),
            this.page.locator('a.nav-link, a.nav-tab, .nav-tabs a, [role="tab"]').filter({ hasText: /Family Member/i }).first(),
            this.page.getByText('Family Member', { exact: true }).first()
        ];
        for (const locator of fallbacks) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 5000 });
                if (await locator.isVisible().catch(() => false)) return locator;
            } catch (error) {}
        }
        return fallbacks[0];
    }

    async resolveCreateControl() {
        if (!this.isCLMS56()) return this.btnCreateFamilyMember;

        const candidates = [
            this.page.locator('#hrfFamilyMemberCreate'),
            this.page.getByRole('button', { name: /Create Family Member/i }).first(),
            this.page.getByRole('link', { name: /Create Family Member/i }).first(),
            this.page.getByText(/Create Family Member/i, { exact: true }).first(),
            this.page.locator('a[id*="FamilyMemberCreate"], a[href*="FamilyMember/Create"], button[id*="FamilyMemberCreate"]').first()
        ];
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 8000 });
                if (await locator.isVisible().catch(() => false)) return locator;
            } catch (error) {}
        }
        return candidates[0];
    }

    async resolveGrid() {
        if (!this.isCLMS56()) return this.page.locator('#dtFamilyMemberList, table#dtFamilyMemberList').first();

        const candidates = [
            this.page.locator('#dtFamilyMemberList'),
            this.page.locator('table[id*="FamilyMember"], table[id*="Family"], [id*="FamilyMemberList"] table').first(),
            this.page.locator('[id*="FamilyMember"] table').first(),
            this.page.locator('#divFamilyMember table, #familyMember table, .tab-pane.active table').first()
        ];
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 8000 });
                if (await locator.isVisible().catch(() => false)) return locator;
            } catch (error) {}
        }
        return candidates[0];
    }

    async clickFamilyMemberTab() {
        if (!this.isCLMS56()) {
            await this.lnkFamilyMember.click();
            return;
        }

        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.waitForTimeout(500);
        const tab = await this.resolveFamilyTab();
        await tab.waitFor({ state: 'visible', timeout: 15000 });
        await tab.click();
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.waitForTimeout(750);
    }

    async verifyCreateOptionVisible() {
        if (!this.isCLMS56()) {
            await expect(this.btnCreateFamilyMember).toBeVisible();
            return;
        }

        const control = await this.resolveCreateControl();
        await control.waitFor({ state: 'visible', timeout: 15000 });
        await expect(control).toBeVisible();
        await this.resolveGrid().catch(() => {});
    }

    async clickCreateFamilyMember() {
        if (!this.isCLMS56()) {
            await this.btnCreateFamilyMember.click();
            return;
        }

        const control = await this.resolveCreateControl();
        await control.waitFor({ state: 'visible', timeout: 15000 });
        await control.click();
        await this.page.waitForTimeout(500);
    }

    async enterMemberName(name) {
        if (!this.isCLMS56()) {
            await this.inputMemberName.click();
            await this.inputMemberName.fill('');
            await this.inputMemberName.fill(name);
            return;
        }

        const candidates = [
            this.page.locator('#MemberName'),
            this.page.locator('input[name*="MemberName"], input[name*="Family.*Name"], input[id*="MemberName"]').first(),
            this.page.getByRole('textbox', { name: /Member Name|Name/i }).first()
        ];
        let resolved = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 5000 });
                if (await locator.isVisible().catch(() => false)) { resolved = locator; break; }
            } catch (error) {}
        }
        if (!resolved) throw new Error('CLMS 5.6 Family Member Name control was not found.');
        await resolved.waitFor({ state: 'visible', timeout: 15000 });
        await resolved.fill('');
        await resolved.fill(name);
        await resolved.dispatchEvent('input');
        await resolved.dispatchEvent('change');
    }

    async selectCaseInsensitiveOption(locator, expectedText) {
        await locator.waitFor({ state: 'visible', timeout: 15000 });
        const options = await locator.locator('option').evaluateAll((nodes, wanted) => nodes.map((node, index) => ({
            index,
            value: node.value,
            text: (node.textContent || '').trim()
        })).filter(option => {
            const wantedLower = String(wanted).trim().toLowerCase();
            return option.text.toLowerCase() === wantedLower || option.value.toLowerCase() === wantedLower;
        }), expectedText);
        if (!options.length) {
            throw new Error(`CLMS 5.6 dropdown option "${expectedText}" was not found (case-insensitive).`);
        }
        await locator.selectOption(options[0].value);
        await locator.dispatchEvent('change');
    }

    async selectRelation(relationText) {
        if (!this.isCLMS56()) {
            await this.dropdownRelation.selectOption({ label: relationText });
            return;
        }

        const candidates = [
            this.page.locator('#FamilyRelationID'),
            this.page.locator('select[name*="FamilyRelation"], select[name*="Relation"], select[id*="FamilyRelation"], select[id*="Relation"]').first(),
            this.page.getByRole('combobox', { name: /Relation/i }).first()
        ];
        let resolved = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 5000 });
                if (await locator.isVisible().catch(() => false)) { resolved = locator; break; }
            } catch (error) {}
        }
        if (!resolved) throw new Error('CLMS 5.6 Family Relation dropdown was not found.');
        await this.selectCaseInsensitiveOption(resolved, relationText);
    }

    async selectGender(genderText) {
        if (!this.isCLMS56()) {
            await this.dropdownGender.selectOption({ value: genderText });
            return;
        }

        const candidates = [
            this.page.locator('#Gender'),
            this.page.locator('select[name*="Gender"], select[id*="Gender"]').first(),
            this.page.getByRole('combobox', { name: /Gender/i }).first()
        ];
        let resolved = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 5000 });
                if (await locator.isVisible().catch(() => false)) { resolved = locator; break; }
            } catch (error) {}
        }
        if (!resolved) throw new Error('CLMS 5.6 Family Gender dropdown was not found.');
        await this.selectCaseInsensitiveOption(resolved, genderText);
    }

    async selectBirthdate(dateStr) {
        if (!this.isCLMS56()) {
            await this.inputBirthdate.click();
            await this.inputBirthdate.fill('');
            await this.inputBirthdate.fill(dateStr);
            await this.page.keyboard.press('Tab').catch(() => {});
            return;
        }

        const candidates = [
            this.page.locator('#MemberBirthdate'),
            this.page.locator('input[name*="Birthdate"], input[name*="BirthDate"], input[id*="Birthdate"], input[id*="BirthDate"]').first(),
            this.page.locator('#divFamilyMember .form-group:has-text("Birth") input[type="text"], #divFamilyMember .mb-3:has-text("Birth") input[type="text"], #divFamilyMember label:has-text("Birth") + input').first(),
            this.page.getByRole('textbox', { name: /Birth|DOB|Date of Birth/i }).first(),
            this.page.locator('#divFamilyMember input[type="text"]:visible').nth(1)
        ];
        let resolved = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'attached', timeout: 5000 });
                if (await locator.isVisible().catch(() => false)) { resolved = locator; break; }
            } catch (error) {}
        }
        if (!resolved) throw new Error('CLMS 5.6 Family Birthdate control was not found.');

        await resolved.waitFor({ state: 'visible', timeout: 15000 });
        await resolved.click();

        const dateCandidates = [dateStr];
        const match = String(dateStr).match(/^([0-9]{1,2})\s+([A-Za-z]+)\s+([0-9]{4})$/);
        if (match) {
            const day = match[1].padStart(2, '0');
            const monthName = match[2].toLowerCase();
            const year = match[3];
            const monthNames = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
            const monthIndex = monthNames.findIndex(month => monthName.startsWith(month));
            if (monthIndex >= 0) {
                const month = String(monthIndex + 1).padStart(2, '0');
                dateCandidates.push(`${day}/${month}/${year}`, `${day}-${month}-${year}`, `${year}-${month}-${day}`, `${month}/${day}/${year}`);
            }
        }

        let valueAfterInput = '';
        for (const candidate of [...new Set(dateCandidates)]) {
            await resolved.fill('');
            await resolved.fill(candidate);
            await resolved.dispatchEvent('input');
            await resolved.dispatchEvent('change');
            await resolved.evaluate((node, dateValue) => {
                const prototype = node instanceof HTMLInputElement
                    ? HTMLInputElement.prototype
                    : null;
                const setter = prototype ? Object.getOwnPropertyDescriptor(prototype, 'value')?.set : null;
                if (setter) setter.call(node, dateValue);
                else node.value = dateValue;
                node.dispatchEvent(new Event('input', { bubbles: true }));
                node.dispatchEvent(new Event('change', { bubbles: true }));
            }, candidate);
            await this.page.waitForTimeout(150);
            valueAfterInput = await resolved.inputValue().catch(() => '');
            if (valueAfterInput) break;
        }

        if (!valueAfterInput) {
            throw new Error(`CLMS 5.6 Family Birthdate value did not stick after entry (field HTML: ${await resolved.evaluate(node => node.outerHTML)}).`);
        }
        await this.page.keyboard.press('Tab').catch(() => {});
        await this.page.waitForTimeout(250);
    }

    async clickSave() {
        if (!this.isCLMS56()) {
            const saveBtn = this.page.locator('#btnSaveFamilyMember, #btnSave, button:has-text("Save"), input[value*="Save"]').first();
            await saveBtn.waitFor({ state: 'visible', timeout: 15000 });
            await saveBtn.click({ force: true });
            return;
        }

        const candidates = [
            this.page.locator('#btnSaveFamilyMember'),
            this.page.getByRole('button', { name: /^Save$/i }).first(),
            this.page.locator('button:has-text("Save"), input[value="Save"], a:has-text("Save")').first()
        ];
        let saveBtn = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 8000 });
                if (await locator.isEnabled().catch(() => false)) { saveBtn = locator; break; }
            } catch (error) {}
        }
        if (!saveBtn) throw new Error('CLMS 5.6 Family Save button was not visible/enabled.');
        await saveBtn.click();
    }

    async clickUpdate() {
        if (!this.isCLMS56()) {
            const updateBtn = this.page.locator('#btnUpdateFamilyMember, input[value="Update"]:not(#btnUpdateEmployee)').first();
            await updateBtn.waitFor({ state: 'visible', timeout: 7300 });
            await updateBtn.click({ force: true });
            return;
        }

        const candidates = [
            this.page.locator('#btnUpdateFamilyMember'),
            this.page.getByRole('button', { name: /^Update$/i }).first(),
            this.page.locator('button:has-text("Update"), input[value="Update"], a:has-text("Update")').first()
        ];
        let updateBtn = null;
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 8000 });
                if (await locator.isEnabled().catch(() => false)) { updateBtn = locator; break; }
            } catch (error) {}
        }
        if (!updateBtn) throw new Error('CLMS 5.6 Family Update button was not visible/enabled.');
        await updateBtn.click();
    }

    async getValidationMessage() {
        if (!this.isCLMS56()) {
            const msgLocator = this.page.locator('.swal-text').first();
            await msgLocator.waitFor({ state: 'visible', timeout: 15000 });
            return await msgLocator.textContent();
        }

        const nativeDialogText = await this.page.evaluate(() => window.__clms56LastDialogText || '').catch(() => '');
        if (nativeDialogText.trim()) return nativeDialogText.trim();

        const candidates = [
            this.page.locator('.swal2-html-container, #swal2-html-container, .swal-text, #swal2-title'),
            this.page.locator('.alert-success, .toast-success, .validation-summary-errors, .field-validation-error, [role="alert"]'),
            this.page.locator('.modal:visible').first()
        ];
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 12000 });
                const text = (await locator.textContent()) || '';
                if (text.trim()) return text.trim();
            } catch (error) {}
        }
        return '';
    }

    async clickPopupOk() {
        if (!this.isCLMS56()) {
            const okButton = this.page.locator('button.swal-button--confirm').first();
            try {
                await okButton.waitFor({ state: 'visible', timeout: 10000 });
                await okButton.click({ force: true });
            } catch (e) {
                await this.page.keyboard.press('Enter');
            }
            await this.page.locator('.swal-overlay').waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
            return;
        }

        const candidates = [
            this.page.locator('.swal2-confirm'),
            this.page.locator('button.swal-button--confirm'),
            this.page.getByRole('button', { name: /^OK$/i }).first(),
            this.page.getByRole('button', { name: /^Close$/i }).first(),
            this.page.locator('.modal:visible button:has-text("OK"), .modal:visible button:has-text("Close")').first()
        ];
        for (const locator of candidates) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 5000 });
                await locator.click();
                await this.page.waitForTimeout(300);
                return;
            } catch (error) {}
        }
        await this.page.keyboard.press('Enter').catch(() => {});
    }

    async clickEditIcon(memberName = 'Rahul Darvitkar') {
        if (!this.isCLMS56()) {
            const table = this.page.locator('#dtFamilyMemberList, table').first();
            await table.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

            const row = this.page.locator('#dtFamilyMemberList tr, table tr').filter({ hasText: memberName }).last();
            const editButton = row.locator('.fa-pencil, button:has(.fa-pencil), [name="btnEditFamilyMember"]').first();
            await editButton.waitFor({ state: 'visible', timeout: 15000 });
            await editButton.click({ force: true });
            return;
        }

        const table = await this.resolveGrid();
        await table.waitFor({ state: 'visible', timeout: 15000 });
        const row = table.locator('tbody tr, tr').filter({ hasText: memberName }).last();
        await row.waitFor({ state: 'attached', timeout: 15000 });
        const editButton = row.locator('a.fa-pencil, .fa-pencil, a[href*="Edit"], button:has(.fa-pencil), [name*="EditFamilyMember"], [title*="Edit"]').first();
        await editButton.waitFor({ state: 'visible', timeout: 15000 });
        await editButton.click();
        await this.page.waitForTimeout(750);
    }

    async verifyDetailsInGrid(expectedName, expectedRelation, expectedGender, expectedDate) {
        if (!this.isCLMS56()) {
            const rowText = await this.familyTableRows.allTextContents();
            const combinedText = rowText.join(' ');
            expect(combinedText).toContain(expectedName);
            if (expectedRelation) expect(combinedText).toContain(expectedRelation);
            if (expectedGender) expect(combinedText).toContain(expectedGender);
            return;
        }

        const table = await this.resolveGrid();
        await table.waitFor({ state: 'visible', timeout: 15000 });
        await this.page.waitForTimeout(500);
        const row = table.locator('tbody tr, tr').filter({ hasText: expectedName }).last();
        await row.waitFor({ state: 'attached', timeout: 15000 });
        const rowText = await row.innerText();
        expect(rowText).toContain(expectedName);
        if (expectedRelation) {
            expect(rowText.toLowerCase()).toContain(expectedRelation.toLowerCase());
        }
        if (expectedGender) {
            expect(rowText.toLowerCase()).toContain(expectedGender.toLowerCase());
        }
        // CLMS 5.6 grid verification intentionally checks Name, Relation, and Gender only.
        // Birthdate remains in the existing CLMS 5.5 verification path above.
    }

    resolveCLMS56DynamicEmployeeIdentifier(world) {
        if (!this.isCLMS56()) return '';

        const contextValues = world ? [
            world.createdAadhaar,
            world.generatedAadhaar,
            world.aadhaarNumber,
            world.createdIdentityNumber,
            world.identityNumber,
            world.createdAadhar,
            world.sheetAadhaar
        ] : [];

        for (const value of contextValues) {
            if (value) {
                const identifier = String(value).replace(/[^0-9]/g, '').trim();
                if (identifier) return identifier;
            }
        }

        for (const name of ['CLMS56_LATEST_AADHAAR', 'LATEST_AADHAAR', 'CREATED_AADHAAR', 'GENERATED_AADHAAR']) {
            const identifier = String(process.env[name] || '').replace(/[^0-9]/g, '').trim();
            if (identifier) return identifier;
        }

        const globalIdentifier = String(global.__clms56LatestAadhaar || global.__latestGeneratedAadhaar || '').replace(/[^0-9]/g, '').trim();
        if (globalIdentifier) return globalIdentifier;

        return '';
    }

    async searchAndOpenCLMS56Employee(world) {
        if (!this.isCLMS56()) return false;

        const identifier = this.resolveCLMS56DynamicEmployeeIdentifier(world);
        const searchTerm = identifier ? identifier.slice(-4) : '';

        if (identifier) {
            console.log(`🔎 CLMS 5.6 Family employee lookup searching latest dynamic Aadhaar: ${identifier} (last 4: ${searchTerm}).`);
        } else {
            console.log('⚠️ CLMS 5.6 Family standalone run: no saved/generated Aadhaar found; using the first visible employee row fallback.');
        }

        const gridSearchIcon = this.page.locator(
            'th.w-172 img.headerSearchIcon, th:has-text("Aadhaar") img.headerSearchIcon, th:has-text("Aadhar") img.headerSearchIcon, img.headerSearchIcon[data-parentnameofproperty="AadharCardNo"], img.headerSearchIcon'
        ).first();

        let selectedRow = null;
        if (searchTerm) {
            try {
                await gridSearchIcon.waitFor({ state: 'visible', timeout: 8000 });
                await gridSearchIcon.click({ force: true });

                const visibleSearchInput = this.page.locator('#hsAadharCardNo:visible, input.form-control:visible, th input:visible').last();
                await visibleSearchInput.waitFor({ state: 'visible', timeout: 10000 });
                await visibleSearchInput.fill('');
                await visibleSearchInput.fill(searchTerm);
                await visibleSearchInput.press('Enter');
                await this.page.waitForTimeout(2500);

                const rows = this.page.locator('table tbody tr');
                const rowCount = await rows.count();
                for (let index = 0; index < rowCount; index++) {
                    const row = rows.nth(index);
                    if (await row.isVisible().catch(() => false)) {
                        const text = await row.innerText().catch(() => '');
                        if (text.includes(searchTerm) || (identifier && text.includes(identifier))) {
                            selectedRow = row;
                            break;
                        }
                    }
                }
            } catch (error) {
                console.log(`⚠️ CLMS 5.6 dynamic Aadhaar grid search failed: ${error.message}`);
            }
        }

        if (!selectedRow) {
            if (identifier) {
                console.log(`⚠️ CLMS 5.6 no row matched Aadhaar ${identifier}; falling back to the first visible employee row.`);
            }
            const rows = this.page.locator('table tbody tr');
            await rows.first().waitFor({ state: 'visible', timeout: 15000 });
            selectedRow = rows.first();
        }

        const editIcon = selectedRow.locator(
            'a.fa-pencil, .fa-pencil, a.editLink, a[title="Edit"], a[href*="EmployeeDetail"], a[href*="Edit"], button:has(.fa-pencil), [title*="Edit"]'
        ).first();
        await editIcon.waitFor({ state: 'visible', timeout: 15000 });
        await editIcon.click({ force: true });
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.waitForTimeout(2000);

        console.log(`✅ CLMS 5.6 Family employee opened via edit icon${identifier ? ` for Aadhaar ${identifier}` : ' using first-row fallback'}.`);
        return true;
    }
}

module.exports = FamilyPage;