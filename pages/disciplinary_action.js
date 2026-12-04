const { expect } = require('@playwright/test');

class DisciplinaryActionPage {
    constructor(page) {
        this.page = page;
        this.disciplinaryMenu = page.locator('#lnkEmployeeDisciplinaryAction2');
        this.createBtn = page.locator('#hrfEmployeeDisciplinaryAction2Create');
        this.actionTakenOnDateInput = page.locator('#ActionTakenOnDate');
        this.reasonDropdown = page.locator('#ReasonID');
        this.issueReportedDateInput = page.locator('#IssueReportedDate');
        this.issueInput = page.locator('#Issue');
        this.actionTakenInput = page.locator('#ActionTaken');
        this.saveBtn = page.locator('[name="btnSaveEmployeeDisciplinaryAction2"]');
        this.cancelBtn = page.locator('[name="btnCancelEmployeeDisciplinaryAction2"]');
        this.updateBtn = page.locator('#btnUpdateEmployeeDisciplinaryAction2');
        this.disciplinaryTable = page.locator('#divEmployeeDisciplinaryAction2');
        this.listTable = page.locator('#dtEmployeeDisciplinaryAction2List');
        this.popupMessageDiv = page.locator('.bootbox-body, .swal-text, .alert, .toast-message');
        this.calendarClearBtn = page.locator('.datepicker-days th.clear, th.clear, .datepicker th.clear').filter({ hasText: 'Clear' }).first();
    }

    async navigateToDisciplinaryAction() {
        await this.disciplinaryMenu.click();
    }

    async verifyCreateVisible() {
        await expect(this.createBtn).toBeVisible();
    }

    async clickCreate() {
        await this.clickPopupOKIfVisible().catch(() => {});
        await this.page.waitForTimeout(300);
        await this.createBtn.click({ force: true, timeout: 10000 });
    }

    async clickPopupOKIfVisible() {
        const okButton = this.page.locator('.swal-button--confirm, .swal2-confirm, .swal-modal button.confirm, button:has-text("OK")').first();
        if (await okButton.isVisible({ timeout: 1500 }).catch(() => false)) {
            await okButton.click({ force: true });
            await this.page.waitForTimeout(500);
        }
    }

    async clickEditIcon() {
        const firstRow = this.listTable.locator('tbody tr').first();
        await firstRow.waitFor({ state: 'visible', timeout: 10000 });
        const detailLink = firstRow.locator('a[name="btnEditEmployeeMedicalCheckup"]').first();
        await detailLink.waitFor({ state: 'attached', timeout: 10000 });
        await detailLink.click({ force: true });
        await this.page.waitForTimeout(500);
    }

    async setActionTakenOnDateFirstOfMonth() {
        const today = new Date();
        await this.selectDateFromCalendar(
            this.actionTakenOnDateInput,
            new Date(today.getFullYear(), today.getMonth(), 1)
        );
    }

    async clearAndSetActionTakenOnDateToday() {
        await this.actionTakenOnDateInput.click({ force: true });
        await this.page.waitForTimeout(300);

        const clearBtn = this.page.locator('.datepicker-days th.clear, th.clear, .datepicker th.clear').first();
        if (await clearBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
            await clearBtn.click({ force: true });
            await this.page.waitForTimeout(300);
        }

        await this.selectDateFromCalendar(this.actionTakenOnDateInput, new Date());
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../utilities/environmentConfig').resolveAppUrl();
        } catch (_error) {
            configuredUrl = '';
        }
        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(
            `${this.page.url() || ''} ${configuredUrl} ${process.env.CLMS_ENV || ''}`
        );
    }

    async selectReasonByValue(value = "14") {
        if (this.isCLMS56()) {
            await this.reasonDropdown.waitFor({ state: 'visible', timeout: 10000 });
            const options = await this.reasonDropdown.locator('option').evaluateAll(items => items
                .map(item => ({ value: item.value, text: item.text.trim() }))
                .filter(item => item.value && item.text && !/^select/i.test(item.text)));

            if (!options.length) throw new Error('No valid Reason option is available in CLMS 5.6.');

            const disciplinaryReason = options.find(item => /disciplinary/i.test(item.text));
            const selected = disciplinaryReason || options[0];
            await this.reasonDropdown.selectOption({ value: selected.value });
            await this.reasonDropdown.dispatchEvent('change').catch(() => {});
            return;
        }

        await this.reasonDropdown.selectOption({ value: value });
    }

    async setIssueReportedDateToday() {
        await this.selectDateFromCalendar(this.issueReportedDateInput, new Date());
    }

    async setIssue(issueText) {
        if (issueText === "") {
            await this.issueInput.fill("");
        } else {
            await this.issueInput.fill(issueText);
        }
    }

    async setActionTaken(actionText) {
        if (actionText === "") {
            await this.actionTakenInput.fill("");
        } else {
            await this.actionTakenInput.fill(actionText);
        }
    }

    async verifyCancelVisible() {
        await expect(this.cancelBtn).toBeVisible();
    }

    async clickCancel() {
        await this.cancelBtn.click();
    }

    async verifySaveVisible() {
        await expect(this.saveBtn).toBeVisible();
    }

    async clickSave() {
        if (this.isCLMS56()) {
            if (await this.actionTakenOnDateInput.isVisible({ timeout: 1000 }).catch(() => false)) {
                const dateValue = (await this.actionTakenOnDateInput.inputValue().catch(() => '')).trim();
                if (!dateValue) await this.selectDateFromCalendar(this.actionTakenOnDateInput, new Date());
            }

            const statusSelect = this.page.locator('select:visible').filter({ has: this.page.locator('option') }).last();
            if (await statusSelect.isVisible({ timeout: 1500 }).catch(() => false)) {
                const options = await statusSelect.locator('option').evaluateAll(items => items
                    .map(item => ({ value: item.value, text: item.text.trim() }))
                    .filter(item => item.value && item.text && !/^select/i.test(item.text)));
                const active = options.find(item => /^active$/i.test(item.text)) || options[0];
                if (active) {
                    await statusSelect.selectOption({ value: active.value });
                    await statusSelect.dispatchEvent('change').catch(() => {});
                }
            }

            const fileInput = this.page.locator('input[type="file"]:visible').first();
            if (await fileInput.isVisible({ timeout: 1500 }).catch(() => false)) {
                const fileValue = (await fileInput.inputValue().catch(() => '')).trim();
                if (!fileValue) await this.uploadDocument('sample.png');
            }
        }

        await this.saveBtn.click();

        if (this.isCLMS56()) {
            const mandatoryPopup = this.page.locator('.swal-overlay--show-modal, .swal2-popup, .modal:visible, .alert:visible')
                .filter({ hasText: /mandatory|CannotBe|appropriate data/i }).first();
            if (await mandatoryPopup.isVisible({ timeout: 1500 }).catch(() => false)) {
                await this.clickPopupOK();
            }
        }
    }

    async verifyUpdateVisible() {
        await expect(this.updateBtn).toBeVisible();
    }

    async clickUpdate() {
        await this.updateBtn.click();
    }

    async getPopupMessage() {
        await this.page.waitForTimeout(400);
        const candidates = this.page.locator('.swal-overlay--show-modal, .swal-modal, .swal2-popup, .bootbox, .modal:visible, .alert:visible');
        const count = await candidates.count();
        for (let i = 0; i < count; i++) {
            const candidate = candidates.nth(i);
            if (await candidate.isVisible({ timeout: 500 }).catch(() => false)) {
                const text = (await candidate.textContent().catch(() => '')).replace(/\s+/g, ' ').trim();
                if (/Updated Successfully/i.test(text)) return text;
            }
        }
        for (let i = 0; i < count; i++) {
            const candidate = candidates.nth(i);
            if (await candidate.isVisible({ timeout: 500 }).catch(() => false)) {
                const text = (await candidate.textContent().catch(() => '')).replace(/\s+/g, ' ').trim();
                if (/Saved Successfully|mandatory fields|CannotBe|already exists|appropriate data/i.test(text)) return text;
            }
        }

        const bodyText = (await this.page.locator('body').textContent().catch(() => '')).replace(/\s+/g, ' ').trim();
        const matches = bodyText.match(/.{0,80}(Saved Successfully|mandatory fields|CannotBe|already exists|Updated Successfully|appropriate data).{0,120}/gi);
        return matches ? matches.join(' ').trim() : '';
    }

    async getTableFirstRowData() {
        const firstRow = this.listTable.locator('tbody tr').first();
        await firstRow.waitFor({ state: 'visible', timeout: 10000 });
        const dateText = await firstRow.locator('td').nth(0).textContent();
        const reasonText = await firstRow.locator('td').nth(1).textContent();
        const issueReportedDateText = await firstRow.locator('td').nth(2).textContent();
        const issueText = await firstRow.locator('td').nth(3).textContent();
        const actionText = await firstRow.locator('td').nth(4).textContent();
        return {
            date: dateText ? dateText.trim() : "",
            reason: reasonText ? reasonText.trim() : "",
            issueReportedDate: issueReportedDateText ? issueReportedDateText.trim() : "",
            issue: issueText ? issueText.trim() : "",
            action: actionText ? actionText.trim() : ""
        };
    }

    async selectDateFromCalendar(inputLocator, targetDate) {
        await inputLocator.click({ force: true });
        const daysPanel = this.page.locator('.datepicker-days:visible').first();
        await daysPanel.waitFor({ state: 'visible', timeout: 10000 });

        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        const targetMonth = targetDate.getMonth();
        const targetYear = targetDate.getFullYear();
        const targetDay = targetDate.getDate();

        for (let attempt = 0; attempt < 24; attempt++) {
            const headerText = (await daysPanel.locator('th.datepicker-switch').first().innerText().catch(() => '')).trim();
            const match = headerText.match(/^([A-Za-z]+)\s+(\d{4})$/);
            if (!match) throw new Error(`CLMS 5.5 disciplinary datepicker header could not be parsed: "${headerText}"`);

            const monthIndex = monthNames.findIndex(month => month.toLowerCase().startsWith(match[1].toLowerCase()));
            const headerYear = Number(match[2]);
            if (monthIndex === targetMonth && headerYear === targetYear) break;

            const headerValue = headerYear * 12 + monthIndex;
            const targetValue = targetYear * 12 + targetMonth;
            const navigationButton = headerValue > targetValue
                ? daysPanel.locator('th.prev').first()
                : daysPanel.locator('th.next').first();

            await navigationButton.waitFor({ state: 'visible', timeout: 5000 });
            await navigationButton.click({ force: true });
            await this.page.waitForTimeout(300);
        }

        const dayCells = daysPanel.locator('td.day:not(.old):not(.new)');
        const count = await dayCells.count();
        for (let i = 0; i < count; i++) {
            const cell = dayCells.nth(i);
            const text = (await cell.innerText().catch(() => '')).trim();
            if (text === String(targetDay)) {
                await cell.click({ force: true });
                await this.page.waitForTimeout(300);
                await inputLocator.evaluate((node) => {
                    node.dispatchEvent(new Event('input', { bubbles: true }));
                    node.dispatchEvent(new Event('change', { bubbles: true }));
                    node.dispatchEvent(new Event('blur', { bubbles: true }));
                });
                return;
            }
        }
        throw new Error(`CLMS 5.5 disciplinary datepicker could not find day ${targetDay}.`);
    }

    async clickPopupOK() {
        const okButton = this.page.locator('.swal-button--confirm, .swal2-confirm, .swal-modal button.confirm, button:has-text("OK")').first();
        await okButton.waitFor({ state: 'visible', timeout: 5000 });
        await okButton.click({ force: true });
        await this.page.waitForTimeout(500);
    }

    async uploadDocument(fileName = 'sample.png') {
        const path = require('path');
        const absolutePath = path.resolve(process.cwd(), 'test-data', fileName);
        const fileInput = this.page.locator('input[type="file"]:visible').first();
        await fileInput.waitFor({ state: 'attached', timeout: 10000 });
        await fileInput.setInputFiles(absolutePath);
        await this.page.waitForTimeout(500);
    }

    async completeAndSaveForUpdateScenario() {
        const statusSelect = this.page.locator('select:visible').filter({ has: this.page.locator('option') }).last();
        if (await statusSelect.isVisible({ timeout: 3000 }).catch(() => false)) {
            const options = await statusSelect.locator('option').evaluateAll(items => items
                .map(item => ({ value: item.value, text: item.text.trim() }))
                .filter(item => item.value && item.text && !/^select/i.test(item.text)));
            const active = options.find(item => /^active$/i.test(item.text)) || options[0];
            if (active) {
                await statusSelect.selectOption({ value: active.value });
                await statusSelect.dispatchEvent('change').catch(() => {});
            }
        }

        const remark = this.page.locator('textarea:visible').first();
        if (await remark.isVisible({ timeout: 3000 }).catch(() => false)) {
            if (!(await remark.inputValue().catch(() => '')).trim()) {
                await remark.fill('Automation Remark');
            }
        }

        await this.uploadDocument('sample.png');
        await this.saveBtn.click({ force: true });
    }

    async completeDuplicateScenarioMandatoryFields() {
        const statusSelect = this.page.locator('select:visible').filter({ has: this.page.locator('option') }).last();
        if (await statusSelect.isVisible({ timeout: 3000 }).catch(() => false)) {
            const options = await statusSelect.locator('option').evaluateAll(items => items
                .map(item => ({ value: item.value, text: item.text.trim() }))
                .filter(item => item.value && item.text && !/^select/i.test(item.text)));
            const active = options.find(item => /^active$/i.test(item.text)) || options[0];
            if (active) {
                await statusSelect.selectOption({ value: active.value });
                await statusSelect.dispatchEvent('change').catch(() => {});
            }
        }

        const remark = this.page.locator('textarea:visible').first();
        if (await remark.isVisible({ timeout: 3000 }).catch(() => false)) {
            const currentRemark = (await remark.inputValue().catch(() => '')).trim();
            if (!currentRemark) {
                await remark.fill('Duplicate automation testing');
                await remark.dispatchEvent('input').catch(() => {});
                await remark.dispatchEvent('change').catch(() => {});
            }
        }

        await this.uploadDocument('sample.png');
    }
}

module.exports = DisciplinaryActionPage;