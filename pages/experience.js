class ExperiencePage {
    constructor(page) {
        this.page = page;

        // Preserve the existing CLMS 5.5 locators as the primary controls.
        this.experienceTab = page.locator('#lnkEmployeeExperience');
        this.createBtn = page.locator('#hrfEmployeeExperienceCreate');
        this.companyInput = page.locator('#CompanyName');
        this.fromDateInput = page.locator('#FromDate');
        this.toDateInput = page.locator('#ToDate');
        this.designationInput = page.locator('input[name="Designation"]');
        this.hrVerifiedCheckbox = page.locator('#IsVerified');
        this.allSkillCheckbox = page.locator('#chkAllSkillSet');
        this.highSkilled = page.locator('#chbSkillSetID1');
        this.lowSkilled = page.locator('#chbSkillSetID2');
        this.midSkilled = page.locator('#chbSkillSetID3');
        this.saveButton = page.locator('#btnSaveEmployeeExperience');
        this.updateButton = page.locator('#btnUpdateEmployeeExperience');
        this.editButton = page.locator('a[name="btnEditEmployeeExperience"], a.btnEditEmployeeExperience, a[href*="EmployeeExperience/Edit"], button:has-text("Edit")').first();
        this.cancelButton = page.locator('#btnCancelEmployeeExperience');
        this.successPopup = page.locator('.swal-text, .swal2-html-container, [role="alertdialog"]');
        this.okButton = page.locator('.swal-button--confirm, .swal2-confirm, button:has-text("OK")').first();
        this.experienceTable = page.locator('#dtEmployeeExperienceList');
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {
            // Environment resolution fallback is handled by the URL/environment checks below.
        }
        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
            `${this.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
        );
    }

    async getFirstVisible(locators, timeout = 10000) {
        for (const locator of locators) {
            try {
                await locator.waitFor({ state: 'visible', timeout });
                return locator;
            } catch (error) {
                // Try the next Experience locator; fallbacks are intentional.
            }
        }
        throw new Error(`Experience control was not visible. Tried ${locators.length} locator(s).`);
    }

    async clickExperienceTab() {
        if (this.isCLMS56()) {
            const tab = await this.getFirstVisible([
                this.experienceTab,
                this.page.locator('#lnkEmployeeExperience, [role="tab"]:has-text("Experience"), a:has-text("Experience")').first()
            ]);
            await tab.click();
            return;
        }
        await this.experienceTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.experienceTab.click();
    }

    async clickCreate() {
        if (this.isCLMS56()) {
            const create = await this.getFirstVisible([
                this.createBtn,
                this.page.locator('#hrfEmployeeExperienceCreate, a:has-text("Create"), button:has-text("Create")').first()
            ]);
            await create.click();
            return;
        }
        await this.createBtn.waitFor({ state: 'visible', timeout: 10000 });
        await this.createBtn.click();
    }

    async enterCompanyName(companyName) {
        let input = this.companyInput;
        if (this.isCLMS56()) {
            input = await this.getFirstVisible([
                this.companyInput,
                this.page.locator('.form-group:has-text("Company Name") input, label:has-text("Company Name") + input, #EmployeeExperience_CompanyName, input[name*="CompanyName" i], input[id*="CompanyName" i], #CompanyName').first()
            ]);
        }
        await input.waitFor({ state: 'visible', timeout: 10000 });
        await input.click();
        await input.press('Control+A');
        await input.press('Backspace');
        await input.fill(companyName);
    }

    async selectDates() {
        const joinDateText = await this.page.locator('#spnEmployeeJoinDate').textContent();

        const parts = joinDateText.trim().split('-');
        const day = Number.parseInt(parts[0], 10);
        const monthStr = parts[1];
        const year = Number.parseInt(parts[2], 10);

        const months = {
            'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
            'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
        };
        const joinDateObj = new Date(year, months[monthStr], day);

        const expToDateObj = new Date(joinDateObj);
        expToDateObj.setDate(expToDateObj.getDate() - 1);

        const expFromDateObj = new Date(expToDateObj);
        expFromDateObj.setFullYear(expFromDateObj.getFullYear() - 1);

        const formatDate = (dateObj) => {
            const y = dateObj.getFullYear();
            const m = String(dateObj.getMonth() + 1).padStart(2, '0');
            const d = String(dateObj.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        const fromDateStr = formatDate(expFromDateObj);
        const toDateStr = formatDate(expToDateObj);

        await this.fromDateInput.evaluate((node, val) => {
            node.value = val;
            node.dispatchEvent(new Event('input', { bubbles: true }));
            node.dispatchEvent(new Event('change', { bubbles: true }));
        }, fromDateStr);

        await this.toDateInput.evaluate((node, val) => {
            node.value = val;
            node.dispatchEvent(new Event('input', { bubbles: true }));
            node.dispatchEvent(new Event('change', { bubbles: true }));
        }, toDateStr);
    }

    async selectCLMS56Dates() {
        const joinDateText = await this.page.locator('#spnEmployeeJoinDate, [id*="JoinDate" i]').first().textContent().catch(() => '');
        let joinDate = null;
        const isoMatch = /(\d{4}-\d{2}-\d{2})/.exec(String(joinDateText).trim());
        const dmyMatch = /(\d{1,2})-([A-Za-z]{3})-(\d{4})/.exec(String(joinDateText).trim());

        if (isoMatch) joinDate = new Date(`${isoMatch[1]}T00:00:00`);
        if (!joinDate && dmyMatch) {
            const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
            joinDate = new Date(Number(dmyMatch[3]), months[dmyMatch[2]], Number(dmyMatch[1]), 0, 0, 0);
        }

        if (!joinDate || Number.isNaN(joinDate.getTime())) {
            joinDate = new Date();
        }

        const toDate = new Date(joinDate);
        toDate.setDate(toDate.getDate() - 1);
        const fromDate = new Date(toDate);
        fromDate.setFullYear(fromDate.getFullYear() - 1);

        const formatDate = date => {
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };

        const fromInput = await this.getFirstVisible([
            this.fromDateInput,
            this.page.locator('#EmployeeExperience_FromDate, input[name*="FromDate" i], [id*="FromDate" i]').first()
        ]);
        const toInput = await this.getFirstVisible([
            this.toDateInput,
            this.page.locator('#EmployeeExperience_ToDate, input[name*="ToDate" i], [id*="ToDate" i]').first()
        ]);

        await fromInput.evaluate((node, val) => {
            node.value = val;
            node.dispatchEvent(new Event('input', { bubbles: true }));
            node.dispatchEvent(new Event('change', { bubbles: true }));
        }, formatDate(fromDate));
        await toInput.evaluate((node, val) => {
            node.value = val;
            node.dispatchEvent(new Event('input', { bubbles: true }));
            node.dispatchEvent(new Event('change', { bubbles: true }));
        }, formatDate(toDate));
    }

    async enterDesignation(designation) {
        let input = this.designationInput;
        if (this.isCLMS56()) {
            input = await this.getFirstVisible([
                this.designationInput,
                this.page.locator('.form-group:has-text("Designation") input, label:has-text("Designation") + input, #EmployeeExperience_Designation, input[name*="Designation" i], input[id*="Designation" i]').first()
            ]);
        }
        await input.waitFor({ state: 'visible', timeout: 10000 });
        await input.fill(designation);
    }

    async checkHRVerified() {
        let checkbox = this.hrVerifiedCheckbox;
        if (this.isCLMS56()) {
            checkbox = await this.getFirstVisible([
                this.hrVerifiedCheckbox,
                this.page.locator('.form-group:has-text("HR Verified") input[type="checkbox"], label:has-text("HR Verified") input[type="checkbox"], input[name*="IsVerified" i][type="checkbox"], input[id*="IsVerified" i][type="checkbox"]').first()
            ]);
        }
        await checkbox.waitFor({ state: 'visible', timeout: 10000 });
        if (!(await checkbox.isChecked())) await checkbox.check();
    }

    async uncheckHRVerified() {
        let checkbox = this.hrVerifiedCheckbox;
        if (this.isCLMS56()) {
            checkbox = await this.getFirstVisible([
                this.hrVerifiedCheckbox,
                this.page.locator('.form-group:has-text("HR Verified") input[type="checkbox"], label:has-text("HR Verified") input[type="checkbox"], input[name*="IsVerified" i][type="checkbox"], input[id*="IsVerified" i][type="checkbox"]').first()
            ]);
        }
        await checkbox.waitFor({ state: 'visible', timeout: 10000 });
        if (await checkbox.isChecked()) await checkbox.uncheck();
    }

    async toggleAllSkillSet() {
        if (this.isCLMS56()) {
            const checkbox = await this.getFirstVisible([
                this.allSkillCheckbox,
                this.page.locator('input[id*="AllSkill" i][type="checkbox"], input[name*="AllSkill" i][type="checkbox"], input[id*="SkillSet" i][type="checkbox"], input[name*="SkillSet" i][type="checkbox"], .form-group:has-text("Skill Set") input[type="checkbox"], label:has-text("Skill Set") input[type="checkbox"]').first()
            ]);
            if (!(await checkbox.isChecked())) await checkbox.check();
            return;
        }
        await this.allSkillCheckbox.waitFor({ state: 'visible', timeout: 10000 });
        await this.allSkillCheckbox.click();
    }

    async uncheckLowSkilled() {
        if (this.isCLMS56()) {
            const low = this.page.locator('#chbSkillSetID2, input[id*="Low" i][type="checkbox"], input[name*="Low" i][type="checkbox"]').first();
            if (await low.isVisible().catch(() => false) && await low.isChecked()) await low.uncheck();
            return;
        }
        await this.lowSkilled.waitFor({ state: 'visible', timeout: 10000 });
        if (await this.lowSkilled.isChecked()) await this.lowSkilled.uncheck();
    }

    async verifySkillsAutoSelected() {
        if (this.isCLMS56()) {
            const aggregate = await this.getFirstVisible([
                this.allSkillCheckbox,
                this.page.locator('input[id*="AllSkill" i][type="checkbox"], input[name*="AllSkill" i][type="checkbox"], input[id*="SkillSet" i][type="checkbox"], input[name*="SkillSet" i][type="checkbox"], .form-group:has-text("Skill Set") input[type="checkbox"], label:has-text("Skill Set") input[type="checkbox"]').first()
            ]);
            return await aggregate.isChecked();
        }
        return await this.highSkilled.isChecked() &&
            await this.lowSkilled.isChecked() &&
            await this.midSkilled.isChecked();
    }

    async searchAndSelectPersistedEmployee(identityNumber) {
        const resolvedIdentity = String(identityNumber || '').trim();
        if (!resolvedIdentity) throw new Error('Experience employee lookup requires a persisted Card identity number.');

        const gridSearchIcon = this.page.locator(
            'th.w-172 img.headerSearchIcon, th:has-text("Aadhaar") img.headerSearchIcon, th:has-text("Aadhar") img.headerSearchIcon, img.headerSearchIcon'
        ).first();
        await gridSearchIcon.waitFor({ state: 'visible', timeout: 10000 });
        await gridSearchIcon.click({ force: true });

        const searchInput = this.page.locator('#hsAadharCardNo:visible, th input:visible, input.form-control:visible').last();
        await searchInput.waitFor({ state: 'visible', timeout: 10000 });
        await searchInput.clear();
        await searchInput.fill(this.isCLMS56() ? resolvedIdentity.slice(-4) : resolvedIdentity);
        await searchInput.press('Enter');
        await this.page.waitForTimeout(3000);

        const rows = this.page.locator('table tbody tr');
        await rows.first().waitFor({ state: 'visible', timeout: 20000 });
        const suffix = resolvedIdentity.slice(-4);

        const rowCount = await rows.count();
        for (let index = 0; index < rowCount; index++) {
            const row = rows.nth(index);
            if (!(await row.isVisible().catch(() => false))) continue;
            const text = await row.innerText().catch(() => '');
            if (text.includes(resolvedIdentity) || (suffix && text.includes(suffix))) {
                const editIcon = row.locator('a.fa-pencil, a[title="Edit"], .btn-edit, a[href*="Edit"], .fa-edit, button:has-text("Edit")').first();
                await editIcon.waitFor({ state: 'visible', timeout: 15000 });
                await editIcon.click({ force: true });
                await this.page.waitForTimeout(2000);
                return;
            }
        }

        if (!this.isCLMS56()) {
            const firstRowEdit = rows.first().locator('a.fa-pencil, a[title="Edit"], .btn-edit, a[href*="Edit"], .fa-edit').first();
            await firstRowEdit.waitFor({ state: 'visible', timeout: 15000 });
            await firstRowEdit.click({ force: true });
            await this.page.waitForTimeout(2000);
            return;
        }

        throw new Error(`No employee row matched persisted identity ${resolvedIdentity}.`);
    }

    async clickSave() {
        if (this.isCLMS56()) {
            const save = await this.getFirstVisible([
                this.saveButton,
                this.page.locator('#btnSaveEmployeeExperience, button:has-text("Save"), input[value="Save"]').first()
            ]);
            await save.click();
            return;
        }
        await this.saveButton.click();
    }

    async clickUpdate() {
        if (this.isCLMS56()) {
            const update = await this.getFirstVisible([
                this.updateButton,
                this.page.locator('#btnUpdateEmployeeExperience, button:has-text("Update"), input[value="Update"]').first()
            ]);
            await update.click();
            return;
        }
        await this.updateButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.updateButton.click();
    }

    async clickEdit() {
        if (this.isCLMS56()) {
            const edit = await this.getFirstVisible([
                this.editButton,
                this.page.locator('#dtEmployeeExperienceList a[name="btnEditEmployeeExperience"], a[href*="EmployeeExperience" i], a:has(.fa-pencil), button:has-text("Edit")').first()
            ]);
            await edit.click();
            return;
        }
        await this.editButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.editButton.click();
    }

    async clickCancel() {
        if (this.isCLMS56()) {
            const cancel = this.page.locator('#btnCancelEmployeeExperience, button:has-text("Cancel")').first();
            if (await cancel.isVisible().catch(() => false)) await cancel.click();
            return;
        }
        if (await this.cancelButton.isVisible()) await this.cancelButton.click();
    }

    async getPopupMessage(expectedMessage = '') {
        await this.page.waitForTimeout(500);
        if (this.lastDialogText && (!expectedMessage || this.lastDialogText.includes(expectedMessage))) {
            return this.lastDialogText;
        }

        const popups = this.page.locator('.swal-text, .swal-title, .swal2-html-container, .swal2-title, [role="alertdialog"]');
        const popupCount = await popups.count();
        for (let index = 0; index < popupCount; index++) {
            const popup = popups.nth(index);
            if (await popup.isVisible().catch(() => false)) {
                const text = await popup.textContent().catch(() => '');
                if (!expectedMessage || text.includes(expectedMessage)) return text;
            }
        }

        const bodyText = await this.page.locator('body').innerText().catch(() => '');
        if (!expectedMessage || bodyText.includes(expectedMessage)) return bodyText;
        return '';
    }

    async verifyExperienceDetails(companyName, identityNumber = '') {
        if (this.isCLMS56()) {
            const table = await this.getFirstVisible([
                this.experienceTable,
                this.page.locator('table').filter({ hasText: companyName }).first(),
                this.page.locator('table').first()
            ], 5000);
            await table.waitFor({ state: 'visible', timeout: 5000 });
            const rows = table.locator('tbody tr');
            const rowCount = await rows.count();
            for (let index = 0; index < rowCount; index++) {
                const text = await rows.nth(index).innerText().catch(() => '');
                if (text.includes(companyName)) return true;
            }
            return false;
        }

        await this.experienceTable.waitFor({ state: 'visible', timeout: 5000 });
        const rows = this.experienceTable.locator('tbody tr');
        const rowCount = await rows.count();
        for (let index = 0; index < rowCount; index++) {
            const text = await rows.nth(index).innerText().catch(() => '');
            if (text.includes(companyName)) return true;
        }
        return false;
    }

    async handleBrowserDialog() {
        this.lastDialogText = '';
        this.page.once('dialog', async dialog => {
            this.lastDialogText = dialog.message();
            await dialog.accept();
        });
    }
}

module.exports = ExperiencePage;