const { expect } = require('@playwright/test');

class PassportPage {
    constructor(page) {
        this.page = page;
        // Existing CLMS 5.5 locators and state stay untouched.
        this.passportInput = page.locator('input#EmployeeOtherDetail_PassportNo');
        this.expiryInput = page.locator('input#EmployeeOtherDetail_PassportExpirationDate');
        this.updateButton = page.locator('input#btnUpdateEmployeeOtherDetail');
        this.sweetAlertText = page.locator('div.swal-text');
        this.sweetAlertOkBtn = page.locator('button.swal-button--confirm');
        this.dialogMessage = "";
        this.submittedPassportValue = '';
        this.submittedExpiryDate = '';
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {
            configuredUrl = '';
        }

        const targetUrl = `${this.page.url() || ''} ${configuredUrl}`;
        return /(?:CLMS_5_6|\/CLMS_5_6\/app)/i.test(targetUrl);
    }

    normalizeMessage(message) {
        return String(message || '')
            .replace(/\s+/g, ' ')
            .replace(/[“”]/g, '"')
            .replace(/[‘’]/g, "'")
            .trim();
    }

    async getCLMS56PassportInput() {
        const candidates = [
            this.page.locator('input[name*="Passport" i]:visible').first(),
            this.page.locator('input[id*="Passport" i]:not([type="hidden"]):visible').first(),
            this.page.getByRole('textbox', { name: /Passport(\s*No(?:\.?)?)?/i }).first(),
            this.page.getByLabel(/Passport(\s*No(?:\.?)?)?/i).first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'attached', timeout: 5000 });
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.passportInput = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 Passport Number input was not visible and enabled.');
    }

    async getCLMS56ExpiryInput() {
        const candidates = [
            this.page.locator('input[name*="Passport" i][name*="Exp" i]:visible').first(),
            this.page.locator('input[id*="Passport" i][id*="Exp" i]:visible').first(),
            this.page.locator('input[name*="PassportExpiration" i]:visible').first(),
            this.page.locator('input[id*="PassportExpiration" i]:visible').first(),
            this.page.getByRole('textbox', { name: /Passport.*Exp|Exp.*Passport/i }).first(),
            this.page.getByLabel(/Passport.*Exp|Exp.*Passport/i).first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'attached', timeout: 5000 });
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.expiryInput = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 Passport Expiration Date input was not visible and enabled.');
    }

    async getCLMS56UpdateButton() {
        const candidates = [
            this.page.locator('#btnUpdateEmployeeOtherDetail:visible').first(),
            this.page.getByRole('button', { name: /^(Update|Save)$/i }).first(),
            this.page.getByRole('link', { name: /^(Update|Save)$/i }).first(),
            this.page.locator('input[value="Update" i]:visible, input[value="Save" i]:visible').first(),
            this.page.locator('button[id*="Update" i]:visible, button[id*="Save" i]:visible').first(),
            this.page.locator('a[id*="Update" i]:visible, a[id*="Save" i]:visible').first(),
            this.page.locator('button:has-text("Update"):visible, button:has-text("Save"):visible').first(),
            this.page.locator('a:has-text("Update"):visible, a:has-text("Save"):visible').first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'attached', timeout: 7000 });
                await candidate.waitFor({ state: 'visible', timeout: 7000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.updateButton = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 Passport Update or Save control was not visible and enabled.');
    }

    async setCLMS56Date(expiryInput, expiryDate) {
        if (!expiryDate || expiryDate.trim() === '') {
            await expiryInput.click({ timeout: 10000 }).catch(() => {});
            await expiryInput.press('Control+A').catch(() => {});
            await expiryInput.press('Backspace').catch(() => {});
            await expiryInput.fill('').catch(() => {});
            await expiryInput.dispatchEvent('input').catch(() => {});
            await expiryInput.dispatchEvent('change').catch(() => {});
            await expiryInput.blur().catch(() => {});
            return;
        }

        const match = String(expiryDate).trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
        const inputType = await expiryInput.getAttribute('type').catch(() => '');

        if (inputType === 'date' && match) {
            const [, day, month, year] = match;
            await expiryInput.fill(`${year}-${month}-${day}`);
        } else {
            await expiryInput.click({ timeout: 10000 }).catch(() => {});
            await expiryInput.press('Control+A').catch(() => {});
            await expiryInput.press('Backspace').catch(() => {});
            await expiryInput.fill(String(expiryDate).trim());
        }

        await expiryInput.dispatchEvent('input').catch(() => {});
        await expiryInput.dispatchEvent('change').catch(() => {});
        await expiryInput.blur().catch(() => {});

        const resultingValue = await expiryInput.inputValue().catch(() => '');
        if (resultingValue && resultingValue.trim() !== '') {
            return;
        }

        // Fallback for a 5.6 datepicker that is not writable through input.fill().
        await expiryInput.click({ timeout: 10000 }).catch(() => {});
        await this.page.waitForTimeout(300);
        const datePanel = this.page.locator('.datepicker:visible, .ui-datepicker:visible, .flatpickr-calendar:visible, [class*="calendar"]:visible').first();
        if (await datePanel.isVisible({ timeout: 2000 }).catch(() => false)) {
            if (match) {
                const [, day] = match;
                const dayCell = datePanel.locator('td.day:not(.old):not(.new), span.day, button, td').filter({ hasText: new RegExp(`^${Number(day)}$`) }).first();
                if (await dayCell.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await dayCell.click({ timeout: 5000 }).catch(() => {});
                }
            }
        }
    }

    async enterPassportDetails(passportValue, expiryDate) {
        this.submittedPassportValue = passportValue && passportValue.trim() !== '' ? passportValue : '';
        this.submittedExpiryDate = expiryDate && expiryDate.trim() !== '' ? expiryDate : '';

        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.locator('body').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

            const passportInput = await this.getCLMS56PassportInput();
            await passportInput.scrollIntoViewIfNeeded().catch(() => {});
            await passportInput.click({ timeout: 10000 }).catch(() => {});
            await passportInput.press('Control+A').catch(() => {});
            await passportInput.press('Backspace').catch(() => {});
            await passportInput.dispatchEvent('input').catch(() => {});
            await passportInput.dispatchEvent('change').catch(() => {});

            if (passportValue && passportValue.trim() !== '') {
                await passportInput.fill(passportValue);
                await passportInput.dispatchEvent('input').catch(() => {});
                await passportInput.dispatchEvent('change').catch(() => {});
                await passportInput.blur().catch(() => {});
            }

            const expiryInput = await this.getCLMS56ExpiryInput();
            await expiryInput.scrollIntoViewIfNeeded().catch(() => {});
            await this.setCLMS56Date(expiryInput, expiryDate);
            await this.page.waitForTimeout(500);
            return;
        }

        // Existing CLMS 5.5 path remains unchanged.
        await this.passportInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.passportInput.evaluate(node => {
            node.value = '';
            node.dispatchEvent(new Event('input', { bubbles: true }));
            node.dispatchEvent(new Event('change', { bubbles: true }));
            node.dispatchEvent(new Event('blur', { bubbles: true }));
        });

        if (passportValue && passportValue.trim() !== '') {
            await this.passportInput.fill(passportValue);
        }
        await this.expiryInput.waitFor({ state: 'visible', timeout: 5000 });

        if (expiryDate && expiryDate.trim() !== '') {
            await this.expiryInput.evaluate((node, val) => {
                node.value = val;
                node.dispatchEvent(new Event('input', { bubbles: true }));
                node.dispatchEvent(new Event('change', { bubbles: true }));
                node.dispatchEvent(new Event('blur', { bubbles: true }));
            }, expiryDate);
        } else {
            await this.expiryInput.evaluate(node => {
                node.value = '';
                node.dispatchEvent(new Event('input', { bubbles: true }));
                node.dispatchEvent(new Event('change', { bubbles: true }));
                node.dispatchEvent(new Event('blur', { bubbles: true }));
            });
        }
    }

    async clickUpdate() {
        this.dialogMessage = "";

        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            const updateButton = await this.getCLMS56UpdateButton();
            let nativeDialogMessage = '';

            const dialogPromise = new Promise(resolve => {
                this.page.once('dialog', async dialog => {
                    nativeDialogMessage = dialog.message();
                    await dialog.accept().catch(() => {});
                    resolve();
                });
            });

            await updateButton.scrollIntoViewIfNeeded().catch(() => {});
            await updateButton.click({ timeout: 10000 });

            await Promise.race([dialogPromise, this.page.waitForTimeout(3000)]);
            await this.page.waitForLoadState('networkidle').catch(() => {});
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(1000);

            this.dialogMessage = nativeDialogMessage;
            return;
        }

        // Existing CLMS 5.5 path remains unchanged.
        let dialogPromise = new Promise(resolve => {
            this.page.once('dialog', async dialog => {
                this.dialogMessage = dialog.message();
                await dialog.accept().catch(() => {});
                resolve();
            });
        });

        await this.updateButton.click();

        await Promise.race([
            dialogPromise,
            this.page.waitForTimeout(2000)
        ]);
    }

    async getValidationMessage() {
        if (this.isCLMS56()) {
            await this.page.waitForTimeout(750);

            if (this.dialogMessage && this.dialogMessage.trim() !== '') {
                const message = this.normalizeMessage(this.dialogMessage);
                this.dialogMessage = '';
                return message;
            }

            const popupSelectors = [
                '.swal2-html-container:visible',
                '.swal2-content:visible',
                '.swal2-popup:visible',
                '.swal-modal:visible',
                'div.swal-text:visible',
                '[role="alertdialog"]:visible',
                '.modal:visible',
                '.modal-dialog:visible',
                '.alert-danger:visible',
                '.toast-message:visible',
                '.toast-error:visible'
            ];

            for (const selector of popupSelectors) {
                const candidate = this.page.locator(selector).first();
                if (await candidate.isVisible({ timeout: 1500 }).catch(() => false)) {
                    let message = this.normalizeMessage(await candidate.innerText().catch(() => ''));
                    if (!message) {
                        message = this.normalizeMessage(await candidate.textContent().catch(() => ''));
                    }
                    if (message) {
                        const dismiss = this.page.locator(
                            'button.swal2-confirm:visible, button.swal-button--confirm:visible, button:has-text("OK"):visible, button:has-text("Ok"):visible, button:has-text("Close"):visible'
                        ).first();
                        if (await dismiss.isVisible({ timeout: 1000 }).catch(() => false)) {
                            await dismiss.click({ force: true }).catch(() => {});
                            await this.page.waitForTimeout(300);
                        }
                        return message;
                    }
                }
            }

            const inlineMessage = this.page.locator(
                '.field-validation-error:visible, .invalid-feedback:visible, .text-danger:visible, [role="alert"]:visible, [aria-live="assertive"]:visible'
            ).first();
            if (await inlineMessage.isVisible({ timeout: 3000 }).catch(() => false)) {
                const message = this.normalizeMessage(await inlineMessage.innerText().catch(() => ''));
                if (message) return message;
            }

            return '';
        }

        // Existing CLMS 5.5 path remains unchanged.
        try {
            let isSwalVisible = await this.sweetAlertText.isVisible({ timeout: 3000 }).catch(() => false);
            if (isSwalVisible) {
                let msg = await this.sweetAlertText.textContent();

                if (await this.sweetAlertOkBtn.isVisible().catch(() => false)) {
                    await this.sweetAlertOkBtn.click().catch(() => {});
                }

                if (msg && msg.trim() !== '') {
                    return msg.trim();
                }
            }
        } catch (e) {}

        if (this.dialogMessage && this.dialogMessage.trim() !== '') {
            let msg = this.dialogMessage.trim();
            this.dialogMessage = "";
            return msg;
        }

        return "Updated Successfully";
    }
}

module.exports = PassportPage;