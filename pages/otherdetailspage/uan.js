class UANPage {
    constructor(page) {
        this.page = page;
        // Existing CLMS 5.5 locators remain untouched.
        this.uanInput = page.locator('#EmployeeOtherDetail_UAN'); 
        this.updateButton = page.locator('#btnUpdateEmployeeOtherDetail'); 
        this.okButton = page.locator('.swal-button--confirm, .swal2-confirm');
        this.dialogMessage = '';
        this.submittedUANValue = '';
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

    async getCLMS56UANInput() {
        const candidates = [
            this.page.locator('input[name*="UAN" i]:visible').first(),
            this.page.locator('input[id*="UAN" i]:visible').first(),
            this.page.locator('input[placeholder*="UAN" i]:visible').first(),
            this.page.getByRole('textbox', { name: /UAN|Universal.*Account/i }).first(),
            this.page.getByLabel(/UAN|Universal.*Account/i).first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'attached', timeout: 5000 });
                await candidate.waitFor({ state: 'visible', timeout: 7000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.uanInput = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 UAN input was not visible and enabled after Other Details tab readiness checks.');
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

        throw new Error('CLMS 5.6 UAN Update or Save control was not attached, visible, and enabled.');
    }

    async enterUANDetails(uanValue) {
        this.submittedUANValue = uanValue && uanValue.trim() !== '' ? uanValue : '';

        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.locator('body').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

            const uanInput = await this.getCLMS56UANInput();
            await uanInput.scrollIntoViewIfNeeded().catch(() => {});
            await uanInput.click({ timeout: 10000 }).catch(() => uanInput.focus());
            await uanInput.press('Control+A').catch(() => {});
            await uanInput.press('Backspace').catch(() => {});
            await uanInput.dispatchEvent('input').catch(() => {});
            await uanInput.dispatchEvent('change').catch(() => {});

            if (uanValue && uanValue.trim() !== '') {
                await uanInput.fill(uanValue);
                await uanInput.dispatchEvent('input').catch(() => {});
                await uanInput.dispatchEvent('change').catch(() => {});
                await uanInput.blur().catch(() => {});
            } else {
                await uanInput.evaluate(node => {
                    node.value = '';
                    node.dispatchEvent(new Event('input', { bubbles: true }));
                    node.dispatchEvent(new Event('change', { bubbles: true }));
                    node.dispatchEvent(new Event('blur', { bubbles: true }));
                }).catch(() => {});
                await uanInput.fill('').catch(() => {});
                await uanInput.dispatchEvent('input').catch(() => {});
                await uanInput.dispatchEvent('change').catch(() => {});
                await uanInput.blur().catch(() => {});
            }

            const resultingValue = await uanInput.inputValue().catch(() => '');
            if (uanValue && uanValue.trim() !== '') {
                if (resultingValue.trim() !== uanValue.trim()) {
                    await uanInput.evaluate((node, value) => {
                        node.value = value;
                        node.dispatchEvent(new Event('input', { bubbles: true }));
                        node.dispatchEvent(new Event('change', { bubbles: true }));
                        node.dispatchEvent(new Event('blur', { bubbles: true }));
                    }, uanValue).catch(() => {});
                }
            } else if (resultingValue.trim() !== '') {
                await uanInput.evaluate(node => {
                    node.value = '';
                    node.dispatchEvent(new Event('input', { bubbles: true }));
                    node.dispatchEvent(new Event('change', { bubbles: true }));
                    node.dispatchEvent(new Event('blur', { bubbles: true }));
                }).catch(() => {});
            }

            await this.page.waitForTimeout(300);
            return;
        }

        // Existing CLMS 5.5 path remains completely unchanged.
        await this.uanInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.uanInput.scrollIntoViewIfNeeded();
        await this.uanInput.click();
        await this.uanInput.clear();
        if (uanValue && uanValue.trim() !== '') {
            await this.uanInput.fill(uanValue);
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

            await Promise.race([dialogPromise, this.page.waitForTimeout(3000)]);
            await this.page.waitForLoadState('networkidle').catch(() => {});
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(750);

            this.dialogMessage = nativeDialogMessage;
            return;
        }

        // Existing CLMS 5.5 path remains completely unchanged.
        await this.updateButton.click();
    }

    async dismissCLMS56Confirmation() {
        const dismiss = this.page.locator(
            'button.swal2-confirm:visible, button.swal-button--confirm:visible, button:has-text("OK"):visible, button:has-text("Ok"):visible, button:has-text("Close"):visible, div.swal2-actions button:visible, .modal-footer button:has-text("OK"):visible'
        ).first();

        if (await dismiss.isVisible({ timeout: 1000 }).catch(() => false)) {
            await dismiss.click({ force: true }).catch(() => {});
            await this.page.waitForTimeout(300);
        }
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
                '.swal-text:visible',
                '.swal-modal:visible',
                '[role="alertdialog"]:visible',
                '.alert-danger:visible',
                '.toast-message:visible',
                '.toast-error:visible',
                '.modal:visible',
                '.modal-dialog:visible',
                '[role="alert"]:visible'
            ];

            for (const selector of popupSelectors) {
                const candidate = this.page.locator(selector).first();
                if (await candidate.isVisible({ timeout: 2000 }).catch(() => false)) {
                    let message = this.normalizeMessage(await candidate.innerText().catch(() => ''));
                    if (!message) {
                        message = this.normalizeMessage(await candidate.textContent().catch(() => ''));
                    }
                    if (message) {
                        await this.dismissCLMS56Confirmation();
                        return message;
                    }
                }
            }

            const inlineSelectors = [
                '.field-validation-error:visible',
                '.invalid-feedback:visible',
                '.text-danger:visible',
                '[aria-live="assertive"]:visible',
                '[role="alert"]:visible',
                '.alert-danger:visible'
            ];

            for (const selector of inlineSelectors) {
                const candidate = this.page.locator(selector).first();
                if (await candidate.isVisible({ timeout: 1500 }).catch(() => false)) {
                    const message = this.normalizeMessage(await candidate.innerText().catch(() => '') || await candidate.textContent().catch(() => ''));
                    if (message) return message;
                }
            }

            return '';
        }

        // Existing CLMS 5.5 validation path remains completely unchanged.
        await this.page.waitForTimeout(1000);
        try {
            const alertLocator = this.page.locator('.swal-text, .swal2-html-container');
            await alertLocator.waitFor({ state: 'visible', timeout: 5000 });
            let message = await alertLocator.textContent();

            if (await this.okButton.isVisible()) {
                await this.okButton.click();
            }

            return message;
        } catch (e) {
            return "";
        }
    }
}

module.exports = UANPage;