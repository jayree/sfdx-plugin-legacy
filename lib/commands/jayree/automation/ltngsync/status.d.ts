import { SfCommand } from '@salesforce/sf-plugins-core';
import { AnyJson } from '@salesforce/ts-types';
import { Interfaces } from '@oclif/core';
export default class LtngSyncStatus extends SfCommand<AnyJson> {
    static readonly summary: string;
    static readonly examples: string[];
    static readonly flags: {
        'target-org': Interfaces.OptionFlag<import("@salesforce/core").Org, Interfaces.CustomOptions>;
        'api-version': Interfaces.OptionFlag<string, Interfaces.CustomOptions>;
        loglevel: Interfaces.OptionFlag<string, Interfaces.CustomOptions>;
        officeuser: Interfaces.OptionFlag<string, Interfaces.CustomOptions>;
        statusonly: Interfaces.BooleanFlag<boolean>;
        wait: Interfaces.OptionFlag<number, Interfaces.CustomOptions>;
    };
    private flags;
    run(): Promise<AnyJson>;
    private checkUserSetup;
    private checkUserReset;
    private checkContactsEvents;
    private login;
    private resetuser;
    private gettables;
    private checkstatus;
}
