class PFPage {
    constructor(page) {
        this.page = page;
        this.pfInput = page.locator('#EmployeeOtherDetail_PFNo'); 
        this.updateButton = page.locator('#btnUpdateEmployeeOtherDetail'); 
        this.dialogMessage = '';
        this.submittedPFValue = '';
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

    async getCLMS56PFInput() {
        const candidates = [
            this.page.locator('input[name*="PFNo" i]:visible').first(),
            this.page.locator('input[name*="PF" i]:visible').first(),
            this.page.locator('input[id*="PF" i]:visible').first(),
            this.page.getByRole('textbox', { name: /PF/i }).first(),
            this.page.getByLabel(/PF/i).first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'attached', timeout: 5000 });
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.pfInput = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 PF input was not visible and enabled.');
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
                await candidate.waitFor({ state: 'attached', timeout: 5000 });
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 PF Update or Save button was not visible and enabled.');
    }

    async enterPFDetails(pfValue) {
        this.submittedPFValue = pfValue && pfValue.trim() !== '' ? pfValue : '';

        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.locator('body').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

            const pfInput = await this.getCLMS56PFInput();
            await pfInput.waitFor({ state: 'visible', timeout: 10000 });
            await pfInput.scrollIntoViewIfNeeded().catch(() => {});

            if (await pfInput.isEnabled().catch(() => false)) {
                await pfInput.click({ timeout: 10000 }).catch(() => pfInput.focus());
                await pfInput.press('Control+A');
                await pfInput.press('Backspace');

                if (pfValue && pfValue.trim() !== '') {
                    await pfInput.fill(pfValue);
                    await pfInput.dispatchEvent('input');
                    await pfInput.dispatchEvent('change');
                    await pfInput.blur().catch(() => {});
                }
                return;
            }

            throw new Error('CLMS 5.6 PF input became disabled before entry.');
        }

        await this.pfInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.pfInput.click();
        await this.pfInput.clear();
        if (pfValue && pfValue.trim() !== '') {
            await this.pfInput.fill(pfValue);
        }
    }

    async clickUpdate() {
        this.dialogMessage = '';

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

            await Promise.race([dialogPromise, this.page.waitForTimeout(2500)]);
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(750);

            this.dialogMessage = nativeDialogMessage;
            return;
        }

        await this.updateButton.click();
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
                '.swal-text:visible',
                '.swal2-popup:visible',
                '.swal-modal:visible',
                '[role="alertdialog"]:visible',
                '.modal:visible',
                '.modal-dialog:visible',
                '.alert-danger:visible',
                '.toast-message:visible',
                '.toast-error:visible',
                '.field-validation-error:visible',
                '.invalid-feedback:visible',
                '.text-danger:visible',
                '[role="alert"]:visible'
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
                '.field-validation-error:visible, .invalid-feedback:visible, .text-danger:visible, [aria-live="assertive"]:visible'
            ).first();
            if (await inlineMessage.isVisible({ timeout: 3000 }).catch(() => false)) {
                const message = this.normalizeMessage(await inlineMessage.innerText().catch(() => ''));
                if (message) return message;
            }

            return '';
        }

        await this.page.waitForTimeout(1000);
        try {
            const alertLocator = this.page.locator('.swal-text, .swal2-html-container');
            await alertLocator.waitFor({ state: 'visible', timeout: 5000 });
            return await alertLocator.textContent();
        } catch (e) {
            return "";
        }
    }
}

module.exports = PFPage;