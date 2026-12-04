const path = require('path');
const fs = require('fs');
const { ContractorEmployeeDetailsPage } = require('./mastermodule/contractorEmployeeDetails');

class DocumentPage {
    constructor(page) {
        this.page = page;

        // CLMS 5.5 first-choice locators remain unchanged.
        this.documentTab = page.locator('#lnkEmployeeDocument');
        this.createDocumentBtn = page.locator('#hrfEmployeeDocumentCreate');
        this.categoryDropdown = page.locator('#EmployeeDocument_DocumentCategoryID');
        this.documentTypeDropdown = page.locator('#EmployeeDocument_DocumentTypeID');
        this.fileInput = page.locator('#documentFile');
        this.validFormatText = page.locator('span.help-block:has-text("Valid File Format"):visible').first();
        this.saveBtn = page.locator('#btnSaveEmployeeDocument');
        this.updateBtn = page.locator('#btnUpdateEmployeeDocument');
        this.cancelBtn = page.locator('#btnCancelEmployeeDocument');
        this.swalText = page.locator('.swal-text');
        this.swalOkBtn = page.locator('.swal-button--confirm');
        this.documentTable = page.locator('#tblEmployeeDocument');
        this.editIcon = page.locator('#tblEmployeeDocument a.EditLink').first();
    }

    isCLMS56() {
        let configuredUrl = '';
        try {
            configuredUrl = require('../utilities/environmentConfig').resolveAppUrl();
        } catch (error) {
            configuredUrl = '';
        }
        return /(?:CLMS_5_6|\/CLMS_5_6\/app|clms56)/i.test(`${this.page.url() || ''} ${configuredUrl}`);
    }

    async getFirstVisible(locators, timeout = 10000) {
        for (const locator of locators) {
            try {
                await locator.waitFor({ state: 'visible', timeout: Math.min(timeout, 5000) });
                return locator;
            } catch (error) {}
        }
        return locators[0];
    }

    async navigateToDocument() {
        if (this.isCLMS56()) {
            await this.page.waitForLoadState('domcontentloaded').catch(() => {});

            let identity = '';
            try {
                const data = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'test-data', 'latest-created-employee.json'), 'utf8'));
                identity = String((data.clms56 || data.latest || {}).identityNumber || '').trim();
            } catch (error) {}

            let tabBar = this.page.locator('.nav-tabs, [role="tablist"]').first();
            let detailsLoaded = await tabBar.isVisible({ timeout: 2500 }).catch(() => false);

            if (!detailsLoaded) {
                const gridTable = this.page.locator('table').filter({ has: this.page.locator('th:has-text("Aadhaar"), th:has-text("Aadhar")') }).first();
                if (await gridTable.isVisible({ timeout: 5000 }).catch(() => false)) {
                    await this.page.waitForTimeout(800);
                    let previousText = await gridTable.innerText().catch(() => '');
                    await this.page.waitForTimeout(700);
                    let settledText = await gridTable.innerText().catch(() => previousText);
                    if (settledText !== previousText) {
                        previousText = settledText;
                        await this.page.waitForTimeout(700);
                        settledText = await gridTable.innerText().catch(() => previousText);
                    }

                    const rows = gridTable.locator('tbody tr');
                    const rowCount = await rows.count();
                    let matchingRow = null;
                    for (let i = 0; i < rowCount; i++) {
                        const row = rows.nth(i);
                        if (!(await row.isVisible().catch(() => false))) continue;
                        const text = await row.innerText().catch(() => '');
                        if (identity && (text.includes(identity) || text.includes(identity.slice(-4)))) {
                            matchingRow = row;
                            break;
                        }
                    }

                    if (!matchingRow && identity) {
                        const suffixRow = rows.filter({ hasText: identity.slice(-4) }).first();
                        if (await suffixRow.isVisible({ timeout: 3000 }).catch(() => false)) matchingRow = suffixRow;
                    }

                    if (!matchingRow) {
                        const visibleRows = [];
                        for (let i = 0; i < rowCount; i++) {
                            const row = rows.nth(i);
                            if (await row.isVisible().catch(() => false)) visibleRows.push(row);
                        }
                        if (visibleRows.length === 1) matchingRow = visibleRows[0];
                    }

                    if (!matchingRow) {
                        throw new Error(`CLMS 5.6 matching employee row was not found for identity ${identity || '(missing)'}.`);
                    }

                    const editControl = matchingRow.locator([
                        'a[href^="javascript:EmployeeDetail"]',
                        'a[href*="EmployeeDetail"]',
                        'a.EditLink', 'a.fa-pencil', 'a[title="Edit"]', 'a[aria-label*="Edit"]',
                        'a[href*="Edit"]', '.btn-edit', '.fa-edit',
                        'button:has(.fa-pencil)', 'button:has-text("Edit")', '[role="button"][aria-label*="Edit"]'
                    ].join(', ')).first();

                    await editControl.waitFor({ state: 'visible', timeout: 15000 });
                    await editControl.scrollIntoViewIfNeeded();
                    await editControl.click({ timeout: 10000 });
                    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
                }

                tabBar = this.page.locator('.nav-tabs, [role="tablist"]').first();
                await tabBar.waitFor({ state: 'visible', timeout: 20000 });
                detailsLoaded = await tabBar.isVisible({ timeout: 5000 }).catch(() => false);
            }

            const employeeDetailsPage = new ContractorEmployeeDetailsPage(this.page);
            const documentTab = await employeeDetailsPage.getCLMS56Tab('Document');
            await documentTab.waitFor({ state: 'attached', timeout: 10000 });
            await documentTab.waitFor({ state: 'visible', timeout: 10000 });
            await documentTab.scrollIntoViewIfNeeded();
            await documentTab.click({ timeout: 10000 });

            await this.page.waitForFunction(() => {
                const tab = Array.from(document.querySelectorAll('[role="tab"], a.nav-link, a.nav-tab, .nav-tabs a'))
                    .find(el => (el.textContent || '').trim().toLowerCase() === 'document');
                if (!tab) return false;
                if (tab.getAttribute('aria-selected') === 'true' || tab.classList.contains('active')) return true;
                const target = tab.getAttribute('aria-controls') || tab.getAttribute('data-bs-target') || tab.getAttribute('data-target') || tab.getAttribute('href');
                if (!target) return false;
                const panel = target.startsWith('#') ? document.querySelector(target) : null;
                return !!panel && panel.classList.contains('active') && getComputedStyle(panel).display !== 'none';
            }, null, { timeout: 10000 });

            await this.page.locator('#tblEmployeeDocument, #hrfEmployeeDocumentCreate, [id*="EmployeeDocument"]')
                .first().waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
            return;
        }

        await this.documentTab.waitFor({ state: 'visible', timeout: 10000 });
        await this.documentTab.click();
    }

    async clickCreate() {
        const create = await this.getFirstVisible([
            this.createDocumentBtn,
            this.page.getByRole('link', { name: /Create New Document|Create Document|Create/i }),
            this.page.locator('a, button').filter({ hasText: /Create New Document|Create Document/i }).first()
        ]);
        await create.waitFor({ state: 'visible', timeout: 15000 });
        await create.scrollIntoViewIfNeeded().catch(() => {});
        await create.click({ timeout: 10000 });
        await this.validFormatText.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    }

    async clickEdit(row = null) {
        const table = await this.getDocumentTable();
        let edit = this.editIcon;
        if (row) {
            edit = row.locator('a.EditLink, a.fa-pencil, a[title="Edit"], a[href*="Edit"], .btn-edit, .fa-edit, button:has-text("Edit")').first();
        } else {
            edit = table.locator('a.EditLink, a.fa-pencil, a[title="Edit"], a[href*="Edit"], .btn-edit, .fa-edit, button:has-text("Edit")').first();
        }
        await edit.waitFor({ state: 'visible', timeout: 15000 });
        await edit.scrollIntoViewIfNeeded().catch(() => {});
        await edit.click({ timeout: 10000 });
        await this.page.waitForTimeout(this.isCLMS56() ? 800 : 500);
    }

    async clickDelete(row = null) {
        let deleteIcon;
        if (row) {
            deleteIcon = row.locator('#btnDelete, a.DeleteLink, a.fa-trash, a[title="Delete"], a[href*="Delete"], .fa-trash, button:has-text("Delete")').first();
        } else {
            deleteIcon = await this.getFirstVisible([
                this.page.locator('#btnDelete').first(),
                this.page.locator('#tblEmployeeDocument').locator('a.DeleteLink, a.fa-trash, a[title="Delete"], a[href*="Delete"], .fa-trash, button:has-text("Delete")').first()
            ], 15000);
        }
        await deleteIcon.waitFor({ state: 'visible', timeout: 15000 });
        await deleteIcon.scrollIntoViewIfNeeded().catch(() => {});
        await deleteIcon.click({ timeout: 10000 });
    }

    async clickSweetAlertCancel() {
        const cancelBtn = await this.getFirstVisible([
            this.page.locator('.swal-button--cancel'),
            this.page.locator('.swal2-cancel'),
            this.page.locator('.bootbox-cancel'),
            this.page.getByRole('button', { name: /Cancel|Close/i }).first()
        ], 5000);
        if (await cancelBtn.isVisible().catch(() => false)) {
            await cancelBtn.click({ force: true }).catch(() => {});
            await this.page.waitForTimeout(300);
        }
    }

    async clickSweetAlertConfirm() {
        const confirmBtn = await this.getFirstVisible([
            this.page.locator('.swal-button--confirm'),
            this.page.locator('.swal2-confirm'),
            this.page.locator('.bootbox-accept'),
            this.page.getByRole('button', { name: /^(OK|Yes|Confirm)$/i }).first()
        ], 5000);
        if (await confirmBtn.isVisible().catch(() => false)) {
            await confirmBtn.click({ force: true }).catch(() => {});
            await this.page.waitForTimeout(300);
        }
    }

    async selectCategory(value) {
        const dropdown = await this.getFirstVisible([
            this.categoryDropdown,
            this.page.locator('select[id*="DocumentCategory"], select[name*="DocumentCategory"]').first()
        ]);
        await dropdown.waitFor({ state: 'visible', timeout: 15000 });

        if (typeof value === 'object' && value.label) {
            const option = await dropdown.locator(`option:has-text("${value.label}")`).first().getAttribute('value').catch(() => null);
            if (option) {
                await dropdown.selectOption(option);
            } else {
                await dropdown.selectOption({ label: value.label });
            }
        } else {
            await dropdown.selectOption(String(value));
        }
        await dropdown.dispatchEvent('change').catch(() => {});
    }

    async selectDocumentType(docType) {
        const dropdown = await this.getFirstVisible([
            this.documentTypeDropdown,
            this.page.locator('select[id*="DocumentType"], select[name*="DocumentType"]').first()
        ]);
        await dropdown.waitFor({ state: 'visible', timeout: 15000 });
        await this.page.waitForTimeout(500);

        let selected = false;
        try {
            await dropdown.selectOption({ label: docType });
            selected = true;
        } catch (error) {
            if (!this.isCLMS56()) {
                try {
                    await dropdown.selectOption({ index: 1 });
                    selected = true;
                } catch (fallbackError) {}
            }
        }
        if (!selected) throw new Error(`Document Type "${docType}" could not be selected.`);
        await dropdown.dispatchEvent('change').catch(() => {});
    }

    async uploadFile(fileName) {
        const absolutePath = path.resolve(process.cwd(), 'features', 'testdata', fileName);
        const input = await this.getFirstVisible([
            this.fileInput,
            this.page.locator('input[type="file"][id*="Document"], input[type="file"][name*="Document"], input[type="file"]').first()
        ]);
        await input.waitFor({ state: 'attached', timeout: 15000 });
        await input.setInputFiles(absolutePath);
        await this.page.waitForTimeout(this.isCLMS56() ? 800 : 500);
    }

    async clickSave() {
        const save = await this.getFirstVisible([
            this.saveBtn,
            this.page.getByRole('button', { name: /^Save$/i }),
            this.page.locator('input[value="Save"], button:has-text("Save")').first()
        ]);
        await save.waitFor({ state: 'visible', timeout: 15000 });
        await save.scrollIntoViewIfNeeded().catch(() => {});
        await save.click({ force: true, timeout: 10000 });
        await this.waitForPopupOrLoad();
    }

    async clickUpdate() {
        const update = await this.getFirstVisible([
            this.updateBtn,
            this.page.getByRole('button', { name: /^Update$/i }),
            this.page.locator('input[value="Update"], button:has-text("Update")').first()
        ]);
        await update.waitFor({ state: 'visible', timeout: 15000 });
        await update.scrollIntoViewIfNeeded().catch(() => {});
        await update.click({ force: true, timeout: 10000 });
        await this.waitForPopupOrLoad();
    }

    async waitForPopupOrLoad() {
        await this.page.waitForLoadState('domcontentloaded').catch(() => {});
        await this.page.waitForTimeout(this.isCLMS56() ? 800 : 500);
    }

    async getPopupContainer() {
        const locators = [
            this.page.locator('.swal2-popup'),
            this.page.locator('.swal-modal'),
            this.page.locator('.swal-overlay'),
            this.page.locator('.bootbox'),
            this.page.locator('[role="alertdialog"]'),
            this.page.locator('.alert-success, .alert-danger, .toast-success, .toast-error').first()
        ];
        for (const locator of locators) {
            if (await locator.isVisible({ timeout: 800 }).catch(() => false)) return locator;
        }
        return null;
    }

    async getPopupMessage() {
        const textLocators = [
            this.swalText,
            this.page.locator('.swal2-html-container'),
            this.page.locator('.swal2-title'),
            this.page.locator('.bootbox-body'),
            this.page.locator('[role="alertdialog"]'),
            this.page.locator('.alert-success, .alert-danger, .toast-success, .toast-error').first()
        ];
        for (const locator of textLocators) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 2500 });
                const text = await locator.textContent().catch(() => '');
                if (text && text.trim()) return text.trim();
            } catch (error) {}
        }
        return '';
    }

    async handlePopup() {
        const ok = await this.getFirstVisible([
            this.swalOkBtn,
            this.page.locator('.swal2-confirm'),
            this.page.locator('.bootbox-accept'),
            this.page.getByRole('button', { name: /^(OK|Yes|Confirm)$/i }).first()
        ], 5000);
        if (await ok.isVisible({ timeout: 3000 }).catch(() => false)) {
            await ok.click({ force: true, timeout: 10000 }).catch(() => {});
            await this.page.waitForTimeout(500);
        }
    }

    async getDocumentTable() {
        const table = await this.getFirstVisible([
            this.documentTable,
            this.page.locator('table[id*="EmployeeDocument"], table[id*="Document"], table.dtTable').first()
        ], 15000);
        await table.waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});
        await this.page.waitForTimeout(300);
        return table;
    }

    async getDocumentRow(category, type = '') {
        const table = await this.getDocumentTable();
        const rows = table.locator('tbody tr');
        await rows.first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        const count = await rows.count();
        for (let i = 0; i < count; i++) {
            const row = rows.nth(i);
            const text = (await row.innerText().catch(() => '')).trim();
            if (text && (!category || text.toLowerCase().includes(category.toLowerCase())) && (!type || text.toLowerCase().includes(type.toLowerCase()))) {
                return row;
            }
        }
        return null;
    }
}

module.exports = DocumentPage;