// Orphan audit. Run against a preview of a dry-run build: VITE_LEAD_DRY_RUN=1 npm run build && npx vite preview --port 4173
// Needs Playwright installed separately (it is not a project dependency).
import { chromium } from 'playwright';
const JS = String.raw`() => {
 const out={orphans:[],shortLast:[],tap:[],btns:[],fonts:{},wide:[],gaps:[],imgs:[],overflow:[],hdrs:[]};
 const vis=e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.left>-100};
 // line analysis per block with text
 const blocks=[...document.querySelectorAll('main p, main li, main h1, main h2, main h3, main dd, main dt, main td, main label, main h4, main small, main .opt, main .errbox, main .lead, .ft p, .ft a, main .callout, main .note')].filter(vis);
 const seen=new Set();
 for(const el of blocks){
   if(seen.has(el)) continue; seen.add(el);
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   const words=[]; let n;
   while(n=walker.nextNode()){
     const t=n.textContent; const re=/\S+/g; let m;
     while(m=re.exec(t)){ const rg=document.createRange(); rg.setStart(n,m.index); rg.setEnd(n,m.index+m[0].length); const rc=rg.getClientRects()[0]; if(rc&&rc.width>0) words.push({w:m[0],top:Math.round(rc.top),left:rc.left,right:rc.right}); }
   }
   if(words.length<3) continue;
   const lines=[]; for(const w of words){ const l=lines.find(L=>Math.abs(L.top-w.top)<6); if(l) l.ws.push(w); else lines.push({top:w.top,ws:[w]}); }
   if(lines.length>=2){
     const last=lines[lines.length-1];
     const txt=el.innerText.trim().replace(/\s+/g,' ');
     if(last.ws.length===1){ out.orphans.push({tag:el.tagName+'.'+(el.className||''),lines:lines.length,last:last.ws[0].w,text:txt.slice(0,110)}); }
     else { const lastLen=last.ws.map(x=>x.w).join(' ').length; const firstLen=lines[0].ws.map(x=>x.w).join(' ').length; if(lastLen<=8 && lines.length>=2) out.shortLast.push({tag:el.tagName,last:last.ws.map(x=>x.w).join(' '),text:txt.slice(0,90)}); }
     const cpl=lines[0].ws.map(x=>x.w).join(' ').length; if(cpl>95) out.wide.push({tag:el.tagName,cpl,text:txt.slice(0,60)});
   }
 }
 // buttons
 for(const e of document.querySelectorAll('a.btn,button.btn,button.slotbtn,main button,.nav a.btn')){ if(!vis(e)) continue; const cs=getComputedStyle(e),r=e.getBoundingClientRect(); out.btns.push({t:e.innerText.trim().slice(0,28),cls:e.className,h:Math.round(r.height),w:Math.round(r.width),fs:cs.fontSize,pad:cs.padding,bg:cs.backgroundColor,fw:cs.fontWeight,rad:cs.borderTopLeftRadius,ff:cs.fontFamily.split(',')[0]}); }
 // tap targets
 for(const e of document.querySelectorAll('a,button,input:not([type=hidden]),select,textarea,summary')){ if(!vis(e)) continue; const r=e.getBoundingClientRect(); const inline=getComputedStyle(e).display==='inline'; if((r.height<43.5||r.width<43.5) && !inline && r.height>0) out.tap.push({t:(e.innerText||e.id||e.name||'').trim().slice(0,28),tag:e.tagName,w:Math.round(r.width),h:Math.round(r.height)}); }
 // overflow elements
 const vw=document.documentElement.clientWidth;
 for(const e of document.querySelectorAll('body *')){ if(!vis(e)) continue; const r=e.getBoundingClientRect(); if(r.right>vw+1||r.left<-1){ if(getComputedStyle(e).position==='absolute'&&r.left<-100) continue; out.overflow.push(e.tagName+'.'+e.className+' '+Math.round(r.left)+'-'+Math.round(r.right)); } }
 // images
 for(const i of document.querySelectorAll('main img, header img, footer img')){ if(!vis(i)) continue; const r=i.getBoundingClientRect(); out.imgs.push({src:i.getAttribute('src'),nw:i.naturalWidth,nh:i.naturalHeight,w:Math.round(r.width),h:Math.round(r.height),fit:getComputedStyle(i).objectFit}); }
 // section paddings (visual gap top/bottom of content)
 const secs=[...document.querySelectorAll('main section, main > div, .pagehead')].filter(vis);
 for(const s of secs){ const r=s.getBoundingClientRect(); const kids=[...s.querySelectorAll('*')].filter(vis); if(!kids.length) continue; let top=1e9,bot=-1e9; for(const k of kids){const kr=k.getBoundingClientRect(); const cs=getComputedStyle(k); top=Math.min(top,kr.top); bot=Math.max(bot,kr.bottom);} out.gaps.push({cls:s.className,top:Math.round(top-r.top),bottom:Math.round(r.bottom-bot),h:Math.round(r.height)}); }
 // heading list with sizes
 for(const h of document.querySelectorAll('main h1,main h2,main h3')){ if(!vis(h)) continue; const cs=getComputedStyle(h); out.hdrs.push([h.tagName,h.innerText.trim().slice(0,50),cs.fontSize,cs.fontFamily.split(',')[0],Math.round(h.getBoundingClientRect().top+scrollY)]); }
 out.docH=document.documentElement.scrollHeight; out.sw=document.documentElement.scrollWidth;
 return out;
}`;
const pages=['/','/ydelser/','/bogforing/','/moms/','/loen/','/aarsregnskab/','/raadgivning/','/priser/','/skat-frister/','/om-os/','/kontakt/','/vilkaar-og-betingelser/','/databehandleraftale/','/tilmelding/','/raadgivning/book/'];
const br=await chromium.launch();
let hits=0, checked=0;
for (const mode of ['normal','no-text-wrap']) for (const vw of [1280,390]) {
  const ctx=await br.newContext({viewport:{width:vw,height:900}});
  const p=await ctx.newPage();
  const run=async(label)=>{ if(mode==='no-text-wrap') await p.addStyleTag({content:'*{text-wrap:wrap !important}'}); await p.waitForTimeout(250);
    const r=await p.evaluate(eval(JS)); checked++;
    for(const o of [...r.orphans]){hits++;console.log(mode,vw,label,'ORPHAN',o.last,'|',o.text);}
    if(r.sw>vw) {hits++;console.log(mode,vw,label,'HSCROLL');} };
  for (const path of pages){ await p.goto('http://localhost:4173'+path); await run(path); }
  for (const flow of ['komplet','aarsregnskab','mixed']) {
    await p.goto('http://localhost:4173/tilmelding?ydelse='+(flow==='aarsregnskab'?'aarsregnskab':'komplet')+'&bilag=60');
    await p.fill('#co-0-name', flow==='aarsregnskab'?'Fjordlys Holding ApS':'Fjordlys Demo ApS');
    if(flow==='mixed'){ await p.click('text=Tilføj virksomhed'); await p.fill('#co-1-name','Fjordlys Holding ApS'); await p.locator('label:has-text("Årsregnskab")').nth(1).click(); await p.selectOption('#co-1-type','enkeltmand'); }
    await run(flow+' step1');
    await p.click('button:has-text("Fortsæt")');
    const n= flow==='mixed'?2:1;
    for(let i=0;i<n;i++){ const ann = flow==='aarsregnskab' || (flow==='mixed'&&i===1);
      await p.fill('#co-'+i+'-cvr','9182736'+(4+i));await p.fill('#co-'+i+'-address','Fjordvej 1');await p.fill('#co-'+i+'-zip','2100');await p.fill('#co-'+i+'-city','København Ø');
      if(ann){await p.fill('#co-'+i+'-fiscal','2025');await p.locator('#co-'+i+'-existing').check();} else await p.fill('#co-'+i+'-employees','8'); }
    await p.fill('#contact-name','Mette Fjord');await p.fill('#contact-phone','50295159');await p.fill('#contact-email','mette@fjordlys.example');
    await run(flow+' step2'); await p.click('button:has-text("Fortsæt")');
    if(flow!=='aarsregnskab'){ await p.locator('label:has-text("Jeg har intet regnskabsprogram")').click(); await p.locator('label:has-text("e-conomic-bruger")').first().click(); await run(flow+' step3'); await p.click('button:has-text("Fortsæt")'); }
    await run(flow+' step4'); await p.locator('#accept').check({force:true});
    if(flow==='aarsregnskab'){ await p.click('button:has-text("Accepter og bekræft")'); }
    else { await p.click('button:has-text("Accepter og fortsæt")'); await p.locator('.slotbtn').nth(1).click(); await run(flow+' step5'); await p.click('button:has-text("Bekræft tilmelding")'); }
    await p.waitForSelector('text=Velkommen som kunde'); await run(flow+' velkommen');
  }
  await ctx.close();
}
console.log('checked',checked,'ORPHAN/SCROLL HITS',hits);
await br.close();
