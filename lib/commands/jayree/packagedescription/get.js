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
import { parseManifest } from '../../../utils/xml.js';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'getpackagedescription');
export default class GetPackageDescription extends SfCommand {
    // hotfix to receive only one help page
    // public static hidden = true;
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:packagedescription:get --file FILENAME
Description of Package FILENAME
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
        const { args, flags } = await this.parse(GetPackageDescription);
        const inputfile = args.file || flags.file;
        const zip = new AdmZip(inputfile);
        const zipEntries = zip.getEntries();
        let text;
        zipEntries.forEach((zipEntry) => {
            const fileName = zipEntry.entryName;
            if (fileName.includes('package.xml')) {
                const fileContent = zip.readAsText(fileName);
                const xml = parseManifest(fileContent);
                text = xml.Package.description ? xml.Package.description.toString() : '';
                this.log(text);
            }
        });
        return { description: text };
    }
}
//# sourceMappingURL=get.js.map