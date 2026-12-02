import fs from 'node:fs';

const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const policy = packageJson.allowScripts;

if (!policy || typeof policy !== 'object' || Array.isArray(policy)) {
  throw new Error('package.json must declare an explicit allowScripts object.');
}

const installScripts = Object.entries(lock.packages || {})
  .filter(([, entry]) => entry?.hasInstallScript === true)
  .map(([lockPath, entry]) => {
    const packageName = lockPath.split('node_modules/').pop();
    return {
      lockPath,
      packageName,
      version: entry.version,
      policyKey: packageName + '@' + entry.version,
    };
  });

const missing = installScripts.filter(({ policyKey }) =>
  !Object.hasOwn(policy, policyKey)
);
const unexpectedApprovals = installScripts.filter(({ policyKey }) =>
  policy[policyKey] !== false
);

if (missing.length || unexpectedApprovals.length) {
  const lines = [];
  if (missing.length) {
    lines.push('Install scripts without an explicit decision:');
    for (const item of missing) lines.push('  - ' + item.policyKey + ' (' + item.lockPath + ')');
  }
  if (unexpectedApprovals.length) {
    lines.push('Install scripts unexpectedly allowed; review and update this validator:');
    for (const item of unexpectedApprovals) lines.push('  - ' + item.policyKey + ' (' + item.lockPath + ')');
  }
  throw new Error(lines.join('\n'));
}

const lockIdentities = new Set(
  Object.entries(lock.packages || {}).map(([lockPath, entry]) => {
    const packageName = lockPath.split('node_modules/').pop();
    return packageName + '@' + entry.version;
  })
);
const unused = Object.keys(policy).filter((key) => !lockIdentities.has(key));
if (unused.length) {
  throw new Error('Stale allowScripts entries not present in package-lock.json: ' + unused.join(', '));
}

console.log(
  'npm install-script policy validated: ' +
  installScripts.length +
  ' pinned packages are explicitly denied on the Vercel build.'
);
