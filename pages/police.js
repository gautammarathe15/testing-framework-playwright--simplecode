import { expect } from '@playwright/test';

export class PoliceVerificationPage {
    constructor(page) {
        this.page = page;
        this.policeTab = page.locator('#lnkEmployeePoliceVerification');
        this.createBtn = page.locator('#hrfEmployeePoliceVerificationCreate');
        this.verificationDateInput = page.locator('#VerificationDate');
        this.descriptionInput = page.locator('#Description');
        this.saveBtn = page.locator('#btnSaveEmployeePoliceVerification');
        this.updateBtn = page.locator('#btnUpdateEmployeePoliceVerification');
        this.editIcon = page.locator('[name="btnEditEmployeePoliceVerification"], #btnEditEmployeePoliceVerification, .fa-pencil');
        this.popupMsg = page.locator('.swal-text, .bootbox-body, .modal-body, .alert-success, [role="alertdialog"]').first();
        this.popupOkBtn = page.locator('.swal-button--confirm, .swal2-confirm, .bootbox-accept, button:has-text("OK")').first();
        this.table = page.locator('table').filter({ has: page.locator('th:has-text("Verification Date"), th:has-text("Description")') }).first();
    }

    async navigateToPoliceTab() {
        await this.policeTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.policeTab.click();
    }

    async clickCreate() {
        await expect(this.createBtn).toBeVisible();
        await this.createBtn.click();
        await this.page.waitForTimeout(500);
    }

   async selectVerificationDateFromCalendar(targetDate) {
        await this.verificationDateInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.verificationDateInput.click();
        await this.page.waitForTimeout(500);

        const day = targetDate.getDate();
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const targetMonthStr = monthNames[targetDate.getMonth()];
        const targetYearStr = targetDate.getFullYear().toString();

        for (let attempt = 0; attempt < 24; attempt++) {
            const currentView = await this.page.locator('.datepicker-days .datepicker-switch').first().textContent().catch(() => "");
            if (currentView && currentView.includes(targetMonthStr) && currentView.includes(targetYearStr)) {
                break;
            }

            const prevBtn = this.page.locator('.datepicker-days .prev').first();
            if (await prevBtn.isVisible().catch(() => false)) {
                await prevBtn.click();
                await this.page.waitForTimeout(300);
            } else {
                break;
            }
        }

        const dayCells = this.page.locator('.datepicker-days td.day:not(.old):not(.new)');
        const count = await dayCells.count();
        let clicked = false;

        for (let i = 0; i < count; i++) {
            const cell = dayCells.nth(i);
            const text = (await cell.textContent()).trim();
            if (parseInt(text, 10) === day) {
                await cell.click();
                clicked = true;
                break;
            }
        }

        if (!clicked) {
            const fallbackCell = this.page.locator('.datepicker-days td.day:not(.old):not(.new)').first();
            if (await fallbackCell.isVisible({ timeout: 2000 }).catch(() => false)) {
                await fallbackCell.click();
            }
        }
        await this.page.waitForTimeout(500);
    }

    async enterDescription(descriptionText) {
        await this.descriptionInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.descriptionInput.fill('');
        await this.descriptionInput.fill(descriptionText);
    }

    async clickSave() {
        await expect(this.saveBtn).toBeVisible();
        await this.saveBtn.click();
        await this.page.waitForTimeout(1500);
    }

    async clickUpdate() {
        await expect(this.updateBtn).toBeVisible();
        await this.updateBtn.click();
        await this.page.waitForTimeout(1500);
    }

    async getPopupMessage() {
        const candidates = this.page.locator('.swal-modal, .swal2-popup, .bootbox, .modal-dialog, .alert-success, [role="alertdialog"]');
        for (let i = 0; i < await candidates.count(); i++) {
            const candidate = candidates.nth(i);
            if (await candidate.isVisible().catch(() => false)) {
                const text = await candidate.innerText().catch(() => '');
                if (text && text.trim()) return text.trim();
            }
        }
        try {
            await this.popupMsg.waitFor({ state: 'visible', timeout: 5000 });
            return await this.popupMsg.textContent();
        } catch (e) {
            return '';
        }
    }

    async handlePopup() {
        if (await this.popupOkBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
            await this.popupOkBtn.click({ force: true });
            await this.page.waitForTimeout(500);
        }
    }

    async clickEdit() {
        await this.handlePopup();

        await this.policeTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.policeTab.click();
        await this.page.waitForTimeout(1000);

        const exactEdit = this.page.locator(
            'a.EditLink[name="btnEditEmployeePoliceVerification"]:has(.fa-pencil), ' +
            'a[name="btnEditEmployeePoliceVerification"]:has(.fa-pencil)'
        ).last();

        await expect(exactEdit).toBeVisible({ timeout: 15000 });
        await exactEdit.click();
        await this.page.waitForTimeout(1000);

        await this.verificationDateInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.descriptionInput.waitFor({ state: 'visible', timeout: 10000 });
    }

    async setNextVerificationDate(targetDate) {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const formatted = `01-${monthNames[targetDate.getMonth()]}-${targetDate.getFullYear()}`;

        let nextInput = this.page.locator('#NextVerificationDate, #NextVerification, [id*="NextVerification" i], [name*="NextVerification" i]').first();

        if (!await nextInput.isVisible().catch(() => false)) {
            const label = this.page.getByText(/^\s*Next\s*Verification\s*Date\s*$/i).first();
            if (await label.isVisible().catch(() => false)) {
                const labelContainer = label.locator('xpath=ancestor::td[1] | xpath=ancestor::div[1]');
                const nearby = labelContainer.locator('input').filter({ visible: true });
                if (await nearby.count()) nextInput = nearby.first();
            }
        }

        if (!await nextInput.isVisible().catch(() => false)) {
            const visibleInputs = this.page.locator('input[type="text"], input:not([type])').filter({ visible: true });
            const dateCandidates = [];
            for (let i = 0; i < await visibleInputs.count(); i++) {
                const input = visibleInputs.nth(i);
                const id = await input.getAttribute('id').catch(() => '') || '';
                const name = await input.getAttribute('name').catch(() => '') || '';
                if (id === 'VerificationDate' || name === 'VerificationDate') continue;
                const value = await input.inputValue().catch(() => '');
                if (/\d{2}-[A-Za-z]{3}-\d{4}/.test(value) || /date/i.test(`${id} ${name}`)) {
                    dateCandidates.push(input);
                }
            }
            if (dateCandidates.length) nextInput = dateCandidates[dateCandidates.length - 1];
        }

        await expect(nextInput).toBeVisible({ timeout: 10000 });

        await nextInput.click();
        await this.page.waitForTimeout(300);

        const targetMonth = monthNames[targetDate.getMonth()];
        const targetYear = String(targetDate.getFullYear());

        for (let attempt = 0; attempt < 24; attempt++) {
            const switchText = await this.page.locator('.datepicker-days .datepicker-switch').first().textContent().catch(() => '');
            if (switchText.includes(targetMonth) && switchText.includes(targetYear)) break;

            const nextBtn = this.page.locator('.datepicker-days .next').first();
            if (await nextBtn.isVisible().catch(() => false)) {
                await nextBtn.click();
                await this.page.waitForTimeout(250);
            } else break;
        }

        const firstDay = this.page.locator('.datepicker-days td.day:not(.old):not(.new)').filter({ hasText: /^1$/ }).first();
        if (await firstDay.isVisible().catch(() => false)) {
            await firstDay.click();
        } else {
            await nextInput.fill(formatted);
            await nextInput.dispatchEvent('input');
            await nextInput.dispatchEvent('change');
            await nextInput.dispatchEvent('blur');
        }

        await this.page.waitForTimeout(500);
        await expect(nextInput).toHaveValue(/01-[A-Za-z]{3}-\d{4}/);
    }

    async verifyTableDetails(expectedDate, expectedDescription) {
        await this.table.waitFor({ state: 'visible', timeout: 10000 });
        await this.page.waitForTimeout(1000);

        const targetRow = this.table.locator('tbody tr').filter({ hasText: expectedDate }).first();
        await expect(targetRow).toBeVisible();
        const rowText = await targetRow.textContent();
        expect(rowText).toContain(expectedDate);
        expect(rowText).toContain(expectedDescription);
    }
}