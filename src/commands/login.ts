import { Flags } from '@oclif/core'
import inquirer from 'inquirer'
import axios from "axios";
import Command from "../base.ts"
import {isObject} from "../helper.ts"
import ora from 'ora';
import chalk from "chalk";



export default class Login extends Command {
  // static override args = {
  //   file: Args.string({description: 'file to read'}),
  // }
  static override description = 'describe the command here'
  static override examples = [
    '<%= config.bin %> <%= command.id %>',
  ]
  static override flags = {
    // flag with no value (-n, --username=VALUE)
    username: Flags.string({ char: 'n', description: 'enter username or phonenumber' }),
    // flag with a value (-p, --password=VALUE)
    password: Flags.string({ char: 'p', description: 'enter password' }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Login)
    const body: any = { username: flags.username, password: flags.password };
    const config_json = await this.read_config();

    if (isObject(config_json.users) && Object.keys(config_json.users).length > 0) {
      this.log(`${chalk.yellow('[Info]')} You are already logged in. Run \`vayu logout\` before logging in again.`);
      return;
    }

    await this.init_run();
    if (!flags.username) {
      let { username } = await inquirer.prompt({
        type: 'input',
        message: 'Enter your username:',
        name: 'username',
        validate(input) {
          if (input.length === 0) {
            return false
          }
          return true
        }
      });
      body.username = username
    }
    if (!flags.password) {
      let { password } = await inquirer.prompt({
        type: 'password',
        name: 'password',
        message: 'Enter your password:',
        validate(input) {
          if (input.length === 0) {
            return false
          }
          return true
        }
      });
      body.password = password
    }

    // this.log(this.axiosConfig)
    const spinner = ora('loading...').start();
    spinner.color = 'magenta';
    let data: any;
    try {
      ({ data } = await axios.post("account/login/", body, this.axiosConfig));
    } catch (error) {
      const requestError = axios.isAxiosError(error);
      const status = requestError ? error.response?.status : undefined;
      const message = status === 400 || status === 401 || status === 403
        ? 'Invalid username or password.'
        : requestError && error.response
          ? this.getApiMessage(error.response.data) || 'Login failed. Check your username and password.'
          : requestError
            ? 'Could not connect to the login service. Check your internet connection and try again.'
            : 'Login failed unexpectedly.';

      this.fail(message);
      return;
    } finally {
      spinner.stop();
    }

    if (!data?.success) {
      const message = this.getApiMessage(data) || 'Login failed. Check your username and password.';
      this.fail(message);
      return;
    }
    if (!data.data?.email || !data.data?.access) {
      this.fail('The server returned an invalid login response.');
      return;
    }

    if (!isObject(config_json.users)) {
      config_json.users = {};
    }
    config_json.users[data.data.email] = { token: data.data.access };
    this.write_config(config_json);
    this.log(`${chalk.green('[Success]')} you are logged in successfully.`);
    // this.log('this is config json',config_json)
    // const name = flags.name ?? 'world'
    // this.log(`hello ${username} from paasar-cli`)
    // this.log(`hello password ${password} from paasar-cli`)
    // if (flags.force) {
    //   this.log(`this is a force flag!`);
    // }
    // if (args.file && flags.force) {
    //   this.log(`you input --force and --file: ${args.file}`)
    // }
  }

  private getApiMessage(data: unknown): string | undefined {
    if (!data || typeof data !== 'object') return undefined;

    const response = data as Record<string, unknown>;
    for (const key of ['detail', 'message', 'error']) {
      const value = response[key];
      if (typeof value === 'string' && value.trim()) return value;
    }

    const errors = response.non_field_errors;
    if (Array.isArray(errors) && errors.every((value) => typeof value === 'string')) {
      return errors.join(' ');
    }

    return undefined;
  }

  private fail(message: string): void {
    this.log(`${chalk.red('[Error]')} ${message}`);
    process.exitCode = 1;
  }
}
