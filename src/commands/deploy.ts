import { Args, Flags } from '@oclif/core'
import Command from "../base.ts"
import { isEmptyObject, addIgnorePatterns } from "../helper.ts";
import axios from "axios";
import chalk from "chalk";
import inquirer from 'inquirer'
import FormData from "form-data";
import ignore from "ignore";
import { dirname } from "path";
import * as path from "path";
import * as os from "os";
import * as tar from 'tar'
// @ts-ignore
import archiver from 'archiver';
// @ts-ignore
import fs from 'fs-extra';
// @ts-ignore
import ProgressBar from 'progress'


const MAX_SOURCE_SIZE = 100 * 1024 * 1024; // 100 MB

export default class Deploy extends Command {
  static override args = {
    file: Args.string({ description: 'file to read' }),
  }
  static override description = 'describe the command here'
  static override examples = [
    '<%= config.bin %> <%= command.id %>',
  ]
  static override flags = {
    // flag with a value (-p, --path=VALUE)
     path: Flags.string({
      char: "p",
      description: "project path in your computer",
    }),

    name: Flags.string({
      char: "n",
      description: "project name",
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Deploy)

    await this.init_run();
    const config_json = await this.read_config();
    let selected_service = flags.name;
    let project_path = flags.path ? flags.path : process.cwd();
    let vayu_file = { service: "" };

    this.log('this is project path',project_path)
    if (isEmptyObject(config_json.users)) {
      this.log(`${chalk.red("[Error]")} first you should login!`);
      return;
    }
    if (selected_service){
      console.log("this is service that selected:",selected_service);
    }
    
    if (!selected_service) {
      let all_services: any = await this.get_services({
        has_deploy: "true",
        status: "on",
      });
      console.log(all_services);
      
      if (all_services.length > 0) {
        let { service } = await inquirer.prompt({
          type: "rawlist",
          message: "Please select a service:",
          name: "service",
          choices: all_services,
        });
        selected_service = service;
        this.log('this is selected project',selected_service);
      } else {
        this.log("first you should create service");
        return;
      }
    }

    let archive_path = await this.prepare_archive(project_path);

    let upload_response: any = await this.upload(
      archive_path,
      selected_service,
      this,
      vayu_file
    );
    if (upload_response.success) {
      this.log(chalk.green(upload_response.message));
    } else {
      this.log(chalk.red("[Error] " + upload_response.message));
    }

    // build
    const body: any = { product_assignment_id: selected_service };
    // this.log('axios',this.axiosConfig)
    try {
      const { data } = await axios.post("product/build/?product_assignment_id=" + selected_service, body, this.axiosConfig);
      if(data.success){
        this.log(chalk.green("[Success] " + 'building project successfully started.'));
      }else{
        this.log(chalk.red("[Error] " + 'there is a problem with building project.'));
      }
    } catch (error) {
      // @ts-ignore
    //  this.log('there is a problem in build',error.response);
     this.log('there is a problem in build');
    } finally {
      
    }

    // const name = flags.name ?? 'world'
    // this.log(`hello ${name} from D:\\myProject\\paasar_cli\\paasar-cli\\src\\commands\\deploy.ts`)
    // if (args.file && flags.force) {
    //   this.log(`you input --force and --file: ${args.file}`)
    // }
  }

 
async prepare_archive(project_path: any) {
  const defaultIgnores: string[] = [
    ".npm", ".git", ".idea", ".DS_Store", ".vscode",
    "__pycache__", ".next", ".nuxt", "*.*~",
    "node_modules", "bower_components", "venv",
    "vendor", "*.log",
  ];

  const tmpDir = path.join(os.tmpdir(), "vayucloud-cli");
  const archivePath = path.join(tmpDir, `${Date.now()}.zip`);
  fs.ensureDirSync(tmpDir);

  const output = fs.createWriteStream(archivePath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  const ignoreInstance = ignore({ ignorecase: false }).add(defaultIgnores);
  const files: string[] = [];

  const collectFiles = (directory: string) => {
    const relativeDirectory = path.relative(project_path, directory) || '.';
    addIgnorePatterns(ignoreInstance, project_path, relativeDirectory);

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      const relativePath = path.relative(project_path, fullPath).replace(/\\/g, '/');

      if (ignoreInstance.ignores(relativePath)) {
        continue;
      }

      if (entry.isDirectory()) {
        collectFiles(fullPath);
      } else if (entry.isFile()) {
        files.push(relativePath);
      }
    }
  };

  collectFiles(project_path);

  return new Promise((resolve, reject) => {
    output.on('close', () => {
      console.log('ZIP created: ' + archive.pointer() + ' total bytes');
      resolve(archivePath);
    });

    archive.on('error', (err: Error) => reject(err));
    archive.pipe(output);

    files.forEach((relativePath) => {
      const fullPath = path.join(project_path, relativePath);
      archive.file(fullPath, { name: relativePath });
    });

    archive.finalize();
  });
}





  async upload(
    archive_path: any,
    selected_service: any,
    cli: any,
    vayu_file: any
  ) {
    let upload_response = {
      success: false,
      message: "some problem",
    };
    const body = new FormData();
    // @ts-ignore
    body.append("file", fs.createReadStream(archive_path));
    // body.append("options", JSON.stringify(vayu_file));
    // this.log('this is selected service',selected_service)
    body.append("product_assignment_id", selected_service);
    const { size: sourceSize } = fs.statSync(archive_path);
    if (sourceSize > MAX_SOURCE_SIZE) {
      upload_response.message = "Source is too large. (max: 100MB)";
      return upload_response;
    }
    const bar = new ProgressBar("Uploading [:bar] :percent :etas", {
      total: sourceSize,
      width: 20,
      complete: "=",
      incomplete: "",
      clear: true,
    });

    try {
      // @ts-ignore
      const response = await this.got
        .post(`product/upload/`, { body })
        // @ts-ignore
        .on("uploadProgress", (progress) => {
          bar.tick(progress.transferred - bar.curr);
        })
        .json<{ success: string }>();
      if (response.success) {
        upload_response.success = true;
        upload_response.message = "Deployment finished successfully.";
      } else {
        // if (process.env.PAASAR_DEBUG == "true") {
        //   this.log(response);
        // }
      }
      return upload_response;
    } catch (error) {
      // if (process.env.PAASAR_DEBUG == "true") {
      //   // this.log(error);
      // }
      upload_response.success = false;
      // @ts-ignore
      upload_response.message = `Deployment failed: ${error.message}`;
      return upload_response;
    } finally {
      // cleanup
      fs.unlink(archive_path).catch(() => { });
    }
  }
}
