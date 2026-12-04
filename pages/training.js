class TrainingPage {
    constructor(page) {
        this.page = page;
        this.trainingTab = page.locator('#lnkEmployeeTraining');
        this.createTrainingBtn = page.locator('#hrfEmployeeTrainingCreate');
        this.programDropdown = page.locator('select#ProgramID, select[name="ProgramID"]');
        this.fromDateInput = page.locator('#FromDate');
        this.toDateInput = page.locator('#ToDate');
        this.totalDaysInput = page.locator('#TotalDays');
        this.hoursInput = page.locator('#HoursPerDay');
        this.conductedByInput = page.locator('input[name="ConductedBy"]');
        this.conductedCompanyInput = page.locator('input[name="ConductedCompany"]');
        this.saveBtn = page.locator('#btnSaveEmployeeTraining');
        this.swalText = page.locator('.swal-text');
        this.swalOkBtn = page.locator('.swal-button--confirm');
        this.joiningDateSpan = page.locator('span#spnEmployeeJoinDate');
        this.trainingTable = page.locator('#dtEmployeeTrainingList');
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {}

        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
            `${this.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
        );
    }

    async searchAndSelectPersistedEmployee(identityNumber) {
        const resolvedIdentity = String(identityNumber || '').trim();
        if (!resolvedIdentity) {
            throw new Error('Training employee lookup requires the persisted Card identity number.');
        }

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
                const editIcon = row.locator(
                    'a.fa-pencil, a[title="Edit"], .btn-edit, a[href*="Edit"], .fa-edit, button:has-text("Edit")'
                ).first();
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

        await searchInput.clear();
        await searchInput.fill(resolvedIdentity.slice(-4));
        await searchInput.press('Enter');
        await this.page.waitForTimeout(5000);

        const retriedRowCount = await rows.count();
        for (let index = 0; index < retriedRowCount; index++) {
            const row = rows.nth(index);
            if (!(await row.isVisible().catch(() => false))) continue;

            const text = await row.innerText().catch(() => '');
            if (text.includes(resolvedIdentity) || (suffix && text.includes(suffix))) {
                const editIcon = row.locator(
                    'a.fa-pencil, a[title="Edit"], .btn-edit, a[href*="Edit"], .fa-edit, button:has-text("Edit")'
                ).first();
                await editIcon.waitFor({ state: 'visible', timeout: 15000 });
                await editIcon.click({ force: true });
                await this.page.waitForTimeout(2000);
                return;
            }
        }

        throw new Error(`No employee row matched persisted identity ${resolvedIdentity} for Training.`);
    }

    async navigateToTraining() {
        await this.trainingTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.trainingTab.click();
    }

    async clickCreate() {
        await this.createTrainingBtn.waitFor({ state: 'visible', timeout: 10000 });
        await this.createTrainingBtn.click();
    }

    async selectProgram(value) {
        await this.programDropdown.waitFor({ state: 'visible', timeout: 10000 });
        await this.programDropdown.selectOption(value);
    }

    async enterDates(fromDate, toDate) {
        if (fromDate) {
            await this.fromDateInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.fromDateInput.evaluate((el, val) => {
                el.value = val;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('blur', { bubbles: true }));
            }, fromDate);
        }
        if (toDate) {
            await this.toDateInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.toDateInput.evaluate((el, val) => {
                el.value = val;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                el.dispatchEvent(new Event('blur', { bubbles: true }));
            }, toDate);
        }
    }

    async enterDetails(hours, conductedBy, conductedCompany) {
        if (hours !== null) {
            await this.hoursInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.hoursInput.evaluate((el, val) => {
                el.value = val;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }, hours);
        }
        if (conductedBy !== null) {
            await this.conductedByInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.conductedByInput.fill('');
            if (conductedBy !== '') await this.conductedByInput.fill(conductedBy);
        }
        if (conductedCompany !== null) {
            await this.conductedCompanyInput.waitFor({ state: 'visible', timeout: 10000 });
            await this.conductedCompanyInput.fill('');
            if (conductedCompany !== '') await this.conductedCompanyInput.fill(conductedCompany);
        }
    }

    async clickSave() {
        await this.saveBtn.waitFor({ state: 'visible', timeout: 5000 });
        await this.saveBtn.click({ force: true });
    }

    async handlePopup() {
        const nativeFallback = this.page.locator('.swal-text, .swal2-html-container, .swal2-title, [role="alertdialog"]:visible').last();
        if (await nativeFallback.isVisible({ timeout: 3000 }).catch(() => false)) {
            const okBtn = this.page.locator('.swal-button--confirm, .swal2-confirm, button:has-text("OK")').last();
            if (await okBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
                await okBtn.click({ force: true });
            }
            return;
        }

        const okBtn = this.swalOkBtn;
        if (await okBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await okBtn.click({ force: true });
        }
    }

    async getPopupMessage() {
        const popup = this.page.locator('.swal-text, .swal2-html-container, .swal2-title, [role="alertdialog"]:visible').last();
        await popup.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
        if (await popup.isVisible().catch(() => false)) {
            return await popup.textContent() || '';
        }

        await this.page.waitForTimeout(300);
        return await this.swalText.textContent().catch(() => '') || '';
    }

    async getJoiningDate() {
        await this.joiningDateSpan.waitFor({ state: 'visible', timeout: 10000 });
        const text = await this.joiningDateSpan.textContent();
        return text ? text.trim() : '';
    }

    async getContractEndDate() {
        try {
            const bodyText = await this.page.locator('body').textContent();
            const match = bodyText.match(/Contract Period\s*:\s*[0-9]{1,2}-[A-Za-z]{3}-[0-9]{4}\s*-\s*([0-9]{1,2}-[A-Za-z]{3}-[0-9]{4})/);
            if (match && match[1]) {
                const dateObj = new Date(match[1].trim());
                if (!isNaN(dateObj)) {
                    let month = '' + (dateObj.getMonth() + 1);
                    let day = '' + dateObj.getDate();
                    const year = dateObj.getFullYear();
                    if (month.length < 2) month = '0' + month;
                    if (day.length < 2) day = '0' + day;
                    return [year, month, day].join('-');
                }
            }
        } catch (e) {}

        const joinDateStr = await this.getJoiningDate();
        if (joinDateStr) {
            const d = new Date(joinDateStr);
            if (!isNaN(d)) {
                d.setFullYear(d.getFullYear() + 1);
                let month = '' + (d.getMonth() + 1);
                let day = '' + d.getDate();
                const year = d.getFullYear();
                if (month.length < 2) month = '0' + month;
                if (day.length < 2) day = '0' + day;
                return [year, month, day].join('-');
            }
        }
        return '2026-12-31';
    }

    async getTrainingRows() {
        await this.page.waitForTimeout(1500);

        if (!this.isCLMS56()) {
            await this.trainingTable.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
            const rowCount = await this.trainingTable.locator('tbody tr').count();
            const values = [];
            for (let index = 0; index < rowCount; index++) {
                const text = await this.trainingTable.locator('tbody tr').nth(index).innerText().catch(() => '');
                if (text.trim()) values.push(text);
            }
            return values;
        }

        const tables = this.page.locator('table:visible');
        const tableCount = await tables.count();
        const values = [];

        for (let tableIndex = 0; tableIndex < tableCount; tableIndex++) {
            const table = tables.nth(tableIndex);
            const rows = table.locator('tbody tr:visible');
            const rowCount = await rows.count();

            for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
                const text = await rows.nth(rowIndex).innerText().catch(() => '');
                if (text.trim()) values.push(text);
            }
        }

        if (values.length === 0) {
            await this.trainingTable.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
            const rows = this.trainingTable.locator('tbody tr:visible');
            const rowCount = await rows.count();
            for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
                const text = await rows.nth(rowIndex).innerText().catch(() => '');
                if (text.trim()) values.push(text);
            }
        }

        return values;
    }

    normalizeTrainingText(text) {
        return String(text || '')
            .replace(/\u00a0/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    async getSafeCLMS56TrainingDates(joinDateStr, contractEndDateStr) {
        if (!this.isCLMS56()) return null;

        const parseTrainingDate = (value) => {
            const match = String(value || '').trim().match(/(\d{1,2})[-/](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[-/](\d{4})/i);
            if (!match) return null;
            const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
            return new Date(Number(match[3]), months[match[2].toLowerCase()], Number(match[1]));
        };

        const parseIsoDate = (value) => {
            const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
            return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
        };

        const joinDate = parseTrainingDate(joinDateStr) || parseIsoDate(joinDateStr);
        let endDate = parseIsoDate(contractEndDateStr);
        if (!joinDate || !endDate) return null;

        const existingRows = await this.getTrainingRows();
        const datePattern = /(\d{1,2}-[A-Za-z]{3}-[0-9]{4})/g;
        let latestExistingEnd = null;

        for (const row of existingRows) {
            const dates = [...String(row).matchAll(datePattern)].map(match => parseTrainingDate(match[1])).filter(Boolean);
            if (dates.length >= 2) {
                const rowEnd = new Date(Math.max(...dates.map(date => date.getTime())));
                if (!latestExistingEnd || rowEnd > latestExistingEnd) latestExistingEnd = rowEnd;
            }
        }

        if (!latestExistingEnd) return null;

        const overlaps = (start, end) => start <= latestExistingEnd && end >= latestExistingEnd;
        let start = new Date(joinDate);
        let end = new Date(endDate);

        if (overlaps(start, end)) {
            start = new Date(latestExistingEnd);
            start.setDate(start.getDate() + 1);
            end = new Date(start);
            if (end < joinDate) end = new Date(joinDate);
        }

        const format = date => {
            const month = '' + (date.getMonth() + 1);
            const day = '' + date.getDate();
            const year = date.getFullYear();
            return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
        };

        return { fromDate: format(start), toDate: format(end) };
    }

    async getNextNonOverlappingTrainingDates() {
        if (!this.isCLMS56()) return null;

        const existingRows = await this.getTrainingRows();
        let latestEnd = null;

        for (const row of existingRows) {
            const dates = [...String(row).matchAll(/(\d{1,2}-[A-Za-z]{3}-[0-9]{4})/g)]
                .map(match => this.parseTrainingDate(match[1]))
                .filter(Boolean);

            for (const date of dates) {
                if (!latestEnd || date > latestEnd) latestEnd = date;
            }
        }

        let start;
        if (latestEnd) {
            start = new Date(latestEnd);
            start.setDate(start.getDate() + 1);
        } else {
            const joinDate = this.parseTrainingDate(await this.getJoiningDate()) || new Date();
            start = joinDate;
        }

        const end = new Date(start);
        end.setMonth(end.getMonth() + 4);

        const format = date => {
            const month = '' + (date.getMonth() + 1);
            const day = '' + date.getDate();
            const year = date.getFullYear();
            return [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
        };

        return { fromDate: format(start), toDate: format(end) };
    }

    parseTrainingDate(value) {
        const match = String(value || '').trim().match(/(\d{1,2})[-/](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[-/](\d{4})/i);
        if (!match) {
            const iso = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
            return iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : null;
        }
        const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
        return new Date(Number(match[3]), months[match[2].toLowerCase()], Number(match[1]));
    }

    async verifyTrainingRow(expectedValues) {
        const rows = await this.getTrainingRows();
        for (const row of rows) {
            const normalizedRow = this.normalizeTrainingText(row);
            if (expectedValues.every(value => normalizedRow.includes(this.normalizeTrainingText(value)))) {
                return true;
            }
        }
        return false;
    }
}

module.exports = TrainingPage;