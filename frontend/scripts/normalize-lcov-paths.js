import fs from 'node:fs';
import path from 'node:path';

const reportPath = path.resolve('coverage/lcov.info');
const report = fs.readFileSync(reportPath, 'utf8');
const normalizedReport = report.replace(/^SF:(?!\/)(.+)$/gm, 'SF:frontend/$1');

fs.writeFileSync(reportPath, normalizedReport);
