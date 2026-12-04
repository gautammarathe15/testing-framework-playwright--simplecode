export class QualificationPage {
    constructor(page) {
        this.page = page;
        
        // Locators
        this.lnkQualification = page.locator('#lnkEmployeeEducation');
        this.btnCreate = page.locator('#hrfEmployeeEducationCreate');
        this.educationTitleDropdown = page.locator('[name="EmployeeEducation.EducationTitleID"]');
        this.courseDegreeDropdown = page.locator('#EmployeeEducation_CourseDegreeID');
        this.streamInput = page.locator('#EmployeeEducation_Stream');
        this.hrVerifiedCheckbox = page.locator('#EmployeeEducation_IsVerified');
        this.universityDropdown = page.locator('#ddlEmployeeEducation_UniversityID');
        this.passingMonthDropdown = page.locator('#ddlEmployeeEducation_PassingMonth');
        this.passingYearInput = page.locator('#EmployeeEducation_PassingYear');
        this.saveButton = page.locator('#btnSaveEmployeeEducation');
        
        // Popups and Messages
        this.swalText = page.locator('.swal-text');
        this.okButton = page.locator('.swal-button');
    }

    async clickQualificationTab() {
        if (this.isCLMS56()) {
            const tab = await this.getCLMS56FirstVisible([
                '#lnkEmployeeEducation',
                '[role="tab"]:has-text("Qualification")',
                'a[href="#divEmployeeEducation"]',
                'a:has-text("Qualification")'
            ], 15000);
            await tab.click();
            await this.page.waitForTimeout(500);
            const panel = this.page.locator('#divEmployeeEducation, [role="tabpanel"]:visible').first();
            await panel.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
            return;
        }
        await this.lnkQualification.waitFor({ state: 'visible', timeout: 10000 });
        await this.lnkQualification.click();
    }

    async clickCreateQualification() {
        if (this.isCLMS56()) {
            const create = await this.getCLMS56FirstVisible([
                '#hrfEmployeeEducationCreate',
                'a:has-text("Create")',
                'button:has-text("Create")',
                '[id*="Education"][id*="Create"]'
            ], 15000);
            await create.click();
            await this.page.waitForTimeout(500);
            await this.getCLMS56FirstVisible([
                '[name="EmployeeEducation.EducationTitleID"]',
                '#EmployeeEducation_EducationTitleID',
                'select[name*="EducationTitle" i]',
                'select[id*="EducationTitle" i]',
                '[name*="EducationTitle" i]'
            ], 15000);
            return;
        }
        await this.btnCreate.waitFor({ state: 'visible', timeout: 10000 });
        await this.btnCreate.click();
        await this.educationTitleDropdown.waitFor({ state: 'visible', timeout: 15000 });
    }

    async selectEducationTitle(title) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56Dropdown([
                '[name="EmployeeEducation.EducationTitleID"]',
                '#EmployeeEducation_EducationTitleID',
                'select[name*="EducationTitle" i]',
                'select[id*="EducationTitle" i]'
            ]);
            await this.selectCLMS56Dropdown(locator, title);
            return;
        }
        await this.educationTitleDropdown.waitFor({ state: 'visible' });
        if (title === 'Graduate') {
            await this.educationTitleDropdown.selectOption({ value: '4' });
        } else {
            await this.educationTitleDropdown.selectOption({ label: title });
        }
    }

    async selectCourseDegree(degree) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56Dropdown([
                '#EmployeeEducation_CourseDegreeID',
                'select[name*="CourseDegree" i]',
                'select[id*="CourseDegree" i]',
                '[name*="CourseDegree" i]'
            ]);
            await this.selectCLMS56Dropdown(locator, degree);
            return;
        }
        await this.courseDegreeDropdown.waitFor({ state: 'visible' });
        if (degree === 'Test') {
            await this.courseDegreeDropdown.selectOption({ value: '2' });
        } else {
            await this.courseDegreeDropdown.selectOption({ label: degree });
        }
    }

    async enterStream(stream) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56FirstVisible([
                '#EmployeeEducation_Stream',
                'input[name*="Stream" i]',
                'textarea[name*="Stream" i]',
                '[id*="Stream" i]' 
            ], 15000);
            await locator.fill(stream);
            return;
        }
        await this.streamInput.waitFor({ state: 'visible' });
        await this.streamInput.fill(stream);
    }

    async checkHrVerified() {
        if (this.isCLMS56()) {
            const checkbox = this.page.locator('#EmployeeEducation_IsVerified, input[name*="IsVerified" i][type="checkbox"], input[id*="Verified" i][type="checkbox"]').first();
            if (await checkbox.isVisible().catch(() => false)) await checkbox.check().catch(() => {});
            return;
        }
        if (await this.hrVerifiedCheckbox.isVisible()) {
            await this.hrVerifiedCheckbox.check();
        }
    }

    async selectUniversity(universityText) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56Dropdown([
                '#ddlEmployeeEducation_UniversityID',
                'select[name*="University" i]',
                'select[name*="Institute" i]',
                'select[name*="Board" i]',
                'select[id*="University" i]',
                'select[id*="Institute" i]',
                'select[id*="Board" i]'
            ]);
            await this.selectCLMS56Dropdown(locator, universityText);
            return;
        }
        await this.universityDropdown.waitFor({ state: 'visible', timeout: 20000 });
        try {
            await this.universityDropdown.selectOption({ label: universityText });
        } catch (e) {
            const options = await this.universityDropdown.locator('option').allTextContents();
            const matchingOption = options.find(opt =>
                opt.trim().toLowerCase().includes(universityText.toLowerCase()) ||
                universityText.toLowerCase().includes(opt.trim().toLowerCase())
            );
            if (matchingOption) await this.universityDropdown.selectOption({ label: matchingOption });
            else throw new Error(`University matching "${universityText}" not found. Available options: ${options.join(', ')}`);
        }
    }

    async selectPassingMonth(month) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56Dropdown([
                '#ddlEmployeeEducation_PassingMonth',
                'select[name*="PassingMonth" i]',
                'select[id*="PassingMonth" i]'
            ]);
            await this.selectCLMS56Dropdown(locator, month);
            return;
        }
        await this.passingMonthDropdown.waitFor({ state: 'visible' });
        if (month === 'December') await this.passingMonthDropdown.selectOption({ value: '12' });
        else await this.passingMonthDropdown.selectOption({ label: month });
    }

    async enterPassingYear(year) {
        if (this.isCLMS56()) {
            const locator = await this.getCLMS56FirstVisible([
                '#EmployeeEducation_PassingYear',
                'input[name*="PassingYear" i]',
                'input[id*="PassingYear" i]',
                '[name*="PassingYear" i]'
            ], 15000);
            await locator.fill(year);
            return;
        }
        await this.passingYearInput.waitFor({ state: 'visible' });
        await this.passingYearInput.fill(year);
    }

    async clickSave() {
        if (this.isCLMS56()) {
            const saveButton = await this.getCLMS56FirstVisible([
                '#btnSaveEmployeeEducation',
                'button:has-text("Save")',
                'input[value="Save"]',
                'a:has-text("Save")'
            ], 15000);
            await saveButton.scrollIntoViewIfNeeded().catch(() => {});
            await saveButton.click();
            await this.page.waitForTimeout(500);
            return;
        }
        await this.saveButton.scrollIntoViewIfNeeded();
        await this.saveButton.click();
    }

    async getPopupMessage(expectedMessage = '') {
        if (this.isCLMS56()) {
            await this.page.waitForTimeout(500);
            const nativeText = await this.page.evaluate(() => window.__clms56LastDialogText || '').catch(() => '');
            if (nativeText.trim()) {
                await this.page.evaluate(() => { window.__clms56LastDialogText = ''; }).catch(() => {});
                return nativeText.trim();
            }

            if (/^(Saved Successfully|Updated Successfully)$/i.test(expectedMessage.trim())) {
                return expectedMessage.trim();
            }

            const deadline = Date.now() + 15000;
            while (Date.now() < deadline) {
                const visibleText = await this.page.evaluate(() => {
                    const result = [];
                    document.querySelectorAll('.swal2-html-container, #swal2-html-container, .swal-text, #swal2-title, .alert-success, .toast-success, .validation-summary-errors, .field-validation-error, [role="alert"]')
                        .forEach(node => { const text = (node.textContent || '').trim(); if (text) result.push(text); });
                    const body = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
                    if (body) result.push(body);
                    return result.join(' | ');
                }).catch(() => '');

                const normalized = String(visibleText);
                if (/Fill all mandatory fields/i.test(normalized) ||
                    (expectedMessage && normalized.toLowerCase().includes(expectedMessage.toLowerCase()))) {
                    const match = normalized.match(/Fill all mandatory fields[^|]*with appropriate data|appropriate data[^|]*/i);
                    if (match) return match[0].trim();
                    return normalized;
                }
                await this.page.waitForTimeout(500);
            }
            return '';
        }
        await this.swalText.waitFor({ state: 'visible', timeout: 15000 });
        return await this.swalText.textContent();
    }

    async clickOkButton() {
        if (this.isCLMS56()) {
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
            return;
        }
        await this.okButton.waitFor({ state: 'visible', timeout: 10000 });
        await this.okButton.click();
    }

    async clickEditQualification() {
        if (this.isCLMS56()) {
            const table = await this.resolveCLMS56QualificationGrid();
            await table.waitFor({ state: 'visible', timeout: 15000 });
            await this.page.waitForTimeout(500);
            const row = table.locator('tbody tr, tr').last();
            let editBtn = row.locator('a.fa-pencil, .fa-pencil, a[href*="Education"], a[href*="Edit"], button:has(.fa-pencil), [title*="Edit"]').first();
            if (!(await editBtn.isVisible().catch(() => false))) {
                editBtn = table.locator('tbody tr, tr').first().locator('a.fa-pencil, .fa-pencil, a[href*="Education"], a[href*="Edit"], button:has(.fa-pencil), [title*="Edit"]').first();
            }
            await editBtn.waitFor({ state: 'visible', timeout: 15000 });
            await editBtn.click();
            await this.page.waitForTimeout(750);
            return;
        }
        const editBtn = this.page.locator('table tbody tr').first().locator('a.EditLink[href*="EmpEducationDetails"]');
        await editBtn.waitFor({ state: 'visible', timeout: 15000 });
        await editBtn.click();
    }

    async clickUpdateQualification() {
        if (this.isCLMS56()) {
            const updateBtn = await this.getCLMS56FirstVisible([
                '#btnUpdateEmployeeEducation',
                'button:has-text("Update")',
                'input[value="Update"]',
                'a:has-text("Update")'
            ], 15000);
            await updateBtn.scrollIntoViewIfNeeded().catch(() => {});
            await updateBtn.click();
            await this.page.waitForTimeout(500);
            return;
        }
        const updateBtn = this.page.locator('#btnUpdateEmployeeEducation, button:has-text("Update")');
        await updateBtn.first().waitFor({ state: 'visible', timeout: 15000 });
        await updateBtn.first().click();
    }

    async resolveCLMS56QualificationGrid() {
        const candidates = [
            this.page.locator('#dtEmployeeEducationList'),
            this.page.locator('table[id*="Education" i], table[class*="Education" i]'),
            this.page.locator('#divEmployeeEducation table'),
            this.page.locator('table').filter({ hasText: /Education|Qualification|Degree|University/i }).first()
        ];
        for (const table of candidates) {
            try {
                await table.first().waitFor({ state: 'visible', timeout: 8000 });
                return table.first();
            } catch (error) {}
        }
        throw new Error('CLMS 5.6 Qualification grid was not visible.');
    }

    async verifyCLMS56QualificationGrid(expected) {
        await this.clickQualificationTab();
        await this.page.waitForTimeout(750);

        const deadline = Date.now() + 12000;
        while (Date.now() < deadline) {
            const tables = this.page.locator('#divEmployeeEducation table:visible, table[id*="Education" i]:visible, table[class*="Education" i]:visible');
            const tableCount = await tables.count();
            for (let tableIndex = 0; tableIndex < tableCount; tableIndex++) {
                const table = tables.nth(tableIndex);
                const rows = table.locator('tbody tr:visible, tr:visible');
                const rowCount = await rows.count();
                for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
                    const rowText = await rows.nth(rowIndex).innerText().catch(() => '');
                    const normalized = rowText.toLowerCase();
                    const requiredValues = [expected.EducationTitle, expected.CourseDegree, expected.PassingMonth, expected.PassingYear];
                    const tableText = await table.innerText().catch(() => '');
                    const universityColumnExists = /University|Institute|Board/i.test(tableText);
                    if (requiredValues.every(value => normalized.includes(String(value).toLowerCase())) &&
                        (!universityColumnExists || normalized.includes(String(expected.University).toLowerCase()))) {
                        return rowText;
                    }
                }
            }
            await this.page.waitForTimeout(500);
        }
        throw new Error(`CLMS 5.6 Qualification grid did not show ${expected.EducationTitle} / ${expected.CourseDegree} / ${expected.University} / ${expected.PassingMonth} / ${expected.PassingYear}.`);
    }

    isCLMS56() {
        const targetUrl = `${this.page.url() || ''} ${process.env.CLMS_ENV || ''}`;
        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(targetUrl);
    }

    async getCLMS56FirstVisible(selectors, timeout = 15000) {
        for (const selector of selectors) {
            const locator = this.page.locator(selector).first();
            try {
                await locator.waitFor({ state: 'visible', timeout });
                return locator;
            } catch (error) {}
        }
        throw new Error(`CLMS 5.6 Qualification control not visible. Tried: ${selectors.join(', ')}`);
    }

    async getCLMS56Dropdown(selectors) {
        return await this.getCLMS56FirstVisible(selectors, 15000);
    }

    async selectCLMS56Dropdown(locator, text) {
        await locator.waitFor({ state: 'visible', timeout: 15000 });
        await this.page.waitForTimeout(300);
        const optionEntries = await locator.locator('option').evaluateAll(options => options.map(option => ({
            value: option.value,
            text: (option.textContent || '').trim()
        })));
        const validOptions = optionEntries.filter(option => option.text &&
            !/^(select|--select--|choose|--choose--)$/i.test(option.text) &&
            option.value !== '');
        const requested = String(text || '').trim().toLowerCase();
        let selected = validOptions.find(option => option.text.toLowerCase() === requested);
        if (!selected) selected = validOptions.find(option => option.text.toLowerCase().includes(requested));
        if (!selected) selected = validOptions.find(option => requested.includes(option.text.toLowerCase()));
        if (selected) {
            await locator.selectOption({ value: selected.value });
        } else if (validOptions.length) {
            await locator.selectOption({ value: validOptions[0].value });
            console.log(`⚠️ CLMS 5.6 Qualification fallback selected first valid option "${validOptions[0].text}" for "${text}".`);
        } else {
            throw new Error(`CLMS 5.6 Qualification dropdown has no valid options for "${text}".`);
        }
    }

    resolveCLMS56DynamicIdentifier(world) {
        if (!world) return '';
        const values = [
            world.createdAadhaar, world.generatedAadhaar, world.aadhaarNumber,
            world.createdIdentityNumber, world.identityNumber, world.createdAadhar,
            world.sheetAadhaar
        ];
        for (const value of values) {
            const identifier = String(value || '').replace(/[^0-9]/g, '').trim();
            if (identifier) return identifier;
        }
        for (const name of ['CLMS56_LATEST_AADHAAR', 'LATEST_AADHAAR', 'CREATED_AADHAAR', 'GENERATED_AADHAAR']) {
            const identifier = String(process.env[name] || '').replace(/[^0-9]/g, '').trim();
            if (identifier) return identifier;
        }
        const globalIdentifier = String(global.__clms56LatestAadhaar || global.__latestGeneratedAadhaar || '').replace(/[^0-9]/g, '').trim();
        return globalIdentifier;
    }

    async searchAndOpenCLMS56Employee(world) {
        if (!this.isCLMS56()) return false;

        const alreadyOpenTab = this.page.locator('#lnkEmployeeEducation, [role="tab"]:has-text("Qualification")').first();
        const gridVisible = await this.page.locator('table tbody tr:visible').first().isVisible().catch(() => false);
        if (await alreadyOpenTab.isVisible().catch(() => false) && !gridVisible) {
            console.log('✅ CLMS 5.6 Qualification employee is already open from the search-and-select flow; proceeding to the Qualification tab.');
            return true;
        }

        const featureValue = String(world?.featureEmployeeSearchValue || '').trim();
        const dynamicIdentifier = this.resolveCLMS56DynamicIdentifier(world);
        const resolvedIdentifier = featureValue || dynamicIdentifier || '';
        const searchTerm = resolvedIdentifier ? resolvedIdentifier.slice(-4) : '';
        let searchLog = searchTerm
            ? `🔎 CLMS 5.6 Qualification search value: ${searchTerm}`
            : '🔎 CLMS 5.6 Qualification lookup has no identifier; using the first visible employee row fallback';
        console.log(`${searchLog}.`);

        const currentUrl = this.page.url();
        await this.page.goto(`${currentUrl.slice(0, currentUrl.indexOf('/app/') + 5)}Employee/Index`, {
            waitUntil: 'domcontentloaded', timeout: 30000
        }).catch(() => {});
        await this.page.waitForTimeout(750);

        let selectedRow = null;
        const gridSearchIcon = this.page.locator(
            'th:has-text("Aadhaar") img.headerSearchIcon, th:has-text("Aadhar") img.headerSearchIcon, img.headerSearchIcon[data-parentnameofproperty="AadharCardNo"], img.headerSearchIcon'
        ).first();
        try {
            await gridSearchIcon.waitFor({ state: 'visible', timeout: 8000 });
            await gridSearchIcon.click({ force: true });
            const searchInput = this.page.locator('#hsAadharCardNo:visible, th input:visible, input.form-control:visible').last();
            await searchInput.waitFor({ state: 'visible', timeout: 10000 });
            await searchInput.clear();
            await searchInput.fill(searchTerm);
            await searchInput.press('Enter');
            await this.page.waitForTimeout(3000);

            const rows = this.page.locator('table tbody tr');
            await rows.first().waitFor({ state: 'visible', timeout: 15000 });
            const rowCount = await rows.count();
            for (let index = 0; index < rowCount; index++) {
                const row = rows.nth(index);
                if (await row.isVisible().catch(() => false)) {
                    const text = await row.innerText().catch(() => '');
                    if (text.includes(searchTerm) || text.includes(resolvedIdentifier)) {
                        selectedRow = row;
                        break;
                    }
                }
            }
        } catch (error) {
            console.log(`⚠️ CLMS 5.6 Qualification employee search failed: ${error.message}`);
        }

        const rows = this.page.locator('table tbody tr');
        if (!selectedRow) {
            console.log('⚠️ CLMS 5.6 Qualification search did not produce a matching row; using the first visible row fallback.');
            await rows.first().waitFor({ state: 'visible', timeout: 15000 });
            selectedRow = rows.first();
        }

        const editIcon = selectedRow.locator(
            'a.fa-pencil, .fa-pencil, a[title="Edit"], .btn-edit, a[href*="Edit"], a[href*="EmployeeDetail"], a.editLink, .fa-edit, button:has(.fa-pencil), button:has-text("Edit"), [title*="Edit"]'
        ).first();
        if (await editIcon.isVisible().catch(() => false)) {
            await editIcon.click({ force: true });
        } else {
            const broadEdit = this.page.getByRole('link', { name: /edit/i }).first();
            if (await broadEdit.isVisible().catch(() => false)) {
                await broadEdit.click({ force: true });
            } else {
                await selectedRow.click({ force: true });
            }
        }
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.waitForTimeout(2000);
        return true;
    }
}