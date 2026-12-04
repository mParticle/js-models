#!/usr/bin/env node
'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const usage =
    'Usage: npm run pub -- <package-dir>=<major|minor|patch|premajor|preminor|prepatch|prerelease|x.y.z> ... [--dist-tag <tag>]\n' +
    'Example: npm run pub -- packages/events=patch packages/data-planning=patch';
const dependencyFields = [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
];

function run(cmd, args) {
    execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
}

function read(cmd, args) {
    return execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim();
}

function fail(message) {
    console.error(message);
    process.exit(1);
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 4) + '\n');
}

function tagExists(tag) {
    try {
        read('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`]);
        return true;
    } catch {
        return false;
    }
}

const packages = readJson(path.join(root, 'package.json')).workspaces.map(
    (dir) => {
        const file = path.join(root, dir, 'package.json');
        return { dir, file, manifest: readJson(file) };
    }
);

function printChanged() {
    console.log('Packages and changes since their last release tag:');
    for (const { dir, manifest } of packages) {
        const tag = `${manifest.name}@${manifest.version}`;
        let state = 'no release tag';
        if (tagExists(tag)) {
            const diff = read('git', [
                'diff',
                '--stat',
                tag,
                'HEAD',
                '--',
                dir,
            ]);
            state = diff ? 'changed' : 'unchanged';
        }
        console.log(`  ${dir} (${tag}): ${state}`);
    }
}

const args = process.argv.slice(2);
let distTag;
const bumps = new Map();
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dist-tag') {
        distTag = args[++i];
        if (!distTag) fail(usage);
        continue;
    }
    const [dir, bump] = args[i].split('=');
    const pkg = packages.find((p) => p.dir === dir.replace(/\/$/, ''));
    if (!pkg || !bump) fail(`Unknown argument "${args[i]}".\n${usage}`);
    bumps.set(pkg, bump);
}

if (bumps.size === 0) {
    printChanged();
    fail(`\n${usage}`);
}

const releasedNames = new Set([...bumps.keys()].map((p) => p.manifest.name));
const updatableRange = /^([\^~]?)\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
for (const { dir, manifest } of packages) {
    for (const field of dependencyFields) {
        for (const [dep, range] of Object.entries(manifest[field] || {})) {
            if (!releasedNames.has(dep)) continue;
            if (!releasedNames.has(manifest.name)) {
                fail(
                    `${dir} depends on ${dep}, which is being released. Release ${dir} as well.`
                );
            }
            if (!updatableRange.test(range)) {
                fail(
                    `${dir} depends on ${dep} with range "${range}". Change it to ^x.y.z, ~x.y.z or x.y.z first.`
                );
            }
        }
    }
}

const gitRoot = fs.realpathSync(read('git', ['rev-parse', '--show-toplevel']));
const origin = read('git', ['remote', 'get-url', 'origin']);
if (
    gitRoot !== fs.realpathSync(root) ||
    !/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)mparticle\/js-models(\.git)?\/?$/i.test(
        origin
    )
) {
    fail(
        'Run this from a clone of the public mParticle/js-models repository, with origin pointing at it.'
    );
}

if (read('git', ['status', '--porcelain'])) {
    fail(
        'The working tree has uncommitted changes. Commit or remove them first.'
    );
}
const branch = read('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
run('git', ['fetch', 'origin', branch]);
if (read('git', ['rev-list', '--count', `HEAD..origin/${branch}`]) !== '0') {
    fail(`${branch} is behind origin/${branch}. Pull first.`);
}
run('npm', ['whoami']);

for (const [pkg, bump] of bumps) {
    run('npm', [
        'version',
        bump,
        '--no-git-tag-version',
        '--no-workspaces-update',
        '--workspace',
        pkg.dir,
    ]);
    pkg.manifest = readJson(pkg.file);
}

const versions = new Map(
    [...bumps.keys()].map((p) => [p.manifest.name, p.manifest.version])
);
for (const pkg of bumps.keys()) {
    let changed = false;
    for (const field of dependencyFields) {
        const deps = pkg.manifest[field] || {};
        for (const dep of Object.keys(deps)) {
            if (versions.has(dep)) {
                deps[dep] =
                    updatableRange.exec(deps[dep])[1] + versions.get(dep);
                changed = true;
            }
        }
    }
    if (changed) writeJson(pkg.file, pkg.manifest);
}

run('npm', ['install', '--package-lock-only', '--ignore-scripts']);

const released = packages.filter((p) => bumps.has(p));
const tags = released.map((p) => `${p.manifest.name}@${p.manifest.version}`);
run('git', ['add', 'package-lock.json', ...released.map((p) => p.file)]);
run('git', [
    'commit',
    '-m',
    `Publish\n\n${tags.map((tag) => ` - ${tag}`).join('\n')}`,
]);
for (const tag of tags) {
    run('git', ['tag', '-a', tag, '-m', tag]);
}
run('git', [
    'push',
    '--follow-tags',
    '--no-verify',
    '--atomic',
    'origin',
    branch,
]);

for (const pkg of released) {
    const publishArgs = ['publish', '--workspace', pkg.dir];
    if (distTag) publishArgs.push('--tag', distTag);
    run('npm', publishArgs);
}
