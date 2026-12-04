const { expect } = require('@playwright/test');

class OtherDetailsPage {
    constructor(page) {
        this.page = page;
        this.locators = {
            "Aadhaar Card No": 'input#CWContractorEmployeeAadhaarCheck_AadhaarNo',
            "Verify Aadhaar Link": 'div#divAadhaarCardVerifyAction a',
            "Upload Aadhaar File": 'input#AadhardocumentFile',
            "PAN No": 'input#EmployeeOtherDetail_PanNo',
            "Upload PAN File": 'input#PANDocumentFile',
            "ESIC No": 'input#EmployeeOtherDetail_ESINo',
            "Passport No": 'input#EmployeeOtherDetail_PassportNo',
            "Passport Expiration Date": 'input#EmployeeOtherDetail_PassportExpirationDate',
            "PF No": 'input#EmployeeOtherDetail_PFNo',
            "UAN": 'input#EmployeeOtherDetail_UAN',
            "Work Permit No": 'input#EmployeeOtherDetail_WorkPermitNo',
            "Work Permit Exp. Date": 'input#EmployeeOtherDetail_WorkPermitExpDate',
            "WC Policy Number": 'input#EmployeeOtherDetail_WcPolicyNo',
            "Election Card No": 'input#EmployeeOtherDetail_ElectionCardNo',
            "Labour Card No": 'input#EmployeeOtherDetail_LabourCardNo',
            "Labour Card Exp. Date": 'input#EmployeeOtherDetail_LabourCardExpDate',
            "Bank Dropdown": 'select#EmployeeOtherDetail_BankMasterID',
            "IFSC Code": 'input#IFSCCode',
            "Branch Name": 'input#EmployeeOtherDetail_BankBranchName',
            "Bank Account No": 'input#EmployeeOtherDetail_BankAccountNo'
        };

        this.clms56Locators = {
            "Aadhaar Card No": ['input[name*="Aadhaar" i]', 'input[name*="Aadhar" i]', 'input[id*="Aadhaar" i]', 'input[id*="Aadhar" i]', '[role="textbox"]:near(label:text-matches("Aadhaar|Aadhar", "i"))'],
            "Verify Aadhaar Link": ['a:has-text("Verify")', 'button:has-text("Verify")', '[id*="Aadhaar" i] a', '[id*="Aadhar" i] a'],
            "Upload Aadhaar File": ['input[type="file"]:near(label:text-matches("Aadhaar|Aadhar", "i"))', 'input[type="file"][name*="Aadha" i]', 'input[type="file"][id*="Aadha" i]'],
            "PAN No": ['input[name*="Pan" i]', 'input[name*="PAN" i]', 'input[id*="Pan" i]', 'input[id*="PAN" i]'],
            "Upload PAN File": ['input[type="file"]:near(label:text-matches("PAN", "i"))', 'input[type="file"][name*="Pan" i]', 'input[type="file"][id*="Pan" i]'],
            "ESIC No": ['input[name*="ESI" i]', 'input[name*="ESIC" i]', 'input[id*="ESI" i]'],
            "Passport No": ['input[name*="Passport" i][type="text"]', 'input[id*="Passport" i]:not([type="hidden"])', 'input[placeholder*="Passport" i]'],
            "Passport Expiration Date": ['input[name*="Passport" i][name*="Exp" i]', 'input[id*="Passport" i][id*="Exp" i]', 'input[type="date"]:near(label:text-matches("Passport.*Exp|Exp.*Passport", "i"))'],
            "PF No": ['input[name*="PFNo" i]', 'input[name*="PF" i]', 'input[id*="PF" i]'],
            "UAN": ['input[name*="UAN" i]', 'input[id*="UAN" i]', 'input[placeholder*="UAN" i]'],
            "Work Permit No": ['input[name*="WorkPermit" i]:not([name*="Exp" i])', 'input[id*="WorkPermit" i]:not([id*="Exp" i])'],
            "Work Permit Exp. Date": ['input[name*="WorkPermit" i][name*="Exp" i]', 'input[id*="WorkPermit" i][id*="Exp" i]'],
            "WC Policy Number": ['input[name*="WcPolicy" i]', 'input[name*="WC" i][name*="Policy" i]', 'input[id*="WcPolicy" i]', 'input[id*="WC" i][id*="Policy" i]'],
            "Election Card No": ['input[name*="Election" i]', 'input[id*="Election" i]', 'input[placeholder*="Election" i]'],
            "Labour Card No": ['input[name*="Labour" i]:not([name*="Exp" i])', 'input[name*="Labor" i]:not([name*="Exp" i])', 'input[id*="Labour" i]:not([id*="Exp" i])'],
            "Labour Card Exp. Date": ['input[name*="Labour" i][name*="Exp" i]', 'input[name*="Labor" i][name*="Exp" i]', 'input[id*="Labour" i][id*="Exp" i]'],
            "Bank Dropdown": ['select[name*="Bank" i]:not([name*="Branch" i])', 'select[id*="Bank" i]:not([id*="Branch" i])', '[role="combobox"][aria-label*="Bank" i]'],
            "IFSC Code": ['input[name*="IFSC" i]', 'input[id*="IFSC" i]', 'input[placeholder*="IFSC" i]'],
            "Branch Name": ['input[name*="BankBranch" i]', 'input[name*="Branch" i]', 'input[id*="BankBranch" i]', 'input[id*="Branch" i]'],
            "Bank Account No": ['input[name*="BankAccount" i]', 'input[name*="AccountNo" i]', 'input[id*="BankAccount" i]', 'input[id*="AccountNo" i]']
        };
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

    async clickOtherDetailsTab() {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.locator('body').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

            const tab = this.page.getByRole('tab', { name: /Other Details?/i, exact: false }).first()
                .or(this.page.locator('a.nav-link, a.nav-tab, .nav-tabs a, [role="tab"]').filter({ hasText: /^\s*Other Details?\s*$/i }).first())
                .or(this.page.getByText(/Other Details?/i, { exact: true }).first());

            await tab.waitFor({ state: 'attached', timeout: 10000 });
            await tab.waitFor({ state: 'visible', timeout: 10000 });
            await tab.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
            await this.page.waitForTimeout(300);
            await tab.click({ timeout: 10000 });
            await this.page.waitForTimeout(750);
            await this.page.waitForLoadState('networkidle').catch(() => {});
            return;
        }

        const tabElement = this.page.getByText('Other Detail', { exact: false }).first();
        await tabElement.click();
    }

    async getCLMS56Locator(name) {
        const selectors = this.clms56Locators[name] || [];
        for (const selector of selectors) {
            const candidate = this.page.locator(selector).first();
            if (await candidate.count().catch(() => 0)) {
                return candidate;
            }
        }

        const exactWords = name.replace(/[.*+?^${}()|[\\]\\]/g, '').trim();
        const labelCandidate = this.page.getByLabel(new RegExp(exactWords, 'i')).first();
        if (await labelCandidate.count().catch(() => 0)) return labelCandidate;

        return this.page.locator('body').locator('input, select, textarea, a, button').first();
    }

    async dismissCLMS56Popups(timeout = 5000) {
        if (!this.isCLMS56()) return false;

        const popupButton = this.page.locator(
            'button.swal2-confirm, button.swal-button--confirm, button:has-text("OK"), div.swal2-actions button, .modal-footer button:has-text("OK")'
        ).first();

        if (await popupButton.isVisible({ timeout }).catch(() => false)) {
            await popupButton.click({ force: true }).catch(() => {});
            await this.page.waitForTimeout(300);
            return true;
        }
        return false;
    }

    async verifyAllElementsAndCollectData() {
        let reportData = [];

        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});
            await this.page.waitForTimeout(500);

            for (const name of Object.keys(this.clms56Locators)) {
                let status = 'Not Visible';
                let currentDetails = 'Empty / N/A';

                try {
                    const element = await this.getCLMS56Locator(name);
                    const isVisible = await element.isVisible({ timeout: 1500 }).catch(() => false);

                    if (isVisible) {
                        const isDisabled = await element.isDisabled().catch(() => false);
                        status = isDisabled ? 'Visible - Disabled' : 'Visible';

                        const tagName = await element.evaluate(node => node.tagName.toLowerCase()).catch(() => '');
                        if (tagName === 'select') {
                            currentDetails = await element.evaluate(node => node.options[node.selectedIndex]?.text?.trim() || '').catch(() => '');
                        } else if (tagName === 'input') {
                            const inputType = await element.getAttribute('type').catch(() => '');
                            if (inputType === 'file') {
                                const fileCount = await element.evaluate(node => node.files?.length || 0).catch(() => 0);
                                currentDetails = fileCount > 0 ? 'File Selected' : 'Empty / N/A';
                            } else {
                                currentDetails = await element.inputValue().catch(() => '');
                            }
                        } else if (tagName === 'button' || tagName === 'a') {
                            currentDetails = await element.innerText().catch(() => '') || 'Available';
                        }

                        if (!currentDetails || currentDetails.trim() === '') {
                            currentDetails = 'Empty / N/A';
                        }
                    }
                } catch (error) {
                    status = 'Not Visible';
                    currentDetails = 'Empty / N/A';
                }

                reportData.push({ optionName: name, status, currentDetails });
            }

            return reportData;
        }

        let reportData55 = [];

        for (const [name, selector] of Object.entries(this.locators)) {
            const element = this.page.locator(selector).first();
            let isVisible = false;
            let currentValue = "";

            try {
                isVisible = await element.isVisible({ timeout: 2000 });
                if (isVisible) {
                    currentValue = await element.inputValue().catch(() => "");
                    
                    const tagName = await element.evaluate(node => node.tagName.toLowerCase()).catch(() => '');
                    if (tagName === 'select') {
                        currentValue = await element.evaluate(node => node.options[node.selectedIndex]?.text || "").catch(() => "Selected Option");
                    }
                }
            } catch (e) {
                isVisible = false;
            }

            reportData55.push({
                optionName: name,
                status: isVisible ? "Visible" : "Not Visible",
                currentDetails: currentValue ? currentValue : "Empty / N/A"
            });
        }

        return reportData55;
    }
}

function getOtherDetailsPage(page) {
    return new OtherDetailsPage(page);
}

module.exports = { OtherDetailsPage, getOtherDetailsPage };