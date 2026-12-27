/*
 * Copyright (c) 2021, jayree
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import AdmZip from 'adm-zip';
import { expect } from 'chai';
import CreatePackageDescription from '../../../src/commands/jayree/packagedescription/create.js';
import GetPackageDescription from '../../../src/commands/jayree/packagedescription/get.js';
import RemovePackageDescription from '../../../src/commands/jayree/packagedescription/remove.js';
import SetPackageDescription from '../../../src/commands/jayree/packagedescription/set.js';

const readManifest = (file: string): string => new AdmZip(file).readAsText('unpackaged/package.xml');

describe('jayree:packagedescription', () => {
  let dir: string;
  let file: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'packagedescription-'));
    file = join(dir, 'package.zip');
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('creates a package and reads its description', async () => {
    const created = await CreatePackageDescription.run(['--file', file, '--description', 'first\\nsecond', '--json']);
    expect(created).to.deep.equal({ description: 'first\nsecond', task: 'created' });
    expect(readManifest(file)).to.include('<description>first\nsecond</description>');

    expect(await GetPackageDescription.run(['-f', file, '--json'])).to.deep.equal({ description: 'first\nsecond' });
  });

  it('updates, removes and adds a description and keeps the other files', async () => {
    const zip = new AdmZip();
    zip.addFile(
      'unpackaged/package.xml',
      Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?><Package xmlns="http://soap.sforce.com/2006/04/metadata"><description>old</description><types><members>A</members><name>ApexClass</name></types><version>60.0</version></Package>',
      ),
    );
    zip.addFile('unpackaged/classes/A.cls', Buffer.from('class A {}'));
    zip.writeZip(file);

    expect(await SetPackageDescription.run(['-f', file, '-d', 'new', '--json'])).to.deep.equal({
      description: 'new',
      task: 'updated',
    });
    expect(await RemovePackageDescription.run(['-f', file, '--json'])).to.deep.equal({
      // eslint-disable-next-line camelcase
      old_description: 'new',
      task: 'removed',
    });
    expect(readManifest(file)).to.not.include('<description>');
    expect(await SetPackageDescription.run(['-f', file, '-d', 'again', '--json'])).to.deep.equal({
      description: 'again',
      task: 'added',
    });
    expect(readManifest(file)).to.include('<name>ApexClass</name>').and.to.include('<version>60.0</version>');
    expect(new AdmZip(file).readAsText('unpackaged/classes/A.cls')).to.equal('class A {}');
  });

  it('prefers the argument over the flag', async () => {
    await CreatePackageDescription.run([file, '-f', join(dir, 'other.zip'), '-d', 'text', '--json']);
    expect(readManifest(file)).to.include('<description>text</description>');
  });

  it('requires the file flag', async () => {
    try {
      await GetPackageDescription.run(['--json']);
      expect.fail('should have thrown');
    } catch (error) {
      expect((error as Error).message).to.include('Missing required flag file');
    }
  });
});
