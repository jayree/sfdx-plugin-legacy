/*
 * Copyright (c) 2021, jayree
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Flags, SfCommand, loglevel, orgApiVersionFlagWithDeprecations } from '@salesforce/sf-plugins-core';
import { Messages } from '@salesforce/core';
import puppeteer from 'puppeteer';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'ltngsyncstatus');
// The default answers "no" after 10 seconds. This is the longest possible timeout (24 days).
const PROMPT_TIMEOUT = 2_147_483_647;
export default class LtngSyncStatus extends SfCommand {
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:automation:ltngsync:status -o 'Name'
configSetup: User assigned to active Lightning Sync configuration... Yes
userContacts/userEvents: Salesforce and Exchange email addresses linked... Linked/Linked
userContacts/userEvents: Salesforce to Exchange sync status... Initial sync completed/Initial sync completed
userContacts/userEvents: Exchange to Salesforce sync status... Initial sync completed/Initial sync completed
`,
    ];
    static flags = {
        // -o is already used by --officeuser
        'target-org': Flags.requiredOrg({
            char: 'u',
            summary: messages.getMessage('targetOrgFlagDescription'),
            aliases: ['targetusername'],
            deprecateAliases: true,
            required: true,
        }),
        'api-version': orgApiVersionFlagWithDeprecations,
        loglevel,
        officeuser: Flags.string({
            char: 'o',
            summary: messages.getMessage('UserFlagDescription'),
            required: true,
        }),
        statusonly: Flags.boolean({
            char: 's',
            summary: messages.getMessage('StatusFlagDescription'),
        }),
        wait: Flags.integer({
            char: 'w',
            summary: messages.getMessage('waitFlagDescription'),
        }),
    };
    flags;
    async run() {
        this.flags = (await this.parse(LtngSyncStatus)).flags;
        const browser = await puppeteer.launch({
            headless: true,
        });
        let tables;
        try {
            const conn = this.flags['target-org'].getConnection(this.flags['api-version']);
            const page = await browser.newPage();
            await this.login(conn, page);
            await page.goto(conn.instanceUrl + '/s2x/resetExchangeSyncUser.apexp', {
                waitUntil: 'networkidle2',
            });
            tables = await this.gettables(page);
            if ((!(tables.System['orgConfigInfo']['Connection method configured'] === 'No') ||
                tables.System['orgConfigInfo']['Outlook Integration enabled'] === 'Yes') &&
                this.flags.officeuser) {
                let userSetup;
                ({ tables, userSetup } = await this.checkUserSetup(page));
                if (userSetup === 'Yes' && !this.flags.statusonly) {
                    ({ tables } = await this.checkUserReset(page, tables, 'Salesforce and Exchange email addresses linked'));
                    ({ tables } = await this.checkContactsEvents(page, tables, 'Salesforce and Exchange email addresses linked', [
                        'Linked',
                    ]));
                    ({ tables } = await this.checkContactsEvents(page, tables, 'Salesforce to Exchange sync status', [
                        'Initial sync completed',
                        'In sync',
                    ]));
                    ({ tables } = await this.checkContactsEvents(page, tables, 'Exchange to Salesforce sync status', [
                        'Initial sync completed',
                        'In sync',
                    ]));
                }
            }
            else {
                this.flags.statusonly = true;
            }
            if (this.flags.statusonly) {
                this.styledJSON(this.flags.officeuser ? tables[this.flags.officeuser] : tables);
            }
        }
        catch (error) {
            this.spinner.stop();
            throw error;
        }
        finally {
            await browser.close();
        }
        return tables;
    }
    async checkUserSetup(page) {
        this.spinner.start('configSetup: User assigned to active Lightning Sync configuration');
        let tables = await this.checkstatus(page);
        let configSetupItem;
        if (tables.System['orgConfigInfo']['Users with linked Exchange and Salesforce email addresses'] !== '0') {
            await page.focus('#resetExchangeSyncUser');
            await page.keyboard.type(this.flags.officeuser);
            tables = await this.checkstatus(page);
            try {
                configSetupItem =
                    tables[this.flags.officeuser].configSetup['User assigned to active Lightning Sync configuration'];
            }
            catch {
                tables[this.flags.officeuser] = {
                    configSetup: {
                        'User assigned to active Lightning Sync configuration': 'No',
                    },
                };
                configSetupItem = 'No';
            }
        }
        else {
            this.spinner.stop();
            throw Error('Users with linked Exchange and Salesforce email addresses: 0');
        }
        this.spinner.stop(configSetupItem);
        return { tables, userSetup: configSetupItem };
    }
    async checkUserReset(page, tables, itemtext) {
        const userContactsItem = tables[this.flags.officeuser].userContacts[itemtext];
        const userEventsItem = tables[this.flags.officeuser].userEvents[itemtext];
        let status = '';
        if (!['Linked'].includes(userContactsItem) || !['Linked'].includes(userEventsItem)) {
            this.log('userContacts/userEvents: ' + itemtext + '... ' + userContactsItem + '/' + userEventsItem);
            if (await this.confirm({ message: 'Do you want to perform a sync reset?', ms: PROMPT_TIMEOUT })) {
                await this.resetuser(page);
                itemtext = 'Reset sync status';
                let configSetupItem;
                this.spinner.start('configSetup: ' + itemtext);
                do {
                    // eslint-disable-next-line no-await-in-loop
                    tables = await this.checkstatus(page);
                    configSetupItem = tables[this.flags.officeuser].configSetup[itemtext];
                    if (status !== configSetupItem && typeof configSetupItem !== 'undefined') {
                        status = configSetupItem;
                        this.spinner.status = status;
                    }
                } while (typeof configSetupItem !== 'undefined');
                this.spinner.stop('Reset completed');
            }
        }
        return { tables };
    }
    async checkContactsEvents(page, tables, itemtext, finalstate) {
        let userContactsItem = tables[this.flags.officeuser].userContacts[itemtext];
        let userEventsItem = tables[this.flags.officeuser].userEvents[itemtext];
        let status = '';
        this.spinner.start('userContacts/userEvents: ' + itemtext);
        const end = Date.now() + this.flags.wait * 1000 * 60;
        if (!finalstate.includes(userContactsItem) || !finalstate.includes(userEventsItem)) {
            do {
                // eslint-disable-next-line no-await-in-loop
                tables = await this.checkstatus(page);
                userContactsItem = tables[this.flags.officeuser].userContacts[itemtext];
                userEventsItem = tables[this.flags.officeuser].userEvents[itemtext];
                if (status !== userContactsItem + '/' + userEventsItem) {
                    status = userContactsItem + '/' + userEventsItem;
                    this.spinner.status = status;
                }
            } while ((!finalstate.includes(userContactsItem) || !finalstate.includes(userEventsItem)) &&
                !(Date.now() > end && typeof this.flags.wait !== 'undefined'));
        }
        if (Date.now() > end && typeof this.flags.wait !== 'undefined') {
            this.spinner.stop('timeout!');
        }
        else {
            this.spinner.stop(userContactsItem + '/' + userEventsItem);
        }
        return { tables, userContactsItem, userEventsItem };
    }
    // eslint-disable-next-line class-methods-use-this
    async login(conn, page) {
        await page.goto(conn.instanceUrl + '/secur/frontdoor.jsp?sid=' + conn.accessToken, {
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async resetuser(page) {
        // eslint-disable-next-line @typescript-eslint/no-misused-promises
        page.on('dialog', async (dialog) => {
            await dialog.accept();
        });
        await page.evaluate(() => {
            document.getElementById('thePage:theForm:thePageBlock:pageBlock:resetButton').click();
        });
        await page.waitForNavigation({
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async gettables(page) {
        return page.evaluate(() => {
            const converttables = (document, tables) => {
                const convertedtables = {};
                tables.forEach((tableid) => {
                    const object = {};
                    if (typeof document.getElementById(tableid) !== 'undefined' && document.getElementById(tableid)) {
                        for (const row of document.getElementById(tableid).rows) {
                            if (typeof row.cells[1] !== 'undefined') {
                                if (typeof row.cells[1].getElementsByTagName('img')[0] !== 'undefined') {
                                    object[row.cells[0].innerText.replace(/(:|:\t|\t)/g, '')] =
                                        row.cells[1].getElementsByTagName('img')[0].alt;
                                }
                                else {
                                    object[row.cells[0].innerText.replace(/(:|:\t|\t)/g, '')] = row.cells[1].innerText;
                                }
                            }
                        }
                    }
                    convertedtables[tableid] = object;
                });
                return convertedtables;
            };
            const returntables = {
                System: converttables(document, ['orgConfigInfo', 'orgContacts', 'orgEvents']),
            };
            if (typeof document.getElementById('resetExchangeSyncUser') !== 'undefined' &&
                document.getElementById('resetExchangeSyncUser')) {
                const user = document.getElementById('resetExchangeSyncUser').value;
                if (user !== '') {
                    returntables[user] = converttables(document, ['configSetup', 'userContacts', 'userEvents']);
                }
            }
            return returntables;
        });
    }
    async checkstatus(page) {
        await page.evaluate(() => {
            document.getElementById('thePage:theForm:thePageBlock:pageBlock:checkStatusButton').click();
        });
        await page.waitForNavigation({
            waitUntil: 'networkidle2',
        });
        return this.gettables(page);
    }
}
//# sourceMappingURL=status.js.map