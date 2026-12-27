/*
 * Copyright (c) 2021, jayree
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Flags, SfCommand, loglevel, orgApiVersionFlagWithDeprecations, requiredOrgFlagWithDeprecations, } from '@salesforce/sf-plugins-core';
import { Messages, Logger } from '@salesforce/core';
import inquirer from 'inquirer';
import puppeteer from 'puppeteer';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'deploychangeset');
export default class DeployChangeSet extends SfCommand {
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:automation:changeset:deploy -s ChangeSet -l RunLocalTests --nodialog
Deploying Change Set 'ChangeSet'...

=== Status
Status: Pending
jobid:  0Xxx100000xx1x1
`,
        `$ sfdx jayree:automation:changeset:deploy
? Change Sets Awaiting Deployment (Use arrow keys)
  ChangeSet3
  ChangeSet2
❯ ChangeSet1
`,
    ];
    static flags = {
        'target-org': requiredOrgFlagWithDeprecations,
        'api-version': orgApiVersionFlagWithDeprecations,
        loglevel,
        changeset: Flags.string({
            char: 's',
            summary: messages.getMessage('changesetFlagDescription'),
        }),
        runtests: Flags.string({
            char: 'r',
            summary: messages.getMessage('runtestsFlagDescription'),
            dependsOn: ['testlevel'],
        }),
        testlevel: Flags.string({
            char: 'l',
            summary: messages.getMessage('testlevelFlagDescription'),
            options: ['Default', 'RunSpecifiedTests', 'RunLocalTests', 'RunAllTestsInOrg'],
        }),
        checkonly: Flags.boolean({
            char: 'c',
            summary: messages.getMessage('checkonlyFlagDescription'),
        }),
        nodialog: Flags.boolean({
            summary: messages.getMessage('nodialogFlagDescription'),
            dependsOn: ['changeset'],
        }),
    };
    async run() {
        const { flags } = await this.parse(DeployChangeSet);
        const conn = flags['target-org'].getConnection(flags['api-version']);
        const browser = await puppeteer.launch({
            headless: true,
        });
        let job;
        try {
            const page = await browser.newPage();
            await this.login(conn, page);
            await page.goto(conn.instanceUrl + '/changemgmt/listInboundChangeSet.apexp', {
                waitUntil: 'networkidle2',
            });
            const tables = await this.gettables(page);
            let sCS;
            if (!flags.nodialog) {
                const questions = [
                    {
                        type: 'select',
                        message: 'Change Sets Awaiting Deployment',
                        name: 'selectedChangeSet',
                        choices: tables.csad.map((element) => ({
                            value: element.ChangeSetName,
                            name: element.Description
                                ? `${element.ChangeSetName} - ${element.SourceOrganization} - ${element.UploadedBy} - ${element.UploadedDate} - ${element.Description}`
                                : `${element.ChangeSetName} - ${element.SourceOrganization} - ${element.UploadedBy} - ${element.UploadedDate}`,
                            short: element.ChangeSetName,
                        })),
                        default: flags.changeset,
                    },
                    {
                        type: 'select',
                        name: 'selectedMode',
                        message: 'Choose Validate or Deploy',
                        choices: ['Validate', 'Deploy'],
                        default: () => (flags.checkonly ? 'Validate' : 'Deploy'),
                    },
                    {
                        type: 'select',
                        name: 'testlevel',
                        message: 'Choose a Test Option',
                        choices: ['Default', 'Run Local Tests', 'Run All Tests In Org', 'Run Specified Tests'],
                        default: () => (flags.testlevel ? flags.testlevel.replace(/([A-Z])/g, ' $1').trim() : 'Default'),
                        filter: (val) => val.replace(/( )/g, ''),
                    },
                    {
                        type: 'input',
                        name: 'runtests',
                        message: 'Only the tests that you specify are run. Provide the names of test classes in a comma-separated list:',
                        default: flags.runtests,
                        when: (answers) => answers.testlevel === 'RunSpecifiedTests',
                        validate: (answer) => {
                            if (answer.length < 1) {
                                return 'You must specify at least one test.';
                            }
                            return true;
                        },
                    },
                ];
                sCS = await inquirer.prompt(questions).then((answers) => answers);
            }
            else {
                sCS = {
                    selectedChangeSet: flags.changeset,
                    selectedMode: flags.checkonly ? 'Validate' : 'Deploy',
                    testlevel: flags.testlevel,
                };
                if (flags.testlevel === 'RunSpecifiedTests') {
                    if (!flags.runtests) {
                        throw Error('INVALID_OPERATION: runTests must not be empty when a testLevel of RunSpecifiedTests is used.');
                    }
                    else {
                        sCS['runtests'] = flags.runtests;
                    }
                }
            }
            // console.log(sCS);
            const changeset = tables.csad.filter((element) => sCS.selectedChangeSet.includes(element.ChangeSetName))[0];
            // for await (const changeset of tables.csad.filter(element => sCS.selectedChangeSet.includes(element['Change Set Name']))) {
            // console.log(changeset);
            if (!changeset) {
                throw Error(`Change Set '${sCS.selectedChangeSet}' not found!`);
            }
            // open detail page
            await page.goto(conn.instanceUrl + changeset.DetailPage, {
                waitUntil: 'networkidle2',
            });
            await this.clickvalidateordeploy(page, sCS.selectedMode);
            switch (sCS.testlevel) {
                case 'Default':
                    await this.selecttest(page, '0');
                    break;
                case 'RunSpecifiedTests':
                    await this.selecttest(page, '3', sCS.runtests);
                    break;
                case 'RunLocalTests': {
                    await this.selecttest(page, '1');
                    break;
                }
                case 'RunAllTestsInOrg':
                    await this.selecttest(page, '2');
                    break;
                default:
                    await this.selecttest(page, '0');
            }
            await this.clickvalidateordeploy2(page, sCS.selectedMode);
            job = await this.getjob(conn, page, changeset);
            // console.log(job);
            // console.log(`sfdx force:mdapi:deploy:report -i ${jobId} -u ${conn.getUsername()} --json`);
            this.log(`Deploying Change Set '${sCS.selectedChangeSet}'...`);
            this.log('');
            if (changeset.HTMLDescription) {
                this.styledHeader('Description');
                this.log(changeset.HTMLDescription);
                this.log('');
            }
            this.styledHeader('Status');
            this.log('Status: ' + job.status);
            this.log('jobid:  ' + job.id);
            // }
        }
        finally {
            await browser.close();
        }
        return {
            done: false,
            id: job.id,
            state: job.status,
            status: job.status,
            timedOut: true,
        };
    }
    // eslint-disable-next-line class-methods-use-this
    async login(conn, page) {
        await page.goto(conn.instanceUrl + '/secur/frontdoor.jsp?sid=' + conn.accessToken, {
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async selecttest(page, index, runtests = '') {
        await page.evaluate((i) => {
            document
                .getElementById('inboundChangeSetTestOptions:pageForm:ics_test_level_block:testLevel_section:test_level_sub_section:deploymentTestLevel:' +
                i)
                .click();
        }, index);
        if (runtests !== '') {
            await page.waitForSelector('textarea[name="inboundChangeSetTestOptions:pageForm:ics_test_level_block:testLevel_section:test_level_sub_section:j_id7"]');
            await page.focus('textarea[name="inboundChangeSetTestOptions:pageForm:ics_test_level_block:testLevel_section:test_level_sub_section:j_id7"]');
            await page.keyboard.type(runtests);
        }
    }
    // eslint-disable-next-line class-methods-use-this
    async clickvalidateordeploy(page, selectedMode) {
        if (selectedMode === 'Validate') {
            // click on validate
            await page.evaluate(() => {
                document
                    .getElementById('inboundChangeSetDetailPage:inboundChangeSetDetailPageBody:inboundChangeSetDetailPageBody:detail_form:ics_detail_block:form_buttons:validate_button')
                    .click();
            });
        }
        else {
            // click on deploy
            await page.evaluate(() => {
                document
                    .getElementById('inboundChangeSetDetailPage:inboundChangeSetDetailPageBody:inboundChangeSetDetailPageBody:detail_form:ics_detail_block:form_buttons:deploy_button')
                    .click();
            });
        }
        await page.waitForNavigation({
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async clickvalidateordeploy2(page, selectedMode) {
        if (selectedMode === 'Validate') {
            // click on validate
            await page.evaluate(() => {
                document
                    .getElementById('inboundChangeSetTestOptions:pageForm:ics_test_level_block:form_buttons:validate_button')
                    .click();
            });
        }
        else {
            // click on deploy
            await page.evaluate(() => {
                document
                    .getElementById('inboundChangeSetTestOptions:pageForm:ics_test_level_block:form_buttons:deploy_button')
                    .click();
            });
        }
        // click on ok
        await page.waitForSelector('#simpleDialog0button0');
        await page.evaluate(() => {
            document.getElementById('simpleDialog0button0').click();
        });
        await page.waitForNavigation({
            waitUntil: 'networkidle2',
        });
    }
    // eslint-disable-next-line class-methods-use-this
    async getjob(conn, page, cs) {
        // open deployment status
        await page.goto(conn.instanceUrl + '/changemgmt/monitorDeployment.apexp', {
            waitUntil: 'networkidle0',
        });
        // try {
        const job = await page.evaluate((csN) => {
            let id;
            let currentname;
            // let pendinglist;
            let pendingid;
            let running = false;
            if (typeof document.getElementById('viewErrors') !== 'undefined' && document.getElementById('viewErrors')) {
                id = document.getElementById('viewErrors').getAttribute('onclick').split('asyncId=')[1].split("'")[0];
                running = true;
            }
            if (typeof document.querySelector('#inProgressSummaryContainer > ul > li:nth-child(1)') !== 'undefined' &&
                document.querySelector('#inProgressSummaryContainer > ul > li:nth-child(1)')) {
                currentname = document
                    .querySelector('#inProgressSummaryContainer > ul > li:nth-child(1)')
                    .textContent.replace(/(\t|\n)/g, '')
                    .split(':')[1]
                    .trim();
                running = true;
            }
            // const rows = [];
            if (typeof document.getElementById('MonitorDeploymentsPage:pendingDeploymentsList') !== 'undefined' &&
                document.getElementById('MonitorDeploymentsPage:pendingDeploymentsList')) {
                const table = document.getElementById('MonitorDeploymentsPage:pendingDeploymentsList');
                running = true;
                for (let r = 0, n = table.rows.length; r < n; r++) {
                    const div = document.createElement('div');
                    div.innerHTML = table.rows[r].cells[0].innerHTML;
                    // rows.push({ Action: (div.firstChild as Element).getAttribute('href').split("\'")[1], Name: table.rows[r].cells[1].innerText.replace(/(:\t|\t)/g, '') });
                    if (table.rows[r].cells[1].innerText.replace(/(:\t|\t)/g, '') === csN) {
                        pendingid = div.firstChild.getAttribute('href').split("'")[1];
                    }
                }
            }
            // pendinglist = rows;
            return { id, currentname, pendingid, running };
        }, cs.ChangeSetName);
        Logger.childFromRoot('DeployChangeSet').warn(JSON.stringify(job));
        if (!job.running) {
            // open detail page
            await page.goto(conn.instanceUrl + cs.DetailPage, {
                waitUntil: 'networkidle2',
            });
            const csstatus = await page.evaluate(() => {
                const tableid = 'inboundChangeSetDetailPage:inboundChangeSetDetailPageBody:inboundChangeSetDetailPageBody:detail_form:ics_deploy_history:ics_deploy_history_BlockSection:ics_deploy_history_table';
                // const rows = [];
                if (typeof document.getElementById(tableid) !== 'undefined' && document.getElementById(tableid)) {
                    const table = document.getElementById(tableid);
                    const div = document.createElement('div');
                    div.innerHTML = table.rows[1].cells[0].innerHTML;
                    return {
                        id: div.firstChild.getAttribute('href').split('asyncId=')[1].split('&')[0],
                        status: table.rows[1].cells[1].innerText.replace(/(:\t|\t)/g, '').split(': ')[1],
                    };
                }
            });
            return {
                id: csstatus.id,
                name: cs.ChangeSetName,
                status: csstatus.status,
                running: job.running,
            };
        }
        if (cs.ChangeSetName === job.currentname) {
            return {
                id: job.id,
                name: job.currentname,
                status: 'InProgress',
                running: job.running,
            };
        }
        else {
            return {
                id: job.pendingid,
                name: cs.ChangeSetName,
                status: 'Pending',
                running: job.running,
            };
        }
        // } catch {
        //  return false;
        // }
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
//# sourceMappingURL=deploy.js.map