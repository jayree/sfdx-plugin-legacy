/*
 * Copyright (c) 2021, jayree
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SfCommand, loglevel, orgApiVersionFlagWithDeprecations, requiredOrgFlagWithDeprecations, } from '@salesforce/sf-plugins-core';
import { Messages } from '@salesforce/core';
import puppeteer from 'puppeteer';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'listchangeset');
export default class ViewChangeSets extends SfCommand {
    static summary = messages.getMessage('commandDescription');
    /*   public static readonly examples = [
        `$ sfdx jayree:automation:usersyncstatus -o 'Name'
        configSetup: User assigned to active Lightning Sync configuration... Yes
        userContacts/userEvents: Salesforce and Exchange email addresses linked... Linked/Linked
        userContacts/userEvents: Salesforce to Exchange sync status... Initial sync completed/Initial sync completed
        userContacts/userEvents: Exchange to Salesforce sync status... Initial sync completed/Initial sync completed
        `
      ]; */
    static flags = {
        'target-org': requiredOrgFlagWithDeprecations,
        'api-version': orgApiVersionFlagWithDeprecations,
        loglevel,
    };
    async run() {
        const { flags } = await this.parse(ViewChangeSets);
        const conn = flags['target-org'].getConnection(flags['api-version']);
        const browser = await puppeteer.launch({
            headless: true,
        });
        const page = await browser.newPage();
        await this.login(conn, page);
        await page.goto(conn.instanceUrl + '/changemgmt/listInboundChangeSet.apexp', {
            waitUntil: 'networkidle2',
        });
        const tables = await this.gettables(page);
        this.styledJSON(tables.csad);
        /*     const jsonParsed = {};
            tables.csad.forEach(value => {
              const keyval = value[Object.keys(value)[0]];
              delete value[Object.keys(value)[0]];
              jsonParsed[keyval] = value;
            });
            await this.styledJSON(jsonParsed); */
        await browser.close();
        return tables.csad;
    }
    // eslint-disable-next-line class-methods-use-this
    async login(conn, page) {
        await page.goto(conn.instanceUrl + '/secur/frontdoor.jsp?sid=' + conn.accessToken, {
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async gettables(page) {
        return page.evaluate(() => {
            const converttable = (document, tableid) => {
                const rows = [];
                if (typeof document.getElementById(tableid) !== 'undefined' && document.getElementById(tableid)) {
                    const table = document.getElementById(tableid);
                    for (let r = 1, n = table.rows.length; r < n; r++) {
                        const cells = {};
                        for (let c = 1, m = table.rows[r].cells.length; c < m; c++) {
                            cells[table.rows[0].cells[c].innerText.replace(/(\n|\t| )/g, '')] = table.rows[r].cells[c].innerText.replace(/(:\t|\t)/g, '');
                            if (table.rows[0].cells[c].innerText.replace(/(\n|\t)/g, '') === 'Uploaded By') {
                                cells[table.rows[0].cells[c].innerText.replace(/(\n|\t| )/g, '')] = table.rows[r].cells[c].innerText.replace(/( @.*)/g, '');
                            }
                            if (table.rows[0].cells[c].innerText.replace(/(\n|\t)/g, '') === 'Description') {
                                cells['HTMLDescription'] = table.rows[r].cells[c].innerHTML;
                            }
                            if (table.rows[0].cells[c].innerText.replace(/(\n|\t)/g, '') === 'Change Set Name') {
                                const div = document.createElement('div');
                                div.innerHTML = table.rows[r].cells[c].innerHTML;
                                cells['DetailPage'] = div.firstChild.getAttribute('href');
                            }
                            if (table.rows[0].cells[c].innerText.replace(/(\n|\t)/g, '') === 'Source Organization') {
                                const div = document.createElement('div');
                                div.innerHTML = table.rows[r].cells[c].innerHTML;
                                cells['SourceOrganizationID'] = div.firstChild.getAttribute('href').split('id=')[1];
                            }
                        }
                        rows.push(cells);
                    }
                }
                return rows;
            };
            return {
                csad: converttable(document, 'ListInboundChangeSetPage:listInboundChangeSetPageBody:listInboundChangeSetPageBody:ListInboundChangeSetForm:AwaitingDeploymentPageBlock:ListUnDeployedInboundChangeSetBlockSection:UnDeployedInboundChangeSetList'),
                dcs: converttable(document, 'ListInboundChangeSetPage:listInboundChangeSetPageBody:listInboundChangeSetPageBody:ListInboundChangeSetForm:DeployedPageBlock:ListDeployedInboundChangeSetBlockSection:DeployedInboundChangeSetList'),
            };
        });
    }
}
//# sourceMappingURL=list.js.map