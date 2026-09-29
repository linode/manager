import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { fileURLToPath } from "url";

const args = process.argv.slice(2);
const envFlag = args.find((arg) => arg.startsWith("--env="));
const env = envFlag ? envFlag.split("=")[1] : "";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pathToPackage = path.join(__dirname, "../packages/manager/package.json");
const pathToDeployJson = path.join(__dirname, "../packages/manager/build/deploy.json");
const file = fs.readFileSync(pathToPackage, "utf-8");
const pkg = JSON.parse(file);

const gitHash = execSync("git rev-parse --short HEAD", {
  encoding: "utf8",
}).trim();
const currentDate = execSync("date +%Y%m%dT%H%M%S", {
  encoding: "utf8",
}).trim();

// uses a variable that we know exists on jenkins: https://wiki.jenkins.io/display/JENKINS/Git+Plugin
const branch = (process.env.GIT_BRANCH || "").trim();
const isDev = branch === "develop" || branch.startsWith("hotfix/");
const isStage = branch === "staging" || branch.startsWith("release/");
const isProd = branch.startsWith("master");

if (isDev || isStage) {
  console.log(`Publishing branch: ${branch}, version: ${pkg.version}`);
  pkg.version = `${pkg.version.split("-")[0]}-${env}-${currentDate}-${gitHash}`;
  fs.writeFileSync(pathToPackage, JSON.stringify(pkg, null, 2));

  const deployJson = JSON.parse(fs.readFileSync(pathToDeployJson, 'utf-8'));
  deployJson.version = pkg.version;
  fs.writeFileSync(pathToDeployJson, JSON.stringify(deployJson, null, 2) + '\n');

  // Each environment gets its own dist-tag. Sharing one tag across envs means the
  // last publish wins, so a staging-flavoured bundle could be resolved as the
  // develop artifact (and vice versa). This matters on release/* branches, where
  // Jenkins runs "Build develop" (--env=develop) followed by "Build staging"
  // (--env=staging) in the same pipeline: without distinct tags, the staging
  // publish would silently overwrite the tag the develop publish just set.
  // `develop` keeps the historical `snapshot` tag so existing consumers of
  // `@snapshot` are unaffected.
  const distTag = env === "develop" ? "snapshot" : env;

  execSync(`pnpm publish --no-git-checks --tag ${distTag}`, {
    cwd: path.join(__dirname, "../packages/manager"),
    stdio: "inherit",
  });
} else if (isProd) {
  console.log(`Publishing branch: ${branch}, version: ${pkg.version}`);
  execSync("pnpm publish --no-git-checks", {
    cwd: path.join(__dirname, "../packages/manager"),
    stdio: "inherit",
  });
} else {
  console.log("On branch:", branch, ", skipping publish");
}
