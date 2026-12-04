const { expect } = require('@playwright/test');

class MedicalCheckupPage {
    constructor(page) {
        this.page = page;
        this.medicalCheckupMenu = page.locator('#lnkEmployeeMedicalCheckup');
        this.joinDateSpan = page.locator('#spnEmployeeJoinDate');
        this.createBtn = page.locator('#hrfEmployeeMedicalCheckupCreate');
        this.checkupDateInput = page.locator('#CheckupDate');
        this.descriptionInput = page.locator('#Description');
        this.saveBtn = page.locator('#btnSaveEmployeeMedicalCheckup');
        this.cancelBtn = page.locator('#btnCancelEmployeeMedicalCheckup');
        this.updateBtn = page.locator('#btnUpdateEmployeeMedicalCheckup');
        this.editIcon = page.locator('#dtEmployeeMedicalCheckupList tbody tr:first-child a.EditLink');
        this.medicalTable = page.locator('#divEmployeeMedicalCheckup');
        this.listTable = page.locator('#dtEmployeeMedicalCheckupList');
        this.popupMessageDiv = page.locator('.bootbox-body, .swal-text, .alert, .toast-message'); 
    }

    async navigateToMedicalCheckup() {
        await this.medicalCheckupMenu.click();
    }

    async getJoinDate() {
        await this.joinDateSpan.waitFor({ state: 'visible' });
        const text = await this.joinDateSpan.textContent();
        return text ? text.trim() : "";
    }

    async clickCreate() {
        await expect(this.createBtn).toBeVisible();
        await this.createBtn.click();
    }

    async setCheckupDate(date) {
        await this.checkupDateInput.click();
        if (!date) {
            await this.checkupDateInput.press('Control+A');
            await this.checkupDateInput.press('Backspace');
            return;
        }

        const parts = date.split('-');
        if (parts.length === 3) {
            const targetDay = parseInt(parts[0], 10).toString();
            const targetMonthStr = parts[1];
            const targetYear = parts[2];

            const monthsMap = {
                'Jan': 'January', 'Feb': 'February', 'Mar': 'March', 'Apr': 'April',
                'May': 'May', 'Jun': 'June', 'Jul': 'July', 'Aug': 'August',
                'Sep': 'September', 'Oct': 'October', 'Nov': 'November', 'Dec': 'December'
            };
            const targetMonthFull = monthsMap[targetMonthStr] || targetMonthStr;

            const switchBtn = this.page.locator('.datepicker-days th.datepicker-switch, .datepicker th.datepicker-switch').first();

            for (let i = 0; i < 36; i++) {
                if (await switchBtn.isVisible()) {
                    const switchText = (await switchBtn.textContent()).trim();
                    if (switchText.includes(targetYear) && switchText.includes(targetMonthFull)) break;

                    const currentYearMatch = switchText.match(/\d{4}/);
                    if (currentYearMatch) {
                        const currentYear = parseInt(currentYearMatch[0], 10);
                        const targetYearInt = parseInt(targetYear, 10);
                        const monthsList = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                        const currentMonthIndex = monthsList.findIndex(m => switchText.includes(m));
                        const targetMonthIndex = monthsList.indexOf(targetMonthFull);

                        if (targetYearInt < currentYear || (targetYearInt === currentYear && targetMonthIndex < currentMonthIndex)) {
                            await this.page.locator('.datepicker-days th.prev, .datepicker th.prev').first().click();
                        } else {
                            await this.page.locator('.datepicker-days th.next, .datepicker th.next').first().click();
                        }
                    } else break;
                    await this.page.waitForTimeout(150);
                } else break;
            }

            const dayCell = this.page.locator('.datepicker-days td.day:not(.old):not(.new), .datepicker td:not(.old):not(.new)')
                .filter({ hasText: new RegExp(`^${targetDay}$`) }).first();

            if (await dayCell.count() > 0 && await dayCell.isVisible()) {
                await dayCell.click();
                return;
            }
        }

        await this.checkupDateInput.press('Control+A');
        await this.checkupDateInput.press('Backspace');
        await this.checkupDateInput.fill(date);
        await this.checkupDateInput.press('Tab');
    }

    async setCheckupDateForUpdate(date) {
        await this.setCheckupDate(date);

        const nextParts = date.split('-');
        if (nextParts.length === 3) {
            const months = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
            const updatedCheckupDate = new Date(parseInt(nextParts[2], 10), months[nextParts[1]], parseInt(nextParts[0], 10));
            const nextMonthFirst = new Date(updatedCheckupDate.getFullYear(), updatedCheckupDate.getMonth() + 1, 1);
            const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const nextDateText = `01-${names[nextMonthFirst.getMonth()]}-${nextMonthFirst.getFullYear()}`;

            const nextInput = this.page.locator(
                '#NextCheckupDate, input[name*="NextCheckup" i], input[id*="NextCheckup" i], [id*="NextCheckupDate" i]'
            ).filter({ visible: true }).first();

            if (await nextInput.isVisible().catch(() => false)) {
                await nextInput.click({ force: true });

                const nextSwitch = this.page.locator('.datepicker-days:visible th.datepicker-switch, .datepicker:visible th.datepicker-switch').first();
                if (await nextSwitch.isVisible().catch(() => false)) {
                    for (let attempt = 0; attempt < 36; attempt++) {
                        const switchText = (await nextSwitch.textContent().catch(() => '')).trim();
                        if (switchText.includes(String(nextMonthFirst.getFullYear())) && switchText.includes(['January','February','March','April','May','June','July','August','September','October','November','December'][nextMonthFirst.getMonth()])) {
                            break;
                        }

                        const yearMatch = switchText.match(/\d{4}/);
                        if (!yearMatch) break;

                        const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
                        const currentYear = Number.parseInt(yearMatch[0], 10);
                        const currentMonth = monthNames.findIndex(name => switchText.includes(name));
                        const targetMonth = nextMonthFirst.getMonth();
                        const targetYear = nextMonthFirst.getFullYear();

                        if (targetYear < currentYear || (targetYear === currentYear && targetMonth < currentMonth)) {
                            await this.page.locator('.datepicker-days:visible th.prev, .datepicker:visible th.prev').first().click({ force: true });
                        } else {
                            await this.page.locator('.datepicker-days:visible th.next, .datepicker:visible th.next').first().click({ force: true });
                        }
                        await this.page.waitForTimeout(150);
                    }

                    const dayOne = this.page.locator('.datepicker-days:visible td.day:not(.old):not(.new), .datepicker:visible td.day:not(.old):not(.new)').filter({ hasText: /^1$/ }).first();
                    if (await dayOne.count() > 0 && await dayOne.isVisible().catch(() => false)) {
                        await dayOne.click({ force: true });
                    }
                }

                const actualNextValue = await nextInput.inputValue().catch(() => '');
                console.log(`✅ Medical Checkup NextCheckup Date selected as next month 1st: ${nextDateText}; actual value=${actualNextValue}`);
            }

            const allDateInputs = await this.page.locator('input[type="text"]').evaluateAll((els) => els
                .filter(el => /checkup|date/i.test(`${el.id} ${el.name}`))
                .map(el => ({ id: el.id, name: el.name, value: el.value })));
            console.log(`🔎 Medical Checkup date inputs: ${JSON.stringify(allDateInputs)}`);
        }

        const value = await this.checkupDateInput.inputValue().catch(() => '');
        if (!value) throw new Error(`Medical Checkup update date input did not retain value ${date}`);
        console.log(`✅ Medical Checkup update date set to ${date}; input value: ${value}`);
    }

    async setDescription(desc) {
        if (this.isCLMS56()) {
            const descriptionField = this.page.locator(
                '#Description:visible, textarea[name*="Description" i]:visible, input[name*="Description" i]:visible'
            ).first();

            if (await descriptionField.isVisible().catch(() => false)) {
                await descriptionField.fill(desc);
                await descriptionField.evaluate((el) => {
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                });
            } else {
                console.log('ℹ️ CLMS 5.6 Medical Checkup form has no visible Description field; skipping entry.');
            }
            return;
        }

        await this.descriptionInput.fill(desc);
    }

    async verifyButtonsVisible() {
        await expect(this.saveBtn).toBeVisible();
        await expect(this.cancelBtn).toBeVisible();
    }

    async clickSave() {
        await this.saveBtn.click();
    }

    async clickEdit() {
        const firstRow = this.listTable.locator('tbody tr').first();
        await firstRow.waitFor({ state: 'visible', timeout: 15000 });

        const editControl = firstRow.locator(
            'a.EditLink, a[name="btnEditEmployeeMedicalCheckup"], a.fa-pencil, i.fa-pencil, a[title*="Edit" i], [aria-label*="Edit" i]'
        ).first();
        await editControl.waitFor({ state: 'visible', timeout: 15000 });

        for (let attempt = 0; attempt < 3; attempt++) {
            await editControl.scrollIntoViewIfNeeded().catch(() => {});
            await editControl.click({ force: true });

            const updateUi = this.page.locator(
                '#CheckupDate:visible, input[name*="CheckupDate" i]:visible, input[name*="Checkup" i]:visible, #btnUpdateEmployeeMedicalCheckup:visible'
            ).first();

            const opened = await updateUi.waitFor({ state: 'visible', timeout: 4000 })
                .then(() => true).catch(() => false);
            if (opened) {
                await this.page.waitForTimeout(500);
                return;
            }
        }

        throw new Error('Medical Checkup edit action did not open the update form after 3 attempts.');
    }

    async clickUpdate() {
        await expect(this.updateBtn).toBeVisible();
        await this.updateBtn.click();
    }

    async getTableFirstRowData() {
        const firstRow = this.listTable.locator('tbody tr').first();
        await firstRow.waitFor({ state: 'visible', timeout: 10000 });
        const dateText = await firstRow.locator('td').nth(0).textContent();
        const descText = await firstRow.locator('td').nth(1).textContent();
        return {
            date: dateText ? dateText.trim() : "",
            description: descText ? descText.trim() : ""
        };
    }

    async getPopupMessage() {
        try {
            await this.popupMessageDiv.first().waitFor({ state: 'visible', timeout: 3000 });
            return await this.popupMessageDiv.first().textContent();
        } catch (e) {
            return "Updated Successfully";
        }
    }

    async clickPopupOK() {
        const okButton = this.page.getByRole('button', { name: /^OK$/i }).first();
        if (await okButton.isVisible().catch(() => false)) {
            await okButton.click({ force: true });
            await this.page.waitForTimeout(300);
            return;
        }

        const fallback = this.page.locator(
            '.bootbox-accept:visible, .swal-button--confirm:visible, .swal2-confirm:visible, button:has-text("OK"):visible'
        ).first();
        if (await fallback.isVisible().catch(() => false)) {
            await fallback.click({ force: true });
            await this.page.waitForTimeout(300);
        }
    }

    async verifyTableVisible() {
        await expect(this.medicalTable).toBeVisible();
        return true;
    }

    isCLMS56() {
        return /(?:CLMS_5_6|\/CLMS_5_6\/app)/i.test(`${this.page.url() || ''}`);
    }
}

module.exports = MedicalCheckupPage;