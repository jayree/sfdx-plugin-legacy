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
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'removepackagedescription');
export default class RemovePackageDescription extends SfCommand {
    // hotfix to receive only one help page
    // public static hidden = true;
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:packagedescription:remove --file FILENAME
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
    };
    async run() {
        const { args, flags } = await this.parse(RemovePackageDescription);
        const inputfile = args.file || flags.file;
        const newZip = new AdmZip();
        const zip = new AdmZip(inputfile);
        const zipEntries = zip.getEntries();
        let action;
        let text;
        zipEntries.forEach((zipEntry) => {
            const fileName = zipEntry.entryName;
            const fileContent = zip.readFile(fileName);
            if (fileName.includes('package.xml')) {
                let fileContentjs;
                const fileTXTContent = zip.readAsText(fileName);
                const xml = parseManifest(fileTXTContent);
                if (xml.Package.description && xml.Package.description.length > 0) {
                    text = xml.Package.description.toString();
                    action = 'removed';
                    this.log(action + ' description: ' + text);
                    fileContentjs = {
                        Package: {
                            $: { xmlns: 'http://soap.sforce.com/2006/04/metadata' },
                            types: xml.Package.types,
                            version: xml.Package.version,
                        },
                    };
                    newZip.addFile(fileName, Buffer.from(js2Manifest(fileContentjs)), '', 0o644);
                }
                else {
                    action = '';
                    this.log('no description found');
                }
            }
            else {
                newZip.addFile(fileName, fileContent, '', 0o644);
            }
        });
        if (action === 'removed') {
            newZip.writeZip(inputfile);
        }
        // eslint-disable-next-line camelcase
        return { old_description: text, task: action };
    }
}
//# sourceMappingURL=remove.js.map