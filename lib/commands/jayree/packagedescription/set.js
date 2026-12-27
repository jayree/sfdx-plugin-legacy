/*
 * Copyright (c) 2021, jayree
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Args } from '@oclif/core';
import { Flags, SfCommand, loglevel } from '@salesforce/sf-plugins-core';
import { Messages } from '@salesforce/core';
import AdmZip from 'adm-zip';
import { js2Manifest, parseManifest } from '../../../utils/xml.js';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'setpackagedescription');
export default class SetPackageDescription extends SfCommand {
    // hotfix to receive only one help page
    // public static hidden = true;
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:packagedescription:set --file FILENAME --description 'NEW DESCRIPTION'
    `,
    ];
    static args = {
        file: Args.string({ description: messages.getMessage('fileFlagDescription') }),
    };
    static flags = {
        loglevel,
        file: Flags.string({
            char: 'f',
            summary: messages.getMessage('fileFlagDescription'),
            required: true,
        }),
        description: Flags.string({
            char: 'd',
            summary: messages.getMessage('descriptionFlagDescription'),
            dependsOn: ['file'],
            required: true,
        }),
    };
    async run() {
        const { args, flags } = await this.parse(SetPackageDescription);
        const inputfile = args.file || flags.file;
        const newZip = new AdmZip();
        const zip = new AdmZip(inputfile);
        const zipEntries = zip.getEntries();
        const text = flags.description.replace(/\\n/g, '\n');
        let action;
        zipEntries.forEach((zipEntry) => {
            const fileName = zipEntry.entryName;
            const fileContent = zip.readFile(fileName);
            if (fileName.includes('package.xml')) {
                const fileTXTContent = zip.readAsText(fileName);
                const xml = parseManifest(fileTXTContent);
                if (xml.Package.description && xml.Package.description.length > 0) {
                    action = 'updated';
                }
                else {
                    action = 'added';
                }
                xml.Package['description'] = text;
                this.log(action + ' description: ' + text);
                newZip.addFile(fileName, Buffer.from(js2Manifest({ Package: xml.Package })), '', 0o644);
            }
            else {
                newZip.addFile(fileName, fileContent, '', 0o644);
            }
        });
        newZip.writeZip(inputfile);
        return { description: text, task: action };
    }
}
//# sourceMappingURL=set.js.map