import * as fs from "fs";
import { GLOBAL_CONF_PATH } from "./constants.ts";
import axios from "axios";
import {dirname, join, relative} from "path";
import ignore from 'ignore';
import type { Ignore } from 'ignore';


export function isObject(obj: any) {
    return obj != null && obj.constructor.name === "Object"
}

export function isEmptyObject(obj: any) {
    return obj && obj.constructor === Object && Object.keys(obj).length === 0;
}

export function read_config_file(): { users: Record<string, { token: string }>; [key: string]: any } {
    let config_json: { users: Record<string, { token: string }>; [key: string]: any } = {
        users: {},
    };
    try {
        config_json = JSON.parse(fs.readFileSync(GLOBAL_CONF_PATH).toString('utf-8')) || {};
    } catch {
    }

    return config_json
}



export async function get_all_services(filter = {}, axiosConfig: any) {
    let all_services: any = [];
    try {
        let url_filter = "";
        Object.keys(filter).forEach((item, index) => {
            let key = item;
            // @ts-ignore
            let value = filter[item];
            if (index == 0) {
                url_filter += `?${key}=${value}`
            } else {
                url_filter += `&${key}=${value}`
            }
        });

        const { data } = await axios.get("product/my-products/" + url_filter, axiosConfig);
        data.data.forEach(function (item: object) {
            // @ts-ignore
            if (item.product_type == 'PAAS') {
                // @ts-ignore
                all_services.push({ "value": item.id, "name": `${item.project_name} (${item.product_details.name}-${item.domain_assignments[0].domain_name})` })
            }
        });

    } catch (e: any) {
        console.log(e.response.data)
    }

    return all_services
}

export const loadIgnoreFile = (ignoreInstance: Ignore, ignoreFilePath: string, projectPath: string) => {
  const patterns: string[] = trimLines(
    fs.readFileSync(ignoreFilePath).toString().split('\n')
  )

  const relativeToProjectPath = patterns.map((pattern: string) => {
    const dir = dirname(ignoreFilePath)
    if (pattern.startsWith('!')) {
      const absolutePrefix = pattern.substr(1).startsWith('/') ? '/' : ''
      return '!' + absolutePrefix + relative(projectPath, join(dir, pattern.substr(1)))
    }
    const absolutePrefix = pattern.startsWith('/') ? '/' : ''
    return absolutePrefix + relative(projectPath, join(dir, pattern))
  })

  const linuxify = relativeToProjectPath.map(p => p.replace(/\\/g, '/'))

  ignoreInstance.add(linuxify)
}

export function addIgnorePatterns(ignoreInstance: Ignore, projectPath: string, dir: string) {
  const vayuignorePath = join(projectPath, dir, '.vayuignore')
  const dockerignorePath = join(projectPath, dir, '.dockerignore')
  const gitignorePath = join(projectPath, dir, '.gitignore')

  if (fs.existsSync(vayuignorePath)) {
    loadIgnoreFile(ignoreInstance, vayuignorePath, projectPath)
  }
  if (fs.existsSync(dockerignorePath)) {
    loadIgnoreFile(ignoreInstance, dockerignorePath, projectPath)
  }
  if (fs.existsSync(gitignorePath)) {
    loadIgnoreFile(ignoreInstance, gitignorePath, projectPath)
  }
}


export function trimLines(lines: string[]): string[] {
  return lines.reduce((prev, line) => {
    if (!line.trim() || line.startsWith('#')) {
      return prev
    }
    return [...prev, line]
  }, [] as string[])
}
