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
import { js2Manifest } from '../../../utils/xml.js';
// eslint-disable-next-line no-underscore-dangle
const __filename = fileURLToPath(import.meta.url);
// eslint-disable-next-line no-underscore-dangle
const __dirname = dirname(__filename);
Messages.importMessagesDirectory(__dirname);
const messages = Messages.loadMessages('@jayree/sfdx-plugin-legacy', 'createpackagedescription');
export default class CreatePackageDescription extends SfCommand {
    // hotfix to receive only one help page
    // public static hidden = true;
    static summary = messages.getMessage('commandDescription');
    static examples = [
        `$ sfdx jayree:packagedescription:create --file FILENAME --description 'DESCRIPTION'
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
        const { args, flags } = await this.parse(CreatePackageDescription);
        const inputfile = args.file || flags.file;
        const newZip = new AdmZip();
        const text = flags.description.replace(/\\n/g, '\n');
        const fileContentjs = {
            Package: {
                description: [text],
                version: ['52.0'],
            },
        };
        newZip.addFile('unpackaged/package.xml', Buffer.from(js2Manifest(fileContentjs)), '', 0o644);
        newZip.writeZip(inputfile);
        // this.log(newZip.getEntries()[0].header.toString());
        this.log(text);
        return { description: text, task: 'created' };
    }
}
//# sourceMappingURL=create.js.map