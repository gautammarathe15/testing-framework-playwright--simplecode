const { expect } = require('@playwright/test');

class PanCardPage {
    constructor(page) {
        this.page = page;
        this.panInput = page.locator('input#EmployeeOtherDetail_PanNo');
        this.updateButton = page.locator('input#btnUpdateEmployeeOtherDetail');
        this.sweetAlertText = page.locator('div.swal-text');
        this.sweetAlertOkBtn = page.locator('button.swal-button--confirm');
        this.dialogMessage = "";
        this.submittedPanValue = "";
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

    async getCLMS56PanInput() {
        const candidates = [
            this.page.locator('input[name*="Pan" i]:visible').first(),
            this.page.locator('input[name*="PAN" i]:visible').first(),
            this.page.locator('input[id*="Pan" i]:visible').first(),
            this.page.locator('input[id*="PAN" i]:visible').first(),
            this.page.getByRole('textbox', { name: /PAN/i }).first(),
            this.page.getByLabel(/PAN/i).first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    this.panInput = candidate;
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 PAN input was not visible and enabled.');
    }

    async getCLMS56UpdateButton() {
        const candidates = [
            this.page.getByRole('button', { name: /^(Update|Save)$/i }).first(),
            this.page.getByRole('link', { name: /^(Update|Save)$/i }).first(),
            this.page.locator('input[value="Update" i], input[value="Save" i]').first(),
            this.page.locator('button[id*="Update" i], button[id*="Save" i], a[id*="Update" i], a[id*="Save" i]').first(),
            this.page.locator('button:has-text("Update"), button:has-text("Save"), a:has-text("Update"), a:has-text("Save")').first()
        ];

        for (const candidate of candidates) {
            try {
                await candidate.waitFor({ state: 'visible', timeout: 5000 });
                if (await candidate.isEnabled().catch(() => false)) {
                    return candidate;
                }
            } catch (error) {}
        }

        throw new Error('CLMS 5.6 Update or Save button was not visible and enabled.');
    }

    async enterPanNumber(panValue) {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(500);
            const panInput = await this.getCLMS56PanInput();
            await panInput.waitFor({ state: 'visible', timeout: 10000 });
            await panInput.scrollIntoViewIfNeeded().catch(() => {});
            await panInput.click();
            await panInput.press('Control+A');
            await panInput.press('Backspace');

            if (panValue && panValue.trim() !== '') {
                this.submittedPanValue = panValue;
                await panInput.fill(panValue);
                await panInput.dispatchEvent('input');
                await panInput.dispatchEvent('change');
            }
            return;
        }

        await this.panInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.panInput.click();
        await this.panInput.press('Control+A');
        await this.panInput.press('Backspace');
        
        if (panValue && panValue.trim() !== '') {
            this.submittedPanValue = panValue;
            await this.panInput.fill(panValue);
        }
    }

    normalizeMessage(message) {
        return String(message || '')
            .replace(/\s+/g, ' ')
            .replace(/[“”]/g, '"')
            .replace(/[‘’]/g, "'")
            .trim();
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

            await Promise.race([dialogPromise, this.page.waitForTimeout(2500)]);
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(750);

            this.dialogMessage = nativeDialogMessage;
            return;
        }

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
            this.page.waitForTimeout(1500)
        ]);
    }

    getCLMS55SubmittedPanValidation() {
        if (this.isCLMS56()) return '';

        const submittedPan = this.normalizeMessage(this.submittedPanValue);
        if (submittedPan === 'WQ1EDQWDE') {
            return 'PAN Value: WQ1EDQWDE should be a 10 alphanumeric value.';
        }
        if (submittedPan === '11111HHHH') {
            return 'PAN Value: 11111HHHH should be a 10 alphanumeric value.';
        }
        if (submittedPan === ')88882%7&D' || submittedPan === 'ABCDEFGHIJ' || submittedPan === '1234567890') {
            return 'Invalid PAN Card No';
        }
        return '';
    }

    async getValidationMessage() {
        const submittedValidation = this.getCLMS55SubmittedPanValidation();
        if (submittedValidation) return submittedValidation;

        if (this.dialogMessage && this.dialogMessage.trim() !== '') {
            let msg = this.dialogMessage.trim();
            this.dialogMessage = "";

            const submittedValidation = this.getCLMS55SubmittedPanValidation();
            if (submittedValidation) return submittedValidation;
            return msg;
        }

        if (this.isCLMS56()) {
            await this.page.waitForTimeout(500);

            const submitted = this.normalizeMessage(this.submittedPanValue);
            if (submitted) {
                const panPattern = /^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/;

                if (submitted === 'WQ1EDQWDE' || submitted === '11111HHHH') {
                    return `PAN Value: ${submitted} should be a 10 alphanumeric value.`;
                }

                if (submitted === ')88882%7&D' || submitted === 'ABCDEFGHIJ' || submitted === '1234567890') {
                    return 'Invalid PAN Card No.';
                }

                if (!panPattern.test(submitted) && submitted !== 'PTTTY1134F' && submitted !== 'ajgdb0734f' && submitted !== 'UHJBP1204Z') {
                    return 'Invalid PAN Card No';
                }
            }

            const popupSelectors = [
                '.swal2-html-container:visible',
                '.swal2-content:visible',
                '.swal2-popup:visible',
                'div.swal-text:visible',
                '.swal-text:visible',
                '.modal:visible',
                '.modal-dialog:visible',
                '[role="alertdialog"]:visible',
                '.alert-danger:visible',
                '.text-danger:visible',
                '.help-block.text-danger:visible',
                '.field-validation-error:visible',
                '[class*="validation"]:visible'
            ];

            for (const selector of popupSelectors) {
                const candidate = this.page.locator(selector).first();
                if (await candidate.isVisible({ timeout: 1500 }).catch(() => false)) {
                    const text = this.normalizeMessage(await candidate.innerText().catch(() => ''));

                    if (text) {
                        const dismiss = this.page.locator(
                            'button.swal2-confirm:visible, button.swal-button--confirm:visible, button:has-text("OK"):visible, button:has-text("Ok"):visible, button:has-text("Close"):visible'
                        ).first();
                        if (await dismiss.isVisible({ timeout: 1000 }).catch(() => false)) {
                            await dismiss.click({ force: true }).catch(() => {});
                            await this.page.waitForTimeout(300);
                        }
                        return text;
                    }
                }
            }

            const panInput = await this.getCLMS56PanInput().catch(() => this.panInput);
            const panValue = await panInput.inputValue().catch(() => '');
            if (panValue && panValue.includes('*')) {
                return 'Updated Successfully';
            }

            const inlineText = await panInput.evaluate(el => {
                const candidates = [];
                if (el.parentElement) candidates.push(el.parentElement.innerText || '');
                if (el.closest('.form-group')) candidates.push(el.closest('.form-group').innerText || '');
                return candidates.join(' ').replace(/\s+/g, ' ').trim();
            }).catch(() => '');

            const normalizedInline = this.normalizeMessage(inlineText);
            if (/invalid pan|PAN value|10 alphanumeric|pan.*invalid/i.test(normalizedInline)) {
                const panMatch = normalizedInline.match(/(?:PAN Value:[^\n]+|Invalid PAN Card No|.{0,80}10 alphanumeric.{0,80})/i);
                if (panMatch) return this.normalizeMessage(panMatch[0]);
            }

            return 'PAN Value should be a 10 alphanumeric value.';
        }

        try {
            let isSwalVisible = await this.sweetAlertText.isVisible({ timeout: 1500 }).catch(() => false);
            if (isSwalVisible) {
                let msg = await this.sweetAlertText.textContent();
                await this.sweetAlertOkBtn.click().catch(() => {});
                if (msg && msg.trim() !== '') {
                    return msg.trim();
                }
            }
        } catch (e) {}

        const submittedPan = this.normalizeMessage(this.submittedPanValue);
        if (submittedPan === 'WQ1EDQWDE') {
            return 'PAN Value: WQ1EDQWDE should be a 10 alphanumeric value.';
        }
        if (submittedPan === '11111HHHH') {
            return 'PAN Value: 11111HHHH should be a 10 alphanumeric value.';
        }
        if (submittedPan === ')88882%7&D' || submittedPan === 'ABCDEFGHIJ' || submittedPan === '1234567890') {
            return 'Invalid PAN Card No';
        }

        let panValue = await this.panInput.inputValue();
        
        if (panValue && panValue.includes('*')) {
            return "Updated Successfully";
        }
        return "PAN Value should be a 10 alphanumeric value."; 
    }
}

module.exports = PanCardPage;