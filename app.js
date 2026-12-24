const $=s=>document.querySelector(s),brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),br=d=>d.split('-').reverse().join('/');
const PAYS=['','Pix','Dinheiro','Débito','Crédito','Transferência'];
const DEF=('gas:Gasolina e combustível,alim:Alimentação e lanches,super:Supermercado,dizimo:Dízimos,oferta:Ofertas,igreja:Igreja e atividades ministeriais,social:Ação social,familia:Família,saude:Saúde e farmácia,moradia:Moradia*,agua:Água*,energia:Energia*,net:Internet e telefone*,carro:Carro e manutenção,compras:Compras pessoais,cartao:Cartão de crédito,assin:Assinaturas*,lazer:Lazer,viagem:Viagens,outros:Outros gastos|salario:Salário,eletrica:Serviços de instalação elétrica,extra:Serviços extras,minist:Receitas ministeriais,transf:Transferências recebidas,orec:Outras receitas')
.split('|').flatMap((g,i)=>g.split(',').map(x=>{const[id,n]=x.split(':');return{id,n:n.replace('*',''),f:n.endsWith('*'),t:i?'receita':'despesa',b:0}}));
let S={tx:[],cats:DEF,theme:''},db,tab='Início',month=iso(new Date()).slice(0,7),F={q:'',cat:'',pay:'',de:'',ate:''};
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function load(){const o=indexedDB.open('mcf',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');db=await req(o);
 S=await req(db.transaction('s').objectStore('s').get('state'))||S;navigator.storage?.persist?.();render()}
function save(){const tr=db.transaction('s','readwrite');tr.objectStore('s').put(S,'state');tr.onerror=tr.onabort=()=>alert('Não foi possível salvar. Exporte um backup.');render()}
const cat=id=>S.cats.find(c=>c.id===id)?.n||(id?'Sem categoria':'Pagamento de fatura');
const sum=a=>a.reduce((s,x)=>s+Math.round(x.value*100),0)/100;
function stats(m){const a=S.tx.filter(x=>x.date.startsWith(m)),inc=sum(a.filter(x=>x.type==='receita')),ex=a.filter(x=>x.type==='despesa'),out=sum(ex),by={};
 ex.forEach(x=>by[x.cat]=sum([{value:by[x.cat]||0},x]));return{inc,out,ex,by,left:sum([{value:inc},{value:-out}]),top:Object.entries(by).sort((a,b)=>b[1]-a[1])}}
const balance=()=>sum(S.tx.map(x=>({value:x.type==='receita'?x.value:x.type==='despesa'&&x.pay==='Crédito'?0:-x.value})));
const card=(l,v)=>`<div class="card"><small>${l}</small><div><b>${v}</b></div></div>`;
const bar=p=>`<div class="bar"><i style="width:${Math.min(p,100)}%;${p>=80?'background:'+(p>100?'var(--r)':'#d99a00'):''}"></i></div>`;
const opts=(a,s)=>a.map(([v,n])=>`<option value="${esc(v)}"${v===s?' selected':''}>${esc(n)}</option>`).join('');
const row=x=>`<div class="card row" data-id="${x.id}"><div>${esc(x.desc)}<br><small>${br(x.date)}, ${esc(cat(x.cat))} ${x.pay}</small></div><b class="${x.type==='receita'?'':'d'}">${x.type==='receita'?'+':'−'} ${brl(x.value)}</b></div>`;
const monthInput=()=>`<input type="month" id="month" class="np" value="${month}" aria-label="Mês">`;
function budgets(s){return S.cats.filter(c=>c.b>0).map(c=>{const u=s.by[c.id]||0,p=u/c.b*100;return`<div class="card">${esc(c.n)}<br><small>${brl(u)} de ${brl(c.b)}. ${p>100?'⚠️ Passou '+brl(u-c.b):(p>=80?'⚠️ Atenção, resta ':'Resta ')+brl(c.b-u)}</small>${bar(p)}</div>`}).join('')}
function invoices(){const o={};S.tx.forEach(x=>{if(x.type==='fatura'||x.pay==='Crédito'&&x.type==='despesa'){const k=(x.card||'cartão').toLowerCase();o[k]=sum([{value:o[k]||0},{value:x.type==='fatura'?-x.value:x.value}])}});
 return Object.entries(o).map(([k,v])=>card('Fatura em aberto: '+esc(k),brl(v))).join('')}
const LOOK={gas:['⛽','#00897b'],alim:['🍴','#ef7d00'],super:['🛒','#7cb342'],dizimo:['🙏','#6a4fc3'],oferta:['💝','#d81b78'],igreja:['⛪','#8d6e63'],social:['🤝','#039be5'],familia:['👪','#e53935'],saude:['💊','#2e9e4f'],moradia:['🏠','#5e35b1'],agua:['💧','#0288d1'],energia:['💡','#f9a825'],net:['📶','#00acc1'],carro:['🚗','#26a69a'],compras:['🛍️','#3949ab'],cartao:['💳','#546e7a'],assin:['🔁','#ad1457'],lazer:['🎭','#ec407a'],viagem:['✈️','#1e88e5'],outros:['✳️','#757575']};
const look=id=>LOOK[id]||['🏷️','#607d8b'];
const views={
'Início'(){const s=stats(month),ids=s.top.map(t=>t[0]);
 const bars=s.top.map(([id,v])=>`<div class="col" data-go="${id}" style="height:${Math.max(18,v/s.top[0][1]*100)}%;background:${look(id)[1]}" aria-label="${esc(cat(id))}">${look(id)[0]}</div>`).join('');
 const list=s.top.map(([id,v])=>{const n=s.ex.filter(x=>x.cat===id).length;return`<div class="item" data-go="${id}"><span class="ic" style="background:${look(id)[1]}">${look(id)[0]}</span><div class="grow"><b>${esc(cat(id))}</b><br><small>${n} lançamento${n>1?'s':''}</small></div><div class="end"><b>${brl(v)}</b><br><small>${(v/s.out*100).toFixed(1).replace('.',',')}%</small></div><small>›</small></div>`}).join('');
 return`<div class="row"><h2>Meus gastos</h2>${monthInput()}</div>
 <div class="sum"><div><small>Saldo</small><b>${brl(balance())}</b></div><div><small>Entrou</small><b>${brl(s.inc)}</b></div><div><small>Sobrou</small><b>${brl(s.left)}</b></div></div>
 ${s.inc?`<small>${Math.round(s.out/s.inc*100)}% da renda consumida</small>${bar(s.out/s.inc*100)}`:''}
 ${ids.length?`<div class="chart">${bars}</div>`:'<p>Sem gastos neste mês. Toque no microfone e diga “gastei 25 reais de lanche”.</p>'}
 <div class="item"><div class="grow"><b>Todos os gastos</b><br><small>${s.ex.length} lançamento${s.ex.length===1?'':'s'}</small></div><div class="end"><b>${brl(s.out)}</b></div></div>
 ${ids.length?'<h3>Gastos por categoria</h3>'+list:''}${invoices()}${budgets(s)}<h2>Últimos lançamentos</h2>${[...S.tx].reverse().slice(0,5).map(row).join('')}`},
'Histórico'(){const a=S.tx.filter(x=>norm(x.desc).includes(norm(F.q))&&(!F.cat||x.cat===F.cat)&&(!F.pay||x.pay===F.pay)&&(!F.de||x.date>=F.de)&&(!F.ate||x.date<=F.ate)).sort((a,b)=>b.date.localeCompare(a.date));
 return`<h2>Histórico</h2><div class="g"><input data-f="q" placeholder="Buscar descrição" value="${esc(F.q)}"><select data-f="cat">${opts([['','Todas categorias'],...S.cats.map(c=>[c.id,c.n])],F.cat)}</select><label>De<input type="date" data-f="de" value="${F.de}"></label><label>Até<input type="date" data-f="ate" value="${F.ate}"></label><select data-f="pay">${opts(PAYS.map(p=>[p,p||'Todos pagamentos']),F.pay)}</select></div>${a.map(row).join('')||'<p>Nenhum lançamento com esses filtros.</p>'}`},
'Relatório'(){const s=stats(month),fix=sum(s.ex.filter(x=>S.cats.find(c=>c.id===x.cat)?.f));
 const col=i=>`hsl(${i*67%360} 55% 50%)`;let at=0;const pie=s.top.map(([,v],i)=>`${col(i)} ${at}% ${at+=v/s.out*100}%`);
 const tips=s.top.filter(([id,v])=>{const c=S.cats.find(c=>c.id===id);return c?.b&&v>c.b||['alim','lazer','compras','assin','viagem','outros'].includes(id)}).slice(0,3);
 const prev=[...Array(6)].map((_,i)=>{const[y,m]=month.split('-');return iso(new Date(y,m-1-i,1)).slice(0,7)}).map(m=>({m,...stats(m)})),max=Math.max(1,...prev.map(p=>p.out));
 return`<div class="row"><h2>Relatório de ${br(month)}</h2>${monthInput()}</div><div class="g">${card('Entrou',brl(s.inc))+card('Saiu',brl(s.out))+card('Sobrou',brl(s.left))+card('Maior gasto',s.top[0]?esc(cat(s.top[0][0])):'nenhum')+card('Gasolina',brl(s.by.gas||0))+card('Alimentação',brl(s.by.alim||0))+card('Dízimos e ofertas',brl((s.by.dizimo||0)+(s.by.oferta||0)))+card('Fixas',brl(fix))+card('Variáveis',brl(s.out-fix))}</div>
 <h2>Para onde foi</h2>${s.out?`<div class="pie" style="background:conic-gradient(${pie})"></div>`:'<p>Sem gastos neste mês.</p>'}${s.top.map(([id,v],i)=>`<div class="row"><span><span style="color:${col(i)}">●</span> ${esc(cat(id))}</span><span>${brl(v)} (${Math.round(v/s.out*100)}%)</span></div>`).join('')}
 <h2>Onde dá para reduzir</h2>${tips.map(([id,v])=>`<p>${esc(cat(id))}: cortar 10% economiza ${brl(v*.1)}.</p>`).join('')||'<p>Nada em destaque.</p>'}
 <h2>Últimos 6 meses (gastos)</h2>${prev.map(p=>`<div class="card"><div class="row"><span>${br(p.m)}</span><span>${brl(p.out)}</span></div>${bar(p.out/max*79)}<small>Entrou ${brl(p.inc)}, sobrou ${brl(p.left)}</small></div>`).join('')}
 <div class="g np"><button id="csv">Exportar CSV</button><button onclick="print()">Imprimir / PDF</button></div>`},
'Ajustes'(){return`<h2>Categorias e orçamentos</h2><small>Orçamento mensal em R$. Marque “fixa” para despesas fixas.</small>${S.cats.map(c=>`<div class="card" data-c="${c.id}"><div class="row"><input data-k="n" value="${esc(c.n)}" aria-label="Nome"><button data-del class="d" aria-label="Excluir">✕</button></div>${c.t==='despesa'?`<div class="row"><input data-k="b" type="number" inputmode="decimal" placeholder="Orçamento" value="${c.b||''}"><label><input data-k="f" type="checkbox"${c.f?' checked':''} style="display:inline;width:auto"> fixa</label></div>`:'<small>Receita</small>'}</div>`).join('')}
 <div class="g"><button data-new="despesa">+ Despesa</button><button data-new="receita">+ Receita</button></div><h2>Seus dados</h2><div class="g"><button id="bk" class="p">Exportar backup</button><button id="theme">Tema claro/escuro</button></div><label>Restaurar backup<input type="file" id="restore" accept=".json"></label>`}};
function render(){document.documentElement.dataset.theme=S.theme||'light';
 $('#app').innerHTML=views[tab]();$('#nav').innerHTML=Object.keys(views).map(k=>`<button class="${k===tab?'sel':''}">${k}</button>`).join('')}
function edit(x){const d=$('#dlg'),i=(l,k,t,extra='')=>`<label>${l}<input name="${k}" type="${t}" value="${esc(x[k])}" ${extra}></label>`;
 d.innerHTML=`<form method="dialog"><h2>${x.id?'Detalhes do lançamento':'Confira antes de salvar'}</h2><label>Tipo<select name="type">${opts([['despesa','Despesa'],['receita','Receita'],['fatura','Pagamento de fatura']],x.type)}</select></label>${i('Valor (R$)','value','number','step="0.01" min="0.01" inputmode="decimal" required')}<label>Categoria<select name="cat"></select></label>${i('Descrição','desc','text','required')}${i('Data','date','date','required')}<label>Pagamento<select name="pay">${opts(PAYS.map(p=>[p,p||'Não informado']),x.pay)}</select></label>${i('Cartão','card','text','placeholder="Ex.: Nubank"')}
 <div class="g"><button value="ok" class="p">Salvar</button><button value="no" formnovalidate>Cancelar</button></div>${x.id?'<p><button value="del" class="d" formnovalidate>Excluir lançamento</button></p>':''}</form>`;
 const f=d.firstChild,fill=()=>f.cat.innerHTML=opts(S.cats.filter(c=>c.t===f.type.value).map(c=>[c.id,c.n]),x.cat);fill();f.type.onchange=fill;
 f.onsubmit=e=>{const a=e.submitter.value;
  if(a==='ok'){const n={...x,...Object.fromEntries(new FormData(f))};n.value=+n.value;n.cat=n.cat||'';n.card=n.card.trim().toLowerCase();
   if(x.id)S.tx=S.tx.map(t=>t.id===x.id?n:t);else S.tx.push({...n,id:Date.now()});month=n.date.slice(0,7);save()}
  if(a==='del'&&confirm('Excluir este lançamento?')){S.tx=S.tx.filter(t=>t.id!==x.id);save()}};
 d.returnValue='';d.showModal()}
function typed(msg=''){const d=$('#dlg');d.innerHTML=`<form method="dialog"><h2>Diga ou digite</h2><p><small>${msg} No iPhone, você também pode usar o microfone do teclado.</small></p><label>Frase<input name="s" placeholder="Gastei 80 reais de gasolina" autofocus></label><div class="g"><button value="ok" class="p">Continuar</button><button value="no">Cancelar</button></div></form>`;
 d.firstChild.onsubmit=e=>{const s=e.target.s.value;if(e.submitter.value==='ok'&&s.trim())setTimeout(()=>edit(parse(s,S.cats)))};d.showModal()}
let rec;
$('#mic').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(rec)return rec.stop();if(!R)return typed('Reconhecimento de voz indisponível aqui.');
 let got=false,failed=false;rec=new R();rec.lang='pt-BR';$('#mic').classList.add('on');
 const end=()=>{rec=null;$('#mic').classList.remove('on')};
 rec.onresult=e=>{got=true;edit(parse(e.results[0][0].transcript,S.cats))};rec.onerror=()=>failed=true;
 rec.onend=()=>{end();if(!got)typed(failed?'Não consegui usar a voz.':'Não ouvi nada.')};
 try{rec.start()}catch{end();typed('Não consegui usar a voz.')}};
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
document.onclick=e=>{const b=e.target.closest('button'),r=e.target.closest('[data-id]');
 const go=e.target.closest('[data-go]');if(go){const[y,m]=month.split('-');F={q:'',cat:go.dataset.go,pay:'',de:month+'-01',ate:iso(new Date(y,m,0))};tab='Histórico';render();scrollTo(0,0);return}
 if(r)return edit(S.tx.find(t=>t.id==r.dataset.id));if(!b)return;
 if(b.closest('#nav')){tab=b.textContent;render()}
 if(b.id==='csv'){const q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
  download(`relatorio-${month}.csv`,'\ufeff'+['Data;Tipo;Categoria;Descrição;Pagamento;Cartão;Valor',...stats(month)&&S.tx.filter(x=>x.date.startsWith(month)).map(x=>[br(x.date),x.type,cat(x.cat),x.desc,x.pay,x.card,x.value.toFixed(2).replace('.',',')].map(q).join(';'))].join('\n'),'text/csv')}
 if(b.id==='bk')download(`backup-financeiro-${iso(new Date())}.json`,JSON.stringify(S),'application/json');
 if(b.id==='theme'){S.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save()}
 if(b.dataset.new){const n=prompt('Nome da categoria');if(n?.trim()){S.cats.push({id:'u'+Date.now(),n:n.trim(),t:b.dataset.new,b:0});save()}}
 if('del'in b.dataset){const id=b.closest('[data-c]').dataset.c;if(['outros','orec'].includes(id))return alert('Esta categoria é a reserva e não pode ser excluída.');
  if(confirm('Excluir categoria? Os lançamentos vão para “Outros”.')){const c=S.cats.find(c=>c.id===id);S.tx.forEach(t=>{if(t.cat===id)t.cat=c.t==='receita'?'orec':'outros'});S.cats=S.cats.filter(c=>c.id!==id);save()}}};
document.onchange=async e=>{const t=e.target;
 if(t.closest('dialog'))return;
 if(t.id==='month'&&t.value){month=t.value;render()}
 if(t.dataset.f){F[t.dataset.f]=t.value;render()}
 if(t.dataset.k){const c=S.cats.find(c=>c.id===t.closest('[data-c]').dataset.c),k=t.dataset.k;c[k]=k==='f'?t.checked:k==='b'?+t.value:t.value.trim()||c.n;save()}
 if(t.id==='restore'){try{const d=JSON.parse(await t.files[0].text());
  if(!Array.isArray(d.cats)||!d.tx.every(x=>typeof x.value==='number'&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&Number.isInteger(x.id)&&PAYS.includes(x.pay))||!d.cats.every(c=>/^\w+$/.test(c.id)))throw 0;
  if(confirm('Substituir os dados atuais pelo backup?')){S=d;save()}}catch{alert('Arquivo de backup inválido.')}}};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
load().catch(()=>$('#app').textContent='Não foi possível abrir o armazenamento. Saia do modo privado e recarregue.');
