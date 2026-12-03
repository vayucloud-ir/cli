import {Command} from '@oclif/core'
import inquirer from 'inquirer'

import ora from 'ora';

export default class World extends Command {
  static args = {}
  static description = 'Say hello world'
  static examples = [
    `<%= config.bin %> <%= command.id %>
hello world! (./src/commands/hello/world.ts)
`,
  ]
  static flags = {}

  async run(): Promise<void> {
    const { args } = await this.parse(World)
    this.log('hello world! (./src/commands/hello/world.ts)')
      const { project } = await inquirer.prompt({
      name: 'project',
      type: 'List',
      message: 'Please select an app:',
      default:'iran',
      choices: ['iran','german']
    });
    
    const spinner = ora('Loading unicorns').start();
    spinner.color = 'magenta';

    setTimeout(() => {
      spinner.color = 'red';
    }, 2000);
  }
}
