const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const RULES=[['dizimo','dizimo'],['oferta','oferta'],['gas','gasolina|combustivel|abasteci|etanol|alcool|diesel'],
['carro','oficina|mecanico|pneu|oleo|carro|estacionamento|ipva'],['super','supermercado|mercado|feira|acougue'],
['alim','lanche|almoc|jantar|janta|restaurante|pizza|padaria|cafe|comida|ifood'],['saude','farmacia|remedio|medico|consulta|dentista|exame'],
['agua','agua'],['energia','energia|luz'],['net','internet|telefone|celular'],['moradia','aluguel|condominio|moradia|iptu'],
['assin','assinatura|netflix|spotify'],['viagem','viagem|passagem|hotel|hospedagem'],['lazer','cinema|lazer|passeio|parque'],
['social','doacao|acao social|cesta basica'],['igreja','igreja|ministerio|congresso'],['compras','roupa|sapato|tenis|comprei'],['familia','esposa|marido|filh|familia|mae|pai']];
const has=(t,w)=>new RegExp('\\b('+w+')').test(t);
function parse(text,cats=[],today=new Date()){
 let t=norm(text),d=new Date(today),m;
 if(/anteontem/.test(t))d.setDate(d.getDate()-2);else if(/\bontem/.test(t))d.setDate(d.getDate()-1);
 else if(m=t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/)){d=new Date(m[3]||d.getFullYear(),m[2]-1,m[1]);t=t.replace(m[0],' ')}
 else if(m=t.match(/\bdia (\d{1,2})\b/)){d.setDate(+m[1]);t=t.replace(m[0],' ')}
 const num='(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{1,2}))?';
 m=t.match(new RegExp('r\\$\\s*'+num))||t.match(new RegExp(num+'\\s*(?:mil )?(?:reais|real|conto)'))||t.match(new RegExp(num));
 let v=0;
 if(m){v=+(m[1].replace(/\./g,'')+'.'+(m[2]||0));
  if(new RegExp(m[1]+'\\s*mil\\b').test(t))v*=1000;
  const c=t.match(/e (\d{1,2}) centavos/);if(c)v+=c[1]/100}
 const pay=/pix/.test(t)?'Pix':/credito|no cartao(?! de debito)/.test(t)&&!/debito/.test(t)?'Crédito':/debito/.test(t)?'Débito':/dinheiro|especie/.test(t)?'Dinheiro':/transfer|\bted\b/.test(t)?'Transferência':'';
 const type=/fatura/.test(t)&&/pagu|pagam|quitei/.test(t)?'fatura':/recebi|ganhei|entrou|salario|me pagaram|vendi/.test(t)?'receita':'despesa';
 const card=(t.match(/nubank|inter|itau|bradesco|santander|caixa|c6|banco do brasil|will|neon/)||[''])[0];
 let cat='';
 if(type==='receita')cat=/salario/.test(t)?'salario':/instala|eletric/.test(t)?'eletrica':/ministeri|preg|igreja/.test(t)?'minist':/transfer|pix/.test(t)?'transf':/servico|bico/.test(t)?'extra':'orec';
 else if(type==='despesa'){
  const own=cats.find(c=>c.id.startsWith('u')&&c.t==='despesa'&&t.includes(norm(c.n)));
  cat=own?own.id:(RULES.find(r=>has(t,r[1]))||[/cartao/.test(t)&&/anuidade|juros/.test(t)?'cartao':'outros'])[0];
 }
 return{type,value:v,cat,pay,card:pay==='Crédito'||type==='fatura'?card:'',date:iso(d),desc:text.trim().replace(/\.$/,'')};
}
if(typeof module!=='undefined')module.exports={parse,iso,norm};
