# @jayree/sfdx-plugin-legacy

A Salesforce CLI plugin containing all jayree legacy commands.

[![sfdx](https://img.shields.io/badge/cli-sfdx-brightgreen.svg)](https://developer.salesforce.com/tools/sfdxcli)
[![Version](https://img.shields.io/npm/v/@jayree/sfdx-plugin-legacy.svg)](https://npmjs.org/package/@jayree/sfdx-plugin-legacy)
[![tests](https://github.com/jayree/sfdx-plugin-manifest/actions/workflows/test.yml/badge.svg)](https://github.com/jayree/sfdx-plugin-manifest/actions/workflows/test.yml)
[![Downloads/week](https://img.shields.io/npm/dw/@jayree/sfdx-plugin-legacy.svg)](https://npmjs.org/package/@jayree/sfdx-plugin-legacy)
[![License](https://img.shields.io/npm/l/@jayree/sfdx-plugin-legacy.svg)](https://github.com/jayree-plugins/sfdx-plugin-manifest/blob/main/package.json)

## Install

Requires Node.js 22 (22.22.2 or newer), 24 (24.15.0 or newer) or 26 and later.

```bash
sfdx plugins:install @jayree/sfdx-plugin-legacy
```

## Commands

<!-- commands -->
* [`sfdx jayree:automation:changeset:deploy`](#sfdx-jayreeautomationchangesetdeploy)
* [`sfdx jayree:automation:changeset:list`](#sfdx-jayreeautomationchangesetlist)
* [`sfdx jayree:automation:ltngsync:status`](#sfdx-jayreeautomationltngsyncstatus)
* [`sfdx jayree:packagedescription:create [FILE]`](#sfdx-jayreepackagedescriptioncreate-file)
* [`sfdx jayree:packagedescription:get [FILE]`](#sfdx-jayreepackagedescriptionget-file)
* [`sfdx jayree:packagedescription:remove [FILE]`](#sfdx-jayreepackagedescriptionremove-file)
* [`sfdx jayree:packagedescription:set [FILE]`](#sfdx-jayreepackagedescriptionset-file)

### `sfdx jayree:automation:changeset:deploy`

deploy incomming change set to an org (beta)

```
USAGE
  $ sfdx jayree:automation:changeset:deploy -o <value> [--json] [--flags-dir <value>] [--api-version <value>] [-r <value> -l
    Default|RunSpecifiedTests|RunLocalTests|RunAllTestsInOrg] [-c] [--nodialog -s <value>]

FLAGS
  -c, --checkonly            validate deploy but don’t save to the org (default:false)
  -l, --testlevel=<option>   deployment testing level (Default,RunSpecifiedTests,RunLocalTests,RunAllTestsInOrg)
                             <options: Default|RunSpecifiedTests|RunLocalTests|RunAllTestsInOrg>
  -o, --target-org=<value>   (required) Username or alias of the target org. Not required if the `target-org`
                             configuration variable is already set.
  -r, --runtests=<value>     tests to run if --testlevel RunSpecifiedTests
  -s, --changeset=<value>    name of changeset to deploy
      --api-version=<value>  Override the api version used for api requests made by this command
      --nodialog             don't show the dialog wizard

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:automation:changeset:deploy -s ChangeSet -l RunLocalTests --nodialog
  Deploying Change Set 'ChangeSet'...
  === Status
  Status: Pending
  jobid:  0Xxx100000xx1x1

  $ sfdx jayree:automation:changeset:deploy
  ? Change Sets Awaiting Deployment (Use arrow keys)
    ChangeSet3
    ChangeSet2
  ❯ ChangeSet1
```

_See code: [src/commands/jayree/automation/changeset/deploy.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/automation/changeset/deploy.ts)_

### `sfdx jayree:automation:changeset:list`

list incomming change sets of an org (beta)

```
USAGE
  $ sfdx jayree:automation:changeset:list -o <value> [--json] [--flags-dir <value>] [--api-version <value>]

FLAGS
  -o, --target-org=<value>   (required) Username or alias of the target org. Not required if the `target-org`
                             configuration variable is already set.
      --api-version=<value>  Override the api version used for api requests made by this command

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.
```

_See code: [src/commands/jayree/automation/changeset/list.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/automation/changeset/list.ts)_

### `sfdx jayree:automation:ltngsync:status`

check the Lightning Sync User Sync Status and reset sync if needed (beta)

```
USAGE
  $ sfdx jayree:automation:ltngsync:status -u <value> -o <value> [--json] [--flags-dir <value>] [--api-version <value>] [-s] [-w
    <value>]

FLAGS
  -o, --officeuser=<value>   (required) 'name' (firstname lastname) of the SF user
  -s, --statusonly           get Lightning Sync status of the SF user, only
  -u, --target-org=<value>   (required) username or alias of the target org
  -w, --wait=<value>         wait time for command to wait for status change in minutes (default: infinitely)
      --api-version=<value>  Override the api version used for api requests made by this command

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:automation:ltngsync:status -o 'Name'
  configSetup: User assigned to active Lightning Sync configuration... Yes
  userContacts/userEvents: Salesforce and Exchange email addresses linked... Linked/Linked
  userContacts/userEvents: Salesforce to Exchange sync status... Initial sync completed/Initial sync completed
  userContacts/userEvents: Exchange to Salesforce sync status... Initial sync completed/Initial sync completed
```

_See code: [src/commands/jayree/automation/ltngsync/status.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/automation/ltngsync/status.ts)_

### `sfdx jayree:packagedescription:create [FILE]`

creates an empty package with the description

```
USAGE
  $ sfdx jayree:packagedescription:create [FILE] (-d <value> -f <value>) [--json] [--flags-dir <value>]

ARGUMENTS
  [FILE]  file to create

FLAGS
  -d, --description=<value>  (required) new description value
  -f, --file=<value>         (required) file to create

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:packagedescription:create --file FILENAME --description 'DESCRIPTION'
```

_See code: [src/commands/jayree/packagedescription/create.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/packagedescription/create.ts)_

### `sfdx jayree:packagedescription:get [FILE]`

get the description within a package

```
USAGE
  $ sfdx jayree:packagedescription:get [FILE] -f <value> [--json] [--flags-dir <value>]

ARGUMENTS
  [FILE]  file to read

FLAGS
  -f, --file=<value>  (required) file to read

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:packagedescription:get --file FILENAME
  Description of Package FILENAME
```

_See code: [src/commands/jayree/packagedescription/get.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/packagedescription/get.ts)_

### `sfdx jayree:packagedescription:remove [FILE]`

remove the description within a package

```
USAGE
  $ sfdx jayree:packagedescription:remove [FILE] -f <value> [--json] [--flags-dir <value>]

ARGUMENTS
  [FILE]  file to read

FLAGS
  -f, --file=<value>  (required) file to read

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:packagedescription:remove --file FILENAME
```

_See code: [src/commands/jayree/packagedescription/remove.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/packagedescription/remove.ts)_

### `sfdx jayree:packagedescription:set [FILE]`

set the description within a package

```
USAGE
  $ sfdx jayree:packagedescription:set [FILE] (-d <value> -f <value>) [--json] [--flags-dir <value>]

ARGUMENTS
  [FILE]  file to read

FLAGS
  -d, --description=<value>  (required) new description value
  -f, --file=<value>         (required) file to read

GLOBAL FLAGS
  --flags-dir=<value>  Import flag values from a directory.
  --json               Format output as json.

EXAMPLES
  $ sfdx jayree:packagedescription:set --file FILENAME --description 'NEW DESCRIPTION'
```

_See code: [src/commands/jayree/packagedescription/set.ts](https://github.com/jayree/sfdx-plugin-legacy/blob/2.0.0/src/commands/jayree/packagedescription/set.ts)_
<!-- commandsstop -->
