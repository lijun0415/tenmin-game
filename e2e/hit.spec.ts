import { test as base, expect, type Page } from '@playwright/test';

declare global { interface Window { __hit?: any } }

/** 每個測試結束時都檢查：主控台不能有錯誤或警告 */
const test = base.extend<{ quiet: string[] }>({
  quiet: [async ({ page }, use) => {
    const bad: string[] = [];
    page.on('console', (m) => { if (/warning|error/.test(m.type()) && !/GL Driver Message/.test(m.text())) bad.push(m.text()); });
    page.on('pageerror', (e) => bad.push(e.message));
    await use(bad);
    expect(bad).toEqual([]);
  }, { auto: true }],
});

const card = (page: Page) => page.getByRole('button', { name: /^打小人/ });
const best = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('tenmin') ?? '{}'));
async function begin(page: Page, word?: string) {
  await page.goto('/'); await card(page).click();
  if (word !== undefined) await page.getByLabel('今天想打掉什麼？').fill(word);
  await page.getByRole('button', { name: '開始打' }).click();
  await expect(page.getByRole('button', { name: '暫停' })).toBeVisible();
  await expect(page.locator('.detail')).toHaveCount(0);
}
const playing = (page: Page) => page.waitForFunction(() => window.__hit?.scene.state.phase === 'play');
const hits = (page: Page) => page.evaluate(() => window.__hit.scene.state.hits as number);
/** 小人胸口在畫面上的位置 */
const chest = (page: Page) => page.evaluate(() => { const { scene, stage } = window.__hit; return { x: innerWidth / 2 + scene.where.x * stage.scale, y: (scene.where.y - 110) * stage.scale }; });
/** 以每格 1/60 秒快轉到結束，途中由機器人從觸控入口出手 */
const fastForward = (page: Page) => page.evaluate(() => {
  const { scene, stage } = window.__hit; stage.stop(); let n = 0;
  // 快轉時不需要真的畫出每一格
  const r = stage.app.renderer; r.render = () => 0;
  while (scene.state.phase !== 'done' && n < 20000) {
    if (n % 11 === 0 && !scene.state.noble) scene.pointer(scene.where.x + (n % 2 ? 14 : -14), scene.where.y - 180);
    scene.frame(1 / 60); n++;
  }
  delete r.render;
  return n / 60;
});

test('兩下開始，打完一局，成績留得住', async ({ page }, info) => {
  await page.goto('/'); await page.screenshot({ path: info.outputPath('1-首頁.png') });
  await card(page).click(); await page.waitForTimeout(700); await page.screenshot({ path: info.outputPath('2-玩法.png') });
  await page.getByRole('button', { name: '開始打' }).click();
  await playing(page); await expect(page.locator('.detail')).toHaveCount(0); await page.screenshot({ path: info.outputPath('3-開打.png') });
  const seconds = await fastForward(page);
  expect(seconds).toBeGreaterThan(180); expect(seconds).toBeLessThan(300);
  await expect(page.getByRole('region', { name: '結算' })).toBeVisible();
  await expect(page.getByRole('img', { name: '新紀錄' })).toBeVisible();
  await page.waitForTimeout(1800); await page.screenshot({ path: info.outputPath('4-結算.png') });
  const saved = await best(page); expect(saved.saved).toBeNull();
  const score: number = saved.games.hit.best; expect(score).toBeGreaterThan(1000); expect(saved.games.hit.plays).toBe(1);
  await expect(page.getByRole('heading', { name: `${score.toLocaleString('en-US')} 分` })).toBeVisible();
  await page.getByRole('button', { name: '換一款' }).click();
  await expect(card(page)).toContainText(`最佳 ${score.toLocaleString('en-US')} 分`);
  await page.reload(); await expect(card(page)).toContainText(`最佳 ${score.toLocaleString('en-US')} 分`);
});

test('再玩一次會從頭開始，分數較低不蓋掉最佳', async ({ page }) => {
  await begin(page); await playing(page); await fastForward(page);
  await expect(page.getByRole('region', { name: '結算' })).toBeVisible(); const first = (await best(page)).games.hit.best;
  await page.getByRole('button', { name: '再玩一次' }).click(); await page.waitForFunction(() => window.__hit?.scene.state.phase === 'intro');
  expect(await page.evaluate(() => window.__hit.scene.state.score)).toBe(0); await playing(page);
  await page.evaluate(() => { const { scene, stage } = window.__hit; stage.stop(); while (scene.state.phase !== 'done') scene.frame(1 / 60); });
  await expect(page.getByText(/還差/)).toBeVisible();
  const now = (await best(page)).games.hit; expect(now.best).toBe(first); expect(now.plays).toBe(2);
});

test('真的用手指或滑鼠打：會得分，畫面不縮放不捲動', async ({ page }, info) => {
  await begin(page); await playing(page);
  for (let i = 0; i < 10; i++) { const at = await chest(page); if (info.project.name === '手機') await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y); await page.waitForTimeout(80); }
  expect(await hits(page)).toBeGreaterThanOrEqual(7);
  expect(await page.evaluate(() => [visualViewport!.scale, scrollY, document.documentElement.scrollHeight - innerHeight])).toEqual([1, 0, 0]);
});

test('鍵盤也能玩完整流程', async ({ page }) => {
  await page.goto('/'); await card(page).focus(); await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '開始打' }).focus(); await page.keyboard.press('Enter'); await playing(page);
  for (let i = 0; i < 6; i++) { const lane = await page.evaluate(() => window.__hit.scene.where.lane as number); await page.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowRight'][lane]!); await page.waitForTimeout(110); }
  expect(await hits(page)).toBeGreaterThanOrEqual(4);
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog', { name: '暫停中' })).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog', { name: '暫停中' })).toHaveCount(0);
});

test('切到背景會暫停，重新整理後接著玩', async ({ page }) => {
  await begin(page, '塞車'); await playing(page); const at = await chest(page); await page.mouse.click(at.x, at.y); await page.waitForTimeout(200);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByRole('dialog', { name: '暫停中' })).toBeVisible();
  const before = await page.evaluate(() => ({ left: window.__hit.scene.state.phaseLeft, score: window.__hit.scene.state.score }));
  await page.waitForTimeout(700); expect(await page.evaluate(() => window.__hit.scene.state.phaseLeft)).toBe(before.left);
  await page.reload(); await expect(page.getByText('打小人玩到一半')).toBeVisible();
  await page.getByRole('button', { name: '繼續' }).click(); await page.waitForFunction(() => window.__hit);
  const after = await page.evaluate(() => ({ left: window.__hit.scene.state.phaseLeft, score: window.__hit.scene.state.score }));
  expect(after.score).toBe(before.score); expect(Math.abs(after.left - before.left)).toBeLessThan(1.5);
});

test('遊戲載入到一半按返回，不留下畫面', async ({ page }) => {
  await page.goto('/'); await card(page).click(); await page.getByRole('button', { name: '開始打' }).click(); await page.goBack();
  await expect(card(page)).toBeEnabled(); await page.waitForTimeout(1500);
  await expect(page.locator('canvas')).toHaveCount(0); await expect(page.locator('.detail, .play')).toHaveCount(0);
});

test('載入失敗時可以重試', async ({ page, quiet }) => {
  await page.route(/assets\/game-.*\.js/, (r) => r.abort()); await page.goto('/'); await card(page).click(); await page.getByRole('button', { name: '開始打' }).click();
  await expect(page.getByText('遊戲沒有載入成功')).toBeVisible(); await page.getByRole('button', { name: '回首頁' }).click(); await expect(card(page)).toBeEnabled();
  quiet.length = 0;
});

for (const [name, junk] of [['亂碼', '{{{'], ['型別錯誤', '{"v":1,"games":{"hit":{"best":"x"}},"saved":{"game":"hit","answer":"","label":"","state":{"phase":"play"}},"settings":7}'], ['未來版本', '{"v":99,"games":[]}']] as const) {
  test(`紀錄損壞也能玩：${name}`, async ({ page }) => {
    await page.addInitScript((v) => { if (!sessionStorage.ok) { sessionStorage.ok = '1'; localStorage.setItem('tenmin', v); } }, junk);
    await begin(page); await playing(page);
  });
}
test('瀏覽器禁用儲存空間也能玩', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
  await begin(page); await playing(page);
});

for (const [word, headline] of [['', '小人被你打跑了'], ['😤😤', '「😤😤」被你打跑了'], ['龘靐', '「龘靐」被你打跑了'], ['超過四個字會截斷', '「超過四個」被你打跑了'], ['<b>x', '「<b>x」被你打跑了']] as const) {
  test(`符紙上寫「${word || '空白'}」`, async ({ page }, info) => {
    await begin(page, word); await playing(page); await page.screenshot({ path: info.outputPath('小人.png') }); await fastForward(page);
    await expect(page.locator('.result .top p')).toHaveText(headline);
  });
}

/** 上下兩色的測試圖：上半藍、下半綠 */
const sample = (page: Page, w = 300, h = 500, type = 'image/png') => page.evaluate(([w, h, type]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = '#2060ff'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#20c040'; g.fillRect(0, h / 2, w, h / 2); return c.toDataURL(type).split(',')[1]!;
}, [w, h, type] as const).then((b) => Buffer.from(b, 'base64'));
const upload = async (page: Page, buffer: Buffer, name = 'me.png', mimeType = 'image/png') => page.locator('.pickfile input').setInputFiles({ name, mimeType, buffer });
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('tenmin:photo:hit'));

test('上傳圖片當小人的臉：裁切、開打、重開後還在，也能換回來', async ({ page }, info) => {
  await page.goto('/'); const picture = await sample(page); await card(page).click(); await upload(page, picture);
  const crop = page.getByRole('dialog', { name: '對準臉' }); await expect(crop).toBeVisible();
  const cv = crop.getByRole('img'), box = (await cv.boundingBox())!; await page.mouse.move(box.x + 100, box.y + 100); await page.mouse.down(); await page.mouse.move(box.x + 100, box.y - 200, { steps: 5 }); await page.mouse.up();
  await crop.getByRole('slider').fill('1.5'); await page.screenshot({ path: info.outputPath('裁切.png') }); await crop.getByRole('button', { name: '用這張' }).click();
  await expect(page.getByAltText('你上傳的圖片')).toBeVisible(); expect((await stored(page))!.length).toBeLessThan(200_000);
  // 往上拖到底：裁到的應該是下半的綠色
  expect(await page.evaluate(async () => { const i = new Image(); i.src = localStorage.getItem('tenmin:photo:hit')!; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const d = g.getImageData(180, 300, 1, 1).data; return [i.width, i.height, d[1]! > d[2]!]; })).toEqual([360, 360, true]);
  await page.screenshot({ path: info.outputPath('換臉.png') }); await page.getByRole('button', { name: '開始打' }).click(); await playing(page); await expect(page.locator('.detail')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('換臉開打.png') }); expect(await page.evaluate(() => window.__hit.scene.tex.hasPhoto)).toBe(true);
  await page.reload(); await page.goto('/'); await card(page).click(); await expect(page.getByAltText('你上傳的圖片')).toBeVisible();
  await page.getByRole('button', { name: '用原本的' }).click(); await expect(page.getByAltText('你上傳的圖片')).toHaveCount(0); expect(await stored(page)).toBeNull();
  await page.getByRole('button', { name: '開始打' }).click(); await playing(page); expect(await page.evaluate(() => window.__hit.scene.tex.hasPhoto)).toBe(false);
});
test('不是圖片的檔案會說明原因，不影響開打', async ({ page }) => {
  await page.goto('/'); await card(page).click(); await upload(page, Buffer.from('hello'), 'a.jpg', 'image/jpeg');
  await expect(page.getByText('這張圖讀不出來')).toBeVisible(); await expect(page.getByRole('dialog', { name: '對準臉' })).toHaveCount(0);
  await page.getByRole('button', { name: '開始打' }).click(); await playing(page);
});
test('存下的圖片壞掉時改用原本的小人', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tenmin:photo:hit', 'data:image/jpeg;base64,AAAA')); await begin(page); await playing(page);
  expect(await page.evaluate(() => window.__hit.scene.tex.hasPhoto)).toBe(false);
});
test('清除紀錄時，上傳的圖片也一起刪除', async ({ page }) => {
  await page.goto('/'); const picture = await sample(page, 80, 60, 'image/jpeg'); await card(page).click(); await upload(page, picture, 'a.jpg', 'image/jpeg');
  await page.getByRole('button', { name: '用這張' }).click(); await expect.poll(() => stored(page)).not.toBeNull(); await page.getByRole('button', { name: '全部遊戲' }).click();
  await page.getByRole('button', { name: '設定' }).click(); await page.getByRole('button', { name: '清除所有紀錄' }).click(); await page.getByRole('button', { name: '確定清除' }).click(); expect(await stored(page)).toBeNull();
});

test('清除紀錄要再確認一次', async ({ page }) => {
  await begin(page); await playing(page); await fastForward(page);
  await page.getByRole('button', { name: '換一款' }).click(); await page.getByRole('button', { name: '設定' }).click();
  await page.getByRole('button', { name: '清除所有紀錄' }).click(); await page.getByRole('button', { name: '先不要' }).click(); expect((await best(page)).games.hit.plays).toBe(1);
  await page.getByRole('button', { name: '清除所有紀錄' }).click(); await page.getByRole('button', { name: '確定清除' }).click(); await page.getByRole('button', { name: '完成' }).click();
  await expect(card(page)).toContainText('還沒玩過');
});

test('減少動態效果時仍可完成一局', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await begin(page); await playing(page); await fastForward(page); await expect(page.getByRole('region', { name: '結算' })).toBeVisible(); });

test('遊戲畫面鋪滿到最底', async ({ page }) => {
  await begin(page); await playing(page); const size = page.viewportSize()!;
  const strip = await page.screenshot({ clip: { x: 0, y: size.height - 6, width: size.width, height: 6 } });
  const dark = await page.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k]! <= d[k + 1]! + 8) n++; return n / (d.length / 4); }, strip.toString('base64'));
  expect(dark).toBeLessThan(0.05);
});

test('連續進出遊戲，節點與監聽器不累積', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page); await page.goto('/');
  const count = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = await cdp.send('Memory.getDOMCounters'); return m.nodes + m.jsEventListeners; };
  const round = async () => {
    await card(page).click(); await page.getByRole('button', { name: '開始打' }).click(); await page.waitForFunction(() => (document.querySelector('.pause') && !document.querySelector('.detail') ? 1 : 0)); await page.goBack();
    await page.waitForFunction(() => (document.querySelector('.home:not([inert])') ? 1 : 0)); await page.waitForTimeout(150);
  };
  await round(); await round(); const base = await count();
  for (let i = 0; i < 4; i++) await round();
  // 每輪若殘留一個首頁約 750 個節點；垃圾回收時機不定，所以輪詢
  await expect.poll(count, { timeout: 5000 }).toBeLessThanOrEqual(base + 100);
});

test('嚴格的內容安全政策下、嵌在沙箱框架裡也能玩', async ({ page, baseURL, quiet }) => {
  const at = baseURL!;
  await page.route(at + '/**', async (r) => {
    if (r.request().url().endsWith('/outer')) return r.fulfill({ contentType: 'text/html', body: '<style>*{margin:0}iframe{border:0;width:100vw;height:100vh}</style><iframe sandbox="allow-scripts" src="/"></iframe>' });
    const x = await r.fetch();
    return r.fulfill({ response: x, headers: { ...x.headers(), 'access-control-allow-origin': '*', 'content-security-policy': `default-src 'none'; script-src 'unsafe-inline' ${at}; style-src 'unsafe-inline' ${at}; img-src data: ${at}; font-src ${at}; connect-src ${at}` } });
  });
  await page.goto('/outer'); const f = page.frameLocator('iframe');
  await f.getByRole('button', { name: /^打小人/ }).click(); await f.getByRole('button', { name: '開始打' }).click();
  await f.getByRole('button', { name: '暫停' }).click(); await f.getByRole('button', { name: '回首頁，保留進度' }).click();
  await expect(f.getByText('打小人玩到一半')).toBeVisible(); await expect(f.locator('canvas')).toHaveCount(0);
  // 跨來源框架不允許自動對焦，瀏覽器會提示，與遊戲無關
  quiet.splice(0, quiet.length, ...quiet.filter((m) => !/autofocus/i.test(m)));
});
