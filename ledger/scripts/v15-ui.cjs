
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const port=19283;
process.env.V14_DB_PATH=':memory:';process.env.PORT=String(port);
(async()=>{
 await import('../dev-server.mjs');
 const b=await chromium.launch({channel:'msedge',headless:true});
 const context=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await context.newPage();
 try{
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.text().includes('[render]'))errors.push(m.text())});
 p.setDefaultTimeout(4500);
 const click=s=>p.locator(s+':visible').first().click(),nav=s=>click('[data-view="'+s+'"]'),key=s=>click('[data-key="'+s+'"]');
 await p.goto('http://127.0.0.1:'+port);
 await click('[data-mode=register]');await p.fill('#username','testfamily');await p.fill('#password','test-family-123');await p.fill('#displayName','小林');await click('#authSubmit');
 await p.waitForSelector('.cover');await nav('add');await key('6');await key('8');await p.fill('#draftNote','买菜');await click('#saveEntry');
 await click('#toast button:last-child');await click('#openRefund');await p.fill('#refundAmount','8');p.on('dialog',d=>d.accept());await click('[data-newrefund=paid]');
 await p.getByText('可再申请 ¥60.00').waitFor();await click('#modal [data-close]');await nav('stats');await click('#reviewMonth');await p.waitForSelector('#checkMonth');
 assert.match(await p.innerText('#modal'),/60\.00/);await click('#checkMonth');await p.waitForSelector('#modal .modal__card',{state:'hidden'});
 await nav('me');await click('[data-tools="分类管理"]');await p.waitForSelector('.v15-manage');await click('#modal [data-close]');
 for(const w of [320,390,768,1366]){
  await p.setViewportSize({width:w,height:844});
  for(const v of ['home','list','add','stats','me']){
   await nav(v);await p.waitForTimeout(200);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+' '+v);
  }
 }
 await nav('add');
 for(const d of '1000000')await key(d);
 assert.match(await p.innerText('.amount__value'),/1,000,000/);
 await key('1');await click('#saveEntry');assert.match(await p.innerText('#saveNote'),/100 万/);
 await click('#clearAmount');
 await p.context().setOffline(true);await key('2');await key('5');await click('#saveEntry');
 await p.waitForFunction(()=>document.getElementById('pendingNotice')?.textContent.includes('待处理'));
 await p.context().setOffline(false);
 await p.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith('ledger:pending:')));
 await nav('home');await p.waitForFunction(()=>document.querySelector('.cover-amount')?.textContent.includes('85.00'));
 await click('#reviewMonth');await p.waitForSelector('#checkMonth');assert.match(await p.innerText('#modal'),/核对后有变化/);
 await click('#modal [data-close]');
 const other=await p.context().newPage();
 await other.goto('http://127.0.0.1:'+port);
 await other.waitForSelector('.cover');
 await nav('me');await click('#newHousehold');await p.fill('#bookName','私人账本');await click('#createConfirm');
 await p.waitForFunction(()=>document.querySelector('#sideHousehold').textContent==='私人账本');
 await other.reload();await other.waitForSelector('.cover');
 assert.equal(await other.innerText('#sideHousehold'),'我们的家');
 assert.match(await other.textContent('.cover-amount'),/85\.00/);
 await other.close();
 assert.deepEqual(errors,[]);console.log('UI passed');
 }catch(e){console.error((await p.innerText('body')).slice(-400));throw e}finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
