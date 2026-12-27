// 橘园 · 家庭总览，金额均为整数分。跨范围数据不复用。
export function createOrchard({
  state, api, render, setView, setRange, rangeNameCN, fmtMoney, fmtMonthCN, queryFor,
  catIcon, escapeAttr, todayStr, showModal, closeModal, toast, invalidateCache, icon, loadEntries, loadStats,
}) {
  const $ = sel => document.querySelector(sel);
  const text = escapeAttr;
  const fmt = n => fmtMoney(n, {sign:true});
  const colors = ['#e97535','#317260','#e8b254','#92aa81','#af604a','#608795'];
  const svg = d => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const eye = 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0';
  const covered = 'M3 3l18 18M4 9l-2 3q7 10 14 6M8 6q8-3 14 6l-2 3';
  const arrow = svg('M4 12h16m-6-6 6 6-6 6');
  const pencil = svg('m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1Z M14 6l4 4');
  const monthOf = () => (state.range.month || state.range.day || state.range.to || todayStr()).slice(0,7);
  const key = () => 'ledger:start:'+state.me.id;
  const initial = () => { try { return localStorage.getItem(key()) === 'add' ? 'add' : 'home' } catch { return 'home' } };
  let revision,history=[];
  let generation = 0, book = '', budget, budgetError = '', previous, hidden = false, returnHome = false;
  function clearOrchard() {
    generation++; book = ''; budget = previous = undefined; budgetError = '';
    hidden = returnHome = false;
    $('#sideHousehold').textContent = '家庭记账本';
  }
  function setupOrchard() {
    const current = state.me.id + '/' + state.me.householdId;
    if (book !== current) {
      clearOrchard();
      book = current;
      state.view = initial();
    }
  }
  function navigation(name) {
    if (name === 'add' && state.view !== 'add') {
      returnHome = state.view === 'home';
      if (!state.draft.yuan && !state.draft.note && state.draft.dec == null) {
        const m=monthOf(), today=todayStr();
        if(!state.repeatDay)state.draft.date = today;
      }
    }
  }
  function afterOrchardSave(payload) {
    if (state.view !== 'add' || !returnHome) return;
    returnHome = false;
    state.scrollMap.set('home',0);
    setView('home');
  }
  function refresh() {
    const ticket=++generation;
    budget=previous=undefined;budgetError='';
    if(!state.me)return;
    const m=monthOf();
    const paint=()=>{if(['home','stats','me'].includes(state.view))render()};
    api('GET','/api/budget?month='+m).then(data=>{
      if(ticket!==generation)return;
      budget=data.amountCents??null;revision=data.revision;history=data.history||[];
      paint();
    }).catch(e=>{
      if(ticket!==generation)return;
      budgetError = e.status===404?'当前服务暂未开放月预算':'预算暂时无法读取';
      paint();
    });
    if(state.range.kind!=='month')return;
    const [year,mm]=m.split('-').map(Number);
    const date=new Date(year,mm-2,1);
    const prior=String(date.getFullYear())+'-'+String(date.getMonth()+1).padStart(2,'0');
    const q=new URLSearchParams({member:state.scope});
    const partial=m===todayStr().slice(0,7);
    let cutoff=null;
    if(partial){
      cutoff=Math.min(+todayStr().slice(-2),new Date(year,mm-1,0).getDate());
      q.set('from',prior+'-01');q.set('to',prior+'-'+String(cutoff).padStart(2,'0'));
    }else q.set('month',prior);
    api('GET','/api/stats?'+q).then(data=>{
      if(ticket!==generation || data.offline)return;
      previous={data,prior,cutoff};
      if(state.view==='stats')render();
    }).catch(()=>{ /* 无可比数据时只展示当期 */ });
  }

  function settings(){
    const m=monthOf(),editable=state.me.role==='owner',start=initial();
    return `<section class="panel orchard-prefs">
      <h3 class="panel__title">家庭预算</h3>
      <div class="pref-row"><div><b>${fmtMonthCN(m)}</b><p>${budgetError|| (budget===undefined?'正在读取…':budget===null?'还没有设置':fmt(budget))}</p></div>
      ${editable&&budget!==undefined?'<button type="button" class="btn btn--ghost btn--sm" data-orchard="budget">设置预算</button>':budgetError?'<button class="btn btn--ghost btn--sm" data-orchard="retry">重试</button>':''}</div>
      <p class="panel__desc">${editable?'调整只对所选月份生效。':'家庭成员共用月预算，管理员可以调整。'}</p>
      <h3 class="panel__title">打开账本时</h3><div class="appearance orchard-switch">
      ${['home','add'].map((v,i)=>`<button data-start="${v}" aria-pressed="${start===v}">${i?'直接记账':'查看总览'}</button>`).join('')}</div>
    </section>`;
  }
  function editBudget() {
    if (state.me?.role!=='owner' || budget===undefined) return;
    const m=monthOf(),owner=book,expected=revision;
    showModal(`<form class="modal__card orchard-form" role="dialog" aria-modal="true" aria-labelledby="budgetTitle">
      <h2 class="modal__title" id="budgetTitle">${fmtMonthCN(m)} · 家庭预算</h2>
      <p class="panel__desc">小计所有成员的支出。收入和其他月份的目标保持不变。</p>
      <label for="budgetInput">预算金额（元）</label>
      <input class="input" id="budgetInput" placeholder="例如 8000" inputmode="decimal" maxlength="11" autocomplete="off" value="${budget===null?'':(budget/100).toFixed(2)}">
      ${budget===null?'':'<label class="remove-limit"><input id="unsetBudget" type="checkbox"> 取消这个月的预算，保留全部收支</label>'}
      <button type="button" class="btn btn--ghost btn--sm" id="carryBudget">沿用上月</button>
      <p class="hint">最近调整 · ${history.slice(0,3).map(i=>new Date(i.created_at*1000).toLocaleDateString()+' '+(i.amount===null?'已取消':fmt(i.amount))).join(' / ')||'暂无'}</p>
      <span class="orchard-error" role="alert"></span><div class="pref-row">
      <button class="btn btn--ghost" type="button" data-close>取消</button>
      <button class="btn btn--primary" type="submit">保存预算</button></div></form>`,'#budgetInput');
    const form=$('.orchard-form'),input=$('#budgetInput'),unset=$('#unsetBudget'),error=form.querySelector('[role=alert]');
    if(unset)unset.onchange=()=>{input.disabled=unset.checked};
    $('#carryBudget').onclick=async()=>{
      const [y,n]=m.split('-').map(Number);
      try{
        const prior=await api('GET','/api/budget?month='+new Date(Date.UTC(y,n-2,1)).toISOString().slice(0,7),undefined,{networkOnly:true});
        if(!prior.amountCents){error.textContent='上月未设置预算';return}
        if(unset)unset.checked=false;
        input.disabled=false;input.value=(prior.amountCents/100).toFixed(2);error.textContent='已填入上月预算，确认保存后生效';
      }catch(e){error.textContent=e.message}
    };
    form.onsubmit=async e=>{
      e.preventDefault();
      const s=input.value.trim(),[yuan,fen='']=s.split('.');
      const amount=unset?.checked?null:Number(yuan)*100+Number(fen.padEnd(2,'0'));
      if(amount!==null&&(!/^\d{1,7}(\.\d{1,2})?$/.test(s)||!amount||amount>100000000)){
        error.textContent='金额应为 0.01 至 1,000,000 元，最多两位小数。';return;
      }
      const save=form.querySelector('[type=submit]');
      if(save.disabled)return;
      save.disabled=true;
      try{
        const response=await api('PUT','/api/budget?month='+m,{amountCents:amount,revision:expected});
        if(owner!==book)return;
        invalidateCache(['/api/budget']);
        if(m===monthOf()){budget=response.amountCents??null;budgetError='';}
        if(form.isConnected)closeModal();
        refresh();render();toast(amount===null?'已取消当月预算':'已保存家庭预算');
      }catch(err){error.textContent=err.message||'保存失败，请联网重试';save.disabled=false}
    };
  }
  function expenseGroups(entries){
    const groups=new Map();
    for(const e of entries){
      if(e.direction!=='expense')continue;
      const id=String(e.category_id);
      if(!groups.has(id))groups.set(id,{id,name:e.category_name||'历史分类',cents:0});
      groups.get(id).cents+=e.amount_cents;
    }
    return [...groups.values()].sort((a,b)=>b.cents-a.cents);
  }
  function chart(groups,total){
    if(hidden)return '<div class="orchard-empty">总览金额已隐藏</div>';
    if(!total)return '<div class="orchard-empty">记下第一笔支出后，就能看见分类占比。</div>';
    const slices=groups.length>5?[...groups.slice(0,4),{name:'其余分类',cents:groups.slice(4).reduce((sum,g)=>sum+g.cents,0)}]:groups;
    let offset=0;
    const rings=slices.map(({cents},i)=>{
      const len=cents*100/total,gap=slices.length===1?0:Math.min(len*.1,.8);
      const arc=`<circle cx="60" cy="60" r="48" pathLength="100" stroke="${colors[i]}" stroke-dasharray="${len-gap} ${100-len+gap}" stroke-dashoffset="${-offset}"/>`;
      offset+=len;return arc;
    }).join('');
    return `<div class="orchard-donut"><div class="orchard-wheel" aria-hidden="true">
      <svg viewBox="0 0 120 120" fill="none" stroke-width="16" style="transform:rotate(-90deg)">${rings}</svg>
      <div><b>${groups.length}</b>类支出</div></div>
      <div class="orchard-keys">${slices.map((g,i)=>`<button type="button" ${g.id?'data-spending="'+text(g.id)+'"':'data-jump="stats"'}><i style="background:${colors[i]}"></i><span>${text(g.name)}</span><b>${fmt(g.cents)}</b><small>${(g.cents/total*100).toFixed(1)}%</small></button>`).join('')}</div>
    </div>`;
  }
  function insight(){
    if(!previous || state.stats?.offline || state.offline || state.entriesLoading || state.listError || state.range.kind!=='month')return '';
    const {data,prior,cutoff}=previous;
    if(!data.total?.expense || !state.entries.length)return '';
    const entries=state.confirmedEntries.filter(e=>!cutoff||+e.occurred_on.slice(-2)<=cutoff);
    const now=expenseGroups(entries),before=data.byCategory.filter(g=>g.direction==='expense');
    const priorMap=new Map(before.map(g=>[String(g.id),g.cents]));
    const both=now.map(g=>({...g,old:priorMap.get(g.id)||0}));
    before.forEach(g=>{if(!now.some(c=>c.id===String(g.id)))both.push({id:g.id,name:g.name,old:g.cents,cents:0})});
    const change=both.sort((a,b)=>Math.abs(b.cents-b.old)-Math.abs(a.cents-a.old))[0];
    if(!change||change.cents===change.old)return '';
    const oldMonth=Number(prior.slice(5))+' 月',label=cutoff?'前 '+cutoff+' 天':'全月',diff=change.cents-change.old;
    const selected=monthOf();
    return `<section class="orchard-insight"><div><span>${entries.some(e=>e.pending)?'本机暂计 · ':''}${Number(selected.slice(-2))} 月${label}与 ${oldMonth}${label}相比</span>
    <h3>${text(change.name)}${diff>0?'多花了':'少花了'} ${fmt(Math.abs(diff))}</h3></div>
    <div class="insight-actions">${[selected,prior].map((m,i)=>`<button data-spending="${text(change.id)}" data-window="${m}" data-cutoff="${cutoff||''}" type="button">${Number(m.slice(5))} 月 ${fmt(i?change.old:change.cents)} ${arrow}</button>`).join('')}</div></section>`;
  }

  function home(){
    const all=state.scope==='all',month=state.range.kind==='month',eligible=all&&month;
    const available=state.loadedRange===String(queryFor());
    const rows=state.entries,groups=expenseGroups(rows);
    const pending=rows.some(e=>e.pending);
    const expense=groups.reduce((a,g)=>a+g.cents,0),income=rows.reduce((a,e)=>a+(e.direction==='income'?e.amount_cents:0),0);
    const has=eligible&&budget>0,rest=has?budget-expense:expense;
    const pct=has?Math.max(0,100*expense/budget):0;
    const range=rangeNameCN(),prefix=eligible?'':(all?'':'所选记录 · ');
    const label=has?range+'预算'+(rest<0?'已超出':'还剩'):prefix+range+(expense<0?'净退回':'净支出');
    const amount = !available?'—':hidden?'••••':fmt(Math.abs(rest)).slice(1);
    const [yuan,fen] = amount.split('.');
    const nums=has?[[range+'支出',expense,'expense'],[range+'收入',income,'income'],[range+'结余',income-expense,'list']]:
      [[range+'收入',income,'income'],[range+'结余',income-expense,'list'],['记录笔数',rows.length,'list']];
    const canEdit=eligible&&state.me.role==='owner'&&budget!==undefined;
    const recent=rows.slice(0,4).map(e=>`<button type="button" class="orchard-row" data-entry="${text(e.id)}">
      <span class="row__icon">${catIcon(e.category_name)}</span>
      <span class="orchard-item"><b>${text(e.note||e.category_name)}</b><small>${e.pending?'待同步 · ':''}${e.occurred_on===todayStr()?'今天':text(e.occurred_on.slice(5).replace('-','/'))}　${text(e.author_name)}</small></span>
      <span class="orchard-amount ${e.direction==='income'?'gain':''}">${hidden?'••••':(e.source_id||e.direction==='income'?'+':'−')+fmt(Math.abs(e.amount_cents))}</span></button>`).join('');
    return `${state.listError?'<p class="limit">'+text(state.listError)+' <button type="button" class="btn btn--ghost btn--sm" data-orchard="retry">重试</button></p>':''}
      <section class="cover ${amount.length>10?'cover-wide':''} ${nums.some(n=>Math.abs(n[1])>=10000000)?'cover-large':''}">
        <div class="cover-content">
        <div class="cover-label">${text(label)}${pending?' · 本机暂计':state.offline?' · 离线':''}
          <button type="button" data-orchard="privacy" aria-label="${hidden?'显示':'隐藏'}总览金额" aria-pressed="${hidden}">${svg(hidden?covered:eye)}</button>
        </div>
        <div class="cover-amount">${!hidden&&available?'<span>¥</span>':''}${yuan}${fen?'<small>.'+fen+'</small>':''}</div>
        ${!hidden&&has&&available?`<div class="cover-limit"><div><span>已用 ${pct<100?Math.min(99,Math.round(pct)):Math.round(pct)}%</span>
          ${canEdit?`<button type="button" data-orchard="budget" aria-label="调整月预算">预算 ${fmt(budget).replace(/\.00$/,'')} ${pencil}</button>`:`<span>预算 ${fmt(budget)}</span>`}
        </div><div class="cover-track"><i style="width:${Math.min(100,pct)}%"></i></div></div>`:
          `<div class="cover-prompt">${hidden?'总览金额已隐藏':!available?'正在读取账本…':canEdit?`<button type="button" data-orchard="budget">设置家庭月预算 ${arrow}</button>`:eligible?(budgetError||'家庭共同记账'):all?'所选日期内的家庭收支':'按记账人筛选'}</div>`}
        <div class="cover-figures">${nums.map(([k,v,target])=>`<button data-jump="${target}" type="button"><span>${text(k)}</span><b>${!available?'—':hidden?'••••':k==='记录笔数'?v+' 笔':fmt(v)}</b></button>`).join('')}</div></div>
      </section>
      <div class="v15-row">${eligible?'<button class="btn btn--ghost btn--sm" id="reviewMonth">月度对账</button>':''}
      ${!hidden&&available&&has&&monthOf()===todayStr().slice(0,7)&&rest>0&&expense>=0?'<span>余下日均约 '+fmt(Math.floor(rest/(new Date(+monthOf().slice(0,4),+monthOf().slice(5),0).getDate()-Number(todayStr().slice(-2))+1)))+'</span>':''}
      ${!hidden&&has&&pct>=80?'<span>'+(pct===100?'预算刚好用完':pct>100?'已超支':'预算已用八成以上')+'</span>':''}</div>
      ${state.welcome&&!rows.length&&state.members.length===1?'<section class="panel"><h3>从这里开始</h3><p class="hint">当前仅你一人。邀请家人后，他们可以查看本账本的全部历史。</p><div class="stack"><button class="btn btn--ghost" id="startPrivate">先自己记</button><button class="btn btn--ghost" id="startJoin">加入家庭</button><button class="btn btn--ghost" id="startNew">新建共享账本</button></div></section>':''}
      ${pending&&!hidden?'<p class="hint">家庭已确认净支出 '+fmt(state.confirmedEntries.reduce((v,e)=>v+(e.direction==='expense'?e.amount_cents:0),0))+' · 本机有 '+rows.filter(e=>e.pending).length+' 笔待同步</p>':''}
      <div class="orchard-columns">
        <section><header class="orchard-heading"><h2>最近记录</h2><button type="button" data-jump="list">全部明细 ${arrow}</button></header>
        ${recent||`<div class="orchard-empty">${state.entriesLoading?'正在读取记录…':!available?'明细暂时不可用':`这段时间还没有记录。<button type="button" data-goto="add">记一笔 ${arrow}</button>`}</div>`}</section>
        <section><header class="orchard-heading"><h2>原始支出去向</h2><button type="button" data-jump="stats">收支统计 ${arrow}</button></header>
        ${available?chart(expenseGroups(rows.filter(e=>!e.source_id)),rows.reduce((v,e)=>v+(e.direction==='expense'&&!e.source_id?e.amount_cents:0),0)):'<div class="orchard-empty">等待账目汇总</div>'}</section></div>`;
  }
  $('#view').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const {orchard,start,spending,window:m,cutoff}=b.dataset;
    if(orchard==='budget')editBudget();
    if(orchard==='retry'){loadEntries();loadStats()}
    if(orchard==='privacy'){hidden=!hidden;render();$('[data-orchard="privacy"]')?.focus({preventScroll:true})}
    if(start){
      try{localStorage.setItem(key(),start)}catch{toast('浏览器无法保存偏好');return}
      document.querySelectorAll('[data-start]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.start===start)));
      toast(start==='home'?'下次打开总览':'下次直接记账');
    }
    if(spending){
      state.filters={keyword:'',direction:state.view==='stats'&&state.incomeTrend?'income':'expense',category:spending,gross:state.view==='home',confirmed:state.view==='stats'};state.scrollMap.set('list',0);
      if(m)setRange(cutoff?{kind:'range',from:m+'-01',to:m+'-'+cutoff.padStart(2,'0')}:{kind:'month',month:m});
      setView('list');
    }
  });
  return {setupOrchard,clearOrchard,afterOrchardSave,navigation,refresh,settings,home,insight};
}

