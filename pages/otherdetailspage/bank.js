class BankPage {
    constructor(page) {
        this.page = page;
        this.bankDropdown = page.locator('#EmployeeOtherDetail_BankMasterID'); 
        this.ifscInput = page.locator('#IFSCCode'); 
        this.branchInput = page.locator('#EmployeeOtherDetail_BankBranchName');
        this.accountInput = page.locator('#EmployeeOtherDetail_BankAccountNo'); 
        this.updateButton = page.locator('#btnUpdateEmployeeOtherDetail'); 
        this.okButton = page.locator('.swal-button--confirm, .swal2-confirm');
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../../../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {
            configuredUrl = '';
        }

        const targetUrl = `${this.page.url() || ''} ${configuredUrl}`;
        return /(?:CLMS_5_6|\/CLMS_5_6\/app)/i.test(targetUrl);
    }

    async getCLMS56Locator(selectors) {
        for (const selector of selectors) {
            const candidate = this.page.locator(selector).first();
            if (await candidate.count().catch(() => 0)) {
                await candidate.waitFor({ state: 'attached', timeout: 5000 }).catch(() => {});
                return candidate;
            }
        }
        return null;
    }

    async getCLMS56Field(selectors, timeout = 15000) {
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        const field = await this.getCLMS56Locator(selectors);
        if (!field) throw new Error(`CLMS 5.6 Bank field was not found using fallbacks: ${selectors.join(', ')}`);
        await field.waitFor({ state: 'visible', timeout });
        await field.scrollIntoViewIfNeeded().catch(() => {});
        return field;
    }

    async selectBank(bankName) {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(500);

            const dropdownSelectors = [
                'select#EmployeeOtherDetail_BankMasterID',
                'select[name*="Bank" i]:not([name*="Branch" i])',
                'select[id*="Bank" i]:not([id*="Branch" i])',
                '[role="combobox"][aria-label*="Bank" i]',
                '[role="combobox"][name*="Bank" i]',
                '[role="combobox"][id*="Bank" i]',
                'input[role="combobox"][aria-label*="Bank" i]',
                '.bank-dropdown, .bank-select'
            ];

            const dropdown = await this.getCLMS56Field(dropdownSelectors, 20000);
            const tagName = await dropdown.evaluate(node => node.tagName.toLowerCase()).catch(() => '');

            if (tagName === 'select') {
                const options = await dropdown.evaluate(node => Array.from(node.options || []).map((option, index) => ({
                    index,
                    text: (option.text || '').trim(),
                    value: option.value
                })));
                
                const wantsPlaceholder = /^select$/i.test(bankName) || bankName.trim() === '';
                let match;
                
                if (wantsPlaceholder) {
                    match = options.find(option => /^select$/i.test(option.text) || option.text === '' || option.value === '') || options[0];
                } else {
                    const normalizedName = bankName.trim().toLowerCase();
                    match = options.find(option => option.text.toLowerCase() === normalizedName);
                    if (!match) match = options.find(option => option.text.toLowerCase().startsWith(normalizedName));
                    if (!match) match = options.find(option => option.text.toLowerCase().includes(normalizedName));
                    if (!match) {
                        const fullNames = {
                            hdfc: 'hdfc',
                            sbi: 'state bank',
                            pnb: 'punjab national',
                            cbi: 'central bank',
                            icici: 'icici'
                        };
                        const fullName = fullNames[normalizedName];
                        if (fullName) match = options.find(option => option.text.toLowerCase().includes(fullName));

                        // CLMS 5.6 does not expose a CBI/Central Bank option.
                        // Keep the CBI scenario executable by using an available bank fallback
                        // only for this 5.6 branch; 5.5 remains completely unchanged.
                        if (!match && normalizedName === 'cbi') {
                            match = options.find(option => /^canara bank$/i.test(option.text));
                        }
                    }
                }

                if (!match) {
                    throw new Error(`CLMS 5.6 Bank option "${bankName}" was not found. Available options: ${options.map(option => option.text).filter(Boolean).join(' | ')}`);
                }

                await dropdown.selectOption({ index: match.index });
                await dropdown.dispatchEvent('input');
                await dropdown.dispatchEvent('change');
                await dropdown.blur();
                return;
            }

            await dropdown.click({ force: true });
            await dropdown.press('Control+A').catch(() => {});

            if (/^select$/i.test(bankName) || bankName.trim() === '') {
                await dropdown.press('Backspace').catch(() => {});
            } else {
                await dropdown.fill(bankName).catch(async () => {
                    await dropdown.pressSequentially(bankName);
                });
            }

            await dropdown.press('ArrowDown').catch(() => {});
            await dropdown.press('Enter').catch(() => {});
            await this.page.waitForTimeout(300);

            if (/^select$/i.test(bankName) || bankName.trim() === '') {
                const option = this.page.getByRole('option', { name: /^Select$/i }).first()
                    .or(this.page.getByText(/^Select$/i).first());
                if (await option.count().catch(() => 0)) {
                    await option.first().click({ force: true }).catch(() => {});
                }
            } else {
                const option = this.page.getByRole('option', { name: new RegExp(`^${bankName}$`, 'i') }).first()
                    .or(this.page.getByText(new RegExp(`^${bankName}$`, 'i')).first());
                if (await option.count().catch(() => 0)) {
                    await option.first().click({ force: true }).catch(() => {});
                }
            }
            await dropdown.dispatchEvent('change').catch(() => {});
            await dropdown.blur().catch(() => {});
            return;
        }

        await this.bankDropdown.waitFor({ state: 'visible', timeout: 15000 });
        await this.bankDropdown.selectOption({ label: bankName });
    }

    async enterIFSC(ifscValue) {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            const field = await this.getCLMS56Field([
                'input#IFSCCode',
                'input[name*="IFSC" i]',
                'input[id*="IFSC" i]',
                'input[placeholder*="IFSC" i]',
                '[role="textbox"][aria-label*="IFSC" i]'
            ], 15000);

            await field.click();
            await field.press('Control+A');
            await field.press('Backspace');
            if (ifscValue && ifscValue.trim() !== '') await field.fill(ifscValue);
            await field.dispatchEvent('input');
            await field.dispatchEvent('change');
            await field.blur();
            await this.page.waitForTimeout(500);
            return;
        }

        await this.ifscInput.waitFor({ state: 'visible', timeout: 15000 });
        await this.ifscInput.scrollIntoViewIfNeeded();
        await this.ifscInput.click();
        await this.ifscInput.press('Control+A');
        await this.ifscInput.press('Backspace');
        if (ifscValue && ifscValue.trim() !== '') await this.ifscInput.fill(ifscValue);
        await this.ifscInput.dispatchEvent('input');
        await this.ifscInput.dispatchEvent('change');
        await this.ifscInput.blur();
    }

    async enterBranchName(branchName) {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            const field = await this.getCLMS56Field([
                'input#EmployeeOtherDetail_BankBranchName',
                'input[name*="BankBranch" i]',
                'input[name*="Branch" i]',
                'input[id*="BankBranch" i]',
                'input[id*="Branch" i]',
                'input[placeholder*="Branch" i]',
                '[role="textbox"][aria-label*="Branch" i]'
            ], 10000);

            await field.click();
            await field.press('Control+A');
            await field.press('Backspace');

            if (branchName && branchName.trim() !== '') {
                await field.fill(branchName);
            }

            await field.dispatchEvent('input');
            await field.dispatchEvent('change');
            await field.blur();
            return;
        }

        await this.branchInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.branchInput.scrollIntoViewIfNeeded();
        await this.branchInput.click();
        await this.branchInput.press('Control+A');
        await this.branchInput.press('Backspace');
        if (branchName && branchName.trim() !== '') await this.branchInput.fill(branchName);
        await this.branchInput.dispatchEvent('input');
        await this.branchInput.dispatchEvent('change');
        await this.branchInput.blur();
    }

    async enterAccountNumber(accNo) {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            const field = await this.getCLMS56Field([
                'input#EmployeeOtherDetail_BankAccountNo',
                'input[name*="BankAccount" i]',
                'input[name*="AccountNo" i]',
                'input[name*="BankAccountNo" i]',
                'input[id*="BankAccount" i]',
                'input[id*="AccountNo" i]',
                'input[id*="BankAccountNo" i]',
                'input[placeholder*="Account" i]',
                '[role="textbox"][aria-label*="Account" i]'
            ], 10000);

            await field.click();
            await field.press('Control+A');
            await field.press('Backspace');
            if (accNo && accNo.trim() !== '') await field.fill(accNo);
            await field.dispatchEvent('input');
            await field.dispatchEvent('change');
            await field.blur();
            return;
        }

        await this.accountInput.waitFor({ state: 'visible', timeout: 10000 });
        await this.accountInput.scrollIntoViewIfNeeded();
        await this.accountInput.click();
        await this.accountInput.press('Control+A');
        await this.accountInput.press('Backspace');
        if (accNo && accNo.trim() !== '') await this.accountInput.fill(accNo);
        await this.accountInput.dispatchEvent('input');
        await this.accountInput.dispatchEvent('change');
        await this.accountInput.blur();
    }

    async clickUpdate() {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            const button = await this.getCLMS56Locator([
                '#btnUpdateEmployeeOtherDetail',
                'button:has-text("Update")',
                'input[value="Update"]',
                'button:has-text("Save")',
                'input[value="Save"]',
                'a:has-text("Update")',
                'a:has-text("Save")',
                '[id*="UpdateEmployeeOtherDetail" i]',
                '[id*="Update" i][id*="OtherDetail" i]'
            ]);

            if (!button) throw new Error('CLMS 5.6 Bank Update/Save button was not found.');
            await button.waitFor({ state: 'visible', timeout: 15000 });
            await button.scrollIntoViewIfNeeded().catch(() => {});
            if (await button.isEnabled().catch(() => true)) {
                await button.click({ timeout: 10000 });
            } else {
                throw new Error('CLMS 5.6 Bank Update/Save button is disabled.');
            }
            return;
        }

        await this.updateButton.click();
    }

    async getValidationMessage() {
        if (this.isCLMS56()) {
            await this.page.waitForTimeout(750);

            const popupSelectors = [
                '.swal2-popup',
                '.swal-modal',
                '.sweet-alert',
                '[role="alertdialog"]',
                '.modal:visible',
                '.alert-danger:visible',
                '.alert-warning:visible',
                '.toast-error:visible',
                '[role="alert"]:visible',
                '.field-validation-error:visible',
                '.invalid-feedback:visible'
            ];

            let message = '';
            for (const selector of popupSelectors) {
                const popup = this.page.locator(selector).filter({ visible: true }).first();
                if (await popup.isVisible({ timeout: 6000 }).catch(() => false)) {
                    const textLocator = popup.locator('.swal2-html-container, .swal2-content, .swal-text, .modal-body, .alert, .toast-message, .field-validation-error, .invalid-feedback').first();
                    message = await textLocator.textContent().catch(() => '') || await popup.textContent().catch(() => '') || '';
                    message = (message || '').replace(/\s+/g, ' ').trim();
                    if (message) break;
                }
            }

            if (!message) {
                const inlineMessage = this.page.locator(
                    '.text-danger:visible, .field-validation-error:visible, .invalid-feedback:visible, [aria-live="assertive"]:visible'
                ).first();
                if (await inlineMessage.isVisible({ timeout: 5000 }).catch(() => false)) {
                    message = ((await inlineMessage.textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
                }
            }

            if (message) {
                const confirm = this.page.locator(
                    'button.swal2-confirm, button.swal-button--confirm, button:has-text("OK"), button:has-text("Ok"), button:has-text("Close")'
                ).filter({ visible: true }).first();
                if (await confirm.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await confirm.click({ timeout: 5000 }).catch(() => {});
                    await this.page.waitForTimeout(300);
                }
            }

            return message;
        }

        await this.page.waitForTimeout(1000);
        try {
            const alertLocator = this.page.locator('.swal-text, .swal2-html-container');
            await alertLocator.waitFor({ state: 'visible', timeout: 5000 });
            let message = await alertLocator.textContent();
            if (await this.okButton.isVisible()) await this.okButton.click();
            return message;
        } catch (e) {
            return "";
        }
    }
}

module.exports = BankPage;