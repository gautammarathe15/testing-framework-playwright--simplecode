import fs from 'node:fs';
import path from 'node:path';

const dataDirectory = path.resolve(process.cwd(), 'test-data');
const dataFile = path.join(dataDirectory, 'latest-created-employee.json');

export function persistLatestCreatedEmployee(identityNumber, environment = '') {
    const resolvedIdentity = String(identityNumber || '').trim();
    if (!resolvedIdentity) return null;

    fs.mkdirSync(dataDirectory, { recursive: true });
    const normalizedEnvironment = String(environment || process.env.CLMS_ENV || '').toLowerCase();
    const record = {
        identityNumber: resolvedIdentity,
        environment: normalizedEnvironment,
        timestamp: new Date().toISOString()
    };
    let data = {};
    try {
        if (fs.existsSync(dataFile)) data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    } catch (error) {
        data = {};
    }
    data[normalizedEnvironment || 'latest'] = record;
    data.latest = record;
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2), 'utf8');
    return record;
}

export function getLatestCreatedEmployee(environment = '') {
    try {
        if (!fs.existsSync(dataFile)) return null;
        const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        const normalizedEnvironment = String(environment || process.env.CLMS_ENV || '').toLowerCase();
        const record = (normalizedEnvironment && data[normalizedEnvironment]) || data.latest;
        if (!record) return null;
        const identityNumber = String(record.identityNumber || '').trim();
        return identityNumber ? { ...record, identityNumber } : null;
    } catch (error) {
        return null;
    }
}

export function getLatestCreatedEmployeeFilePath() {
    return dataFile;
}
