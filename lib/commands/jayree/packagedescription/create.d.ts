import { SfCommand } from '@salesforce/sf-plugins-core';
import { AnyJson } from '@salesforce/ts-types';
export default class CreatePackageDescription extends SfCommand<AnyJson> {
    static readonly summary: string;
    static readonly examples: string[];
    static readonly args: {
        file: import("@oclif/core/interfaces").Arg<string, Record<string, unknown>>;
    };
    static readonly flags: {
        loglevel: import("@oclif/core/interfaces").OptionFlag<string, import("@oclif/core/interfaces").CustomOptions>;
        file: import("@oclif/core/interfaces").OptionFlag<string, import("@oclif/core/interfaces").CustomOptions>;
        description: import("@oclif/core/interfaces").OptionFlag<string, import("@oclif/core/interfaces").CustomOptions>;
    };
    run(): Promise<AnyJson>;
}
