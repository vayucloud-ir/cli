import Command from '../base.ts'
import chalk from 'chalk'
import { isObject } from '../helper.ts'

export default class Logout extends Command {
  static override description = 'Log out of VayuCloud on this computer'
  static override examples = ['<%= config.bin %> logout']

  public async run(): Promise<void> {
    await this.parse(Logout)
    const config = await this.read_config()

    if (!isObject(config.users) || Object.keys(config.users).length === 0) {
      this.log(`${chalk.yellow('[Info]')} You are not logged in.`)
      return
    }

    config.users = {}
    this.write_config(config)
    this.log(`${chalk.green('[Success]')} you have been logged out.`)
  }
}
