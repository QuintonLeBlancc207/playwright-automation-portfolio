const { test, expect } = require('@playwright/test');
const {login, buyItems, checkout} = require('../portfolioLIBRARY/portfolioLIB');

test('portfolio test', async ({page}) => {
    await login(page);
    await buyItems(page);
    await checkout(page);
})

