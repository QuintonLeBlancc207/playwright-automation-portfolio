const { except } = require('@playwright/test');
const { error } = require('console');
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

function parse(filenameCSV = 'portfolioTEST.csv', filenameXLSX = 'portfolioTEST.xlsx', sheetName = 'portfolioTEST') {
    let data = [];

    try {
        const csvPath = path.join(__dirname, "../testData", filenameCSV);
        if (fs.existsSync(csvPath)) {
            const file = fs.readFileSync(csvPath, 'utf-8');

            const lines = file.trim().split(/\r?\n/).filter(l => l.trim() !== '');
            if (lines.length === 0) return [];

            const headers = lines.shift().split(',').map(h => h.trim());

            data = lines.map(line => {
                const values = line.split(',').map(v => v.trim());
                const obj = {};
                headers.forEach((h, i) => {
                    obj[h] = values[i] !== undefined ? values[i] : '';
                });
                return obj;
            });

            console.log(`Using CSV file: ${filenameCSV}`);
            return data;
        }
    } catch (err) {
        console.log('CSV PARSE ERROR:', err.message);
    }

    try {
        const xlsxPath = path.join(__dirname, "../testData", filenameXLSX);
        if (fs.existsSync(xlsxPath)) {
            const workbook = XLSX.readFile(xlsxPath);
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) throw new Error(`Sheet "${sheetName}" not found`);

            data = XLSX.utils.sheet_to_json(sheet, { defval: '' });
            
            data = data.map(row =>
                Object.fromEntries(
                    Object.entries(row).map(([k, v]) => [k.trim(), String(v).trim()])
                )
            );

            console.log(`Using XLSX file: ${filenameXLSX}, sheet: ${sheetName}`);
            return data;
        }
    } catch (err) {
        console.log("XLSX PARSE ERROR:", err.message);
    }

    throw new Error("No valid data file found (CSV OR XLSX)");
}

function sumPrice(data) {
    let total = 0;

    for (let i = 0; i < data.length; i++) {
        if (!data[i].items) break;

        const price = parseFloat(data[i].price);
        if (!isNaN(price)) {
            total += price;
        }
    }
    total = total * 1.08;

    return Number(total.toFixed(2));
}


async function login(page){
    const data = parse();
    const row = data[0];

    console.log('Login Process Started!');
    await page.goto(row.website);
    await page.locator('[data-test="username"]').click();
    await page.locator('[data-test="username"]').fill(row.username);
    await page.locator('[data-test="password"]').click();
    await page.locator('[data-test="password"]').fill(row.password);
    await page.locator('[data-test="login-button"]').click();
    console.log('Login Process Completed!');
}

async function buyItems(page){
    const data = parse();
    console.log('Buying Items Process Started!');
    for(let i = 0; i < data.length; i++){
        const item = data[i].items;

        if(!item) break;

        const selector = `[data-test="add-to-cart-sauce-labs-${item}"]`;
        await page.locator(selector).click();
        console.log(`Successfully purchased ${item}`);
    }
}

async function checkout(page){
    const data = parse();
    const row = data[0];
    console.log('Checkout Process Started!');
    const sum = sumPrice(data);

    await page.locator('[data-test="shopping-cart-link"]').click();
    await page.locator('[data-test="checkout"]').click();
    await page.locator('[data-test="firstName"]').click();
    await page.locator('[data-test="firstName"]').fill(row.firstName);
    await page.locator('[data-test="lastName"]').click();
    await page.locator('[data-test="lastName"]').fill(row.lastName);
    await page.locator('[data-test="postalCode"]').click();
    await page.locator('[data-test="postalCode"]').fill(row.postalCode);
    await page.locator('[data-test="continue"]').click();
    const totalTxt = await page.locator('[data-test="total-label"]').innerText();
    const uiTotal = parseFloat(totalTxt.replace('Total: $', ''))
    if(uiTotal === sum){
        console.log('Total price of items matches expected price!')
        await page.locator('[data-test="finish"]').click();
        await page.locator('[data-test="back-to-products"]').click();
        return;
    }
    else{
        console.log(`Total prices of items does not match expected price: Price ${uiTotal} | Expected Price ${sum}`);
        throw new Error('Total mismatch')
    } 
}
module.exports = { parse,login,buyItems, checkout};