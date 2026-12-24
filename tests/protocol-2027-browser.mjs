import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import {modules, protocol, protocolChanges} from '../dist/data.js';

// Page numbers in the Academy PDF released 12.18.26, including sections spanning multiple pages.
const sections = {
  A102:[21], A105:[26], A112:[45], SB200:[59], SB201:[62], SB202:[64], SB204:[67,68,69,70,71],
  C300:[75], C301:[76], C302:[77,78], C303:[79], C304:[80], C305:[81], C306:[82], C307:[83,84], C308:[86], C309:[87],
  M401:[92,93], M403:[96], M404:[97], M408:[104,105,106], M409:[109], M410:[110], M411:[111,113,115,116],
  M414:[122,123], M418:[129], M420:[130], S500:[135], S505:[148], S506:[151], S507:[153], S510:[156,157],
  S511:[158,159], S512:[161], S514:[164,165], P600:[168], P601:[170], P602:[171], P603:[172], P604:[173],
  P606:[175], P607:[176,177], P608:[179], P609:[181], P610:[182], P611:[184,185], P612:[186], P613:[187],
  P614:[188], P616:[192], P618:[196,197], T700:[204,205], T701:[206], T704:[212], T705:[216], T706:[218,219],
  T708:[222], T709:[224], T712:[230,231], O800:[234], O801:[236,237], O802:[239,240]
};
const browser = await chromium.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try {
  const page = await browser.newPage({viewport:{width:390, height:844}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = 'http://127.0.0.1:4173/';
  await page.goto(base);
  assert.equal(await page.locator('.overview-protocol').getAttribute('href'), protocol);
  assert.equal(await page.locator('.overview-protocol-changes').getAttribute('href'), protocolChanges);
  await page.locator('.shift-checks-launch').click();
  const shoes = page.getByRole('checkbox',{name:'Put your shoes in car',exact:true});
  assert.equal(await page.locator('[data-shift-check="end"] input').first().getAttribute('name'),'end-shoes');
  assert.equal(await page.getByText(/personal shears/i).count(),0);
  await page.locator('[name="start-radio"]').check();
  await shoes.check();
  await page.reload();
  assert.ok(await shoes.isChecked());
  await page.locator('[data-shift-check="end"] button[type="reset"]').click();
  assert.ok(!await shoes.isChecked());
  assert.ok(await page.locator('[name="start-radio"]').isChecked());

  const links = new Map();
  assert.ok(protocol.endsWith('/965819?ver=3'));
  const routes = ['home','shift-checks',...modules.map(m=>m.id),'pediatric-arrest','birth','medications','calculators','pediatric','protocol','hospitals'];
  for(const route of routes){
    await page.goto(base+'#'+route);
    await page.waitForSelector('main');
    if(route==='pediatric') await page.locator('[data-age="3"]').click();
    if(route==='pediatric-arrest'){
      await page.locator('[data-leader-scroll="peds-newborn"]').click();
      assert.ok(await page.locator('#peds-newborn .neonatal-epi').isVisible());
    }
    if(route==='sick'||route==='cardio'){
      const pacing = await page.locator('.pacing-note').innerText();
      assert.match(pacing,/60 mA/);
      assert.match(pacing,/Asynchronous/);
    }
    assert.doesNotMatch(await page.locator('main').textContent(),/2026 edition|final draft|2027 preview|SB205|SB212|T715/i,route);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' mobile overflow');
    for(const [label,href] of await page.locator('a[href*="asset_manager/get_file/"]').evaluateAll(nodes=>nodes.map(a=>[a.textContent.trim(),a.href]))){
      if(href===protocolChanges || href===protocol || !href.includes('#page='))continue;
      assert.equal(href.split('#')[0],protocol,label);
      const number = Number(href.split('#page=')[1]);
      assert.ok(Number.isInteger(number)&&number>=1&&number<=268,href);
      const code = label.match(/\b[A-Z]{1,2}\d{3}\b/)?.[0];
      if(code) assert.ok(sections[code]?.includes(number),label+' on page '+number);
      if(/app(endix)? J/i.test(label)) assert.ok([261,262].includes(number),label);
      if(/appendix I/i.test(label)) assert.equal(number,260);
      links.set(label+' '+number,[label,number]);
    }
  }
  assert.deepEqual(errors,[]);
  assert.ok(links.size>100);
  console.log('Verified',links.size,'distinct references, shift check persistence and reset, pacing and newborn navigation.');
} finally { await browser.close(); }
