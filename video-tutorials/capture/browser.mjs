// Starts a local browser for recording: Chrome, or Edge when Chrome cannot start
// (for example while a Chrome update is waiting for a restart).
import { chromium } from 'playwright-core';

const BROWSERS = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];

export async function launchBrowser(options = {}) {
    let last;
    for (const executablePath of BROWSERS) {
        try {
            return await chromium.launch({ headless: true, ...options, executablePath });
        } catch (error) {
            last = error;
        }
    }
    throw last;
}
