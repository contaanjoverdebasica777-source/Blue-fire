// Amigos e equipe (precisa estar logado com Discord)
(()=>{
const $=i=>document.getElementById(i);
const el=(tag,txt,fn)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(fn)e.onclick=fn;return e};
document.head.insertAdjacentHTML('beforeend',`<style>#soc,#conv{position:fixed;z-index:130;color:#fff;font:700 14px system-ui;background:linear-gradient(160deg,#0c2a78,#050b2a 70%);border:2px solid #49c8ff;border-radius:6px 18px;box-shadow:0 0 30px #1d8cff99;padding:14px;left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,86vw);max-height:84vh;overflow:auto}
@media(orientation:portrait){#soc,#conv{transform:translate(-50%,-50%) rotate(90deg);max-height:84vw;width:min(340px,80vh)}}
#soc[hidden],#conv[hidden]{display:none}
#soc button,#conv button{position:static;width:auto;height:auto;border-radius:8px;border:1px solid #9be8ff;background:#0b46b8;color:#fff;font:800 13px system-ui;padding:7px 12px;margin-left:6px}
#soc input{width:55%;padding:7px;border-radius:8px;border:1px solid #49c8ff;background:#030820;color:#fff;text-transform:uppercase;user-select:text;-webkit-user-select:text}
#conv .l{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}#conv .l span{width:100%;text-align:center}
#soc .l{display:flex;align-items:center;margin-top:8px}#soc .l span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}</style>`);
const painel=el('div'),conv=el('div');painel.id='soc';conv.id='conv';painel.hidden=conv.hidden=true;document.body.append(painel,conv);
let sb,eu,canal,codigo='',amigos=[],online=new Set(),equipe=null,aviso=''; // equipe={lider,membros:[{id,nome,vis}]}
const meu=()=>({id:eu.id,nome:eu.usuario,vis:window.meuVisual?window.meuVisual():null});
const manda=(ev,d)=>canal.send({type:'broadcast',event:ev,payload:{...d,de:eu.id}});
const lidero=()=>equipe&&equipe.lider===eu.id;
const ehAmigo=id=>amigos.some(a=>a.aceito&&a.id===id);
const noMenu=()=>$('mn')&&!$('mn').hidden&&!($('bp')&&!$('bp').hidden);
function mostra(){window.equipeMenu&&window.equipeMenu(equipe?equipe.membros.filter(m=>m.id!==eu.id):[]);desenha()}
function publica(avisar){manda('equipe',{lider:eu.id,membros:equipe.membros,avisar});if(equipe.membros.length<2)equipe=null;mostra()}
function sair(){if(!equipe)return;
 if(lidero()){const ids=equipe.membros.map(m=>m.id);equipe.membros=[meu()];publica(ids)}
 else{manda('sair',{para:equipe.lider});equipe=null;mostra()}}
async function carrega(){
 const r=await sb.from('amigos').select('de,para,aceito');if(r.error)return;
 const ids=r.data.map(a=>a.de===eu.id?a.para:a.de),p=ids.length?await sb.from('perfis').select('user_id,nome').in('user_id',ids):{data:[]};
 amigos=r.data.map(a=>{const id=a.de===eu.id?a.para:a.de;return{id,aceito:a.aceito,pediu:a.para===eu.id,nome:((p.data||[]).find(x=>x.user_id===id)||{}).nome||'Jogador'}});desenha()}
async function adiciona(cod){
 const p=await sb.from('perfis').select('user_id').eq('codigo',cod.trim().toUpperCase()).maybeSingle();
 if(!p.data||p.data.user_id===eu.id)aviso='Código não encontrado';
 else if(amigos.some(a=>a.id===p.data.user_id))aviso='Já está na sua lista';
 else{const r=await sb.from('amigos').insert({para:p.data.user_id});aviso=r.error?'Tente de novo':'Pedido enviado';if(!r.error)manda('amizade',{para:p.data.user_id})}
 carrega()}
function linha(nome,...botoes){const d=el('div');d.className='l';d.append(el('span',nome),...botoes);return d}
function desenha(){if(painel.hidden)return;painel.textContent='';
 painel.append(linha('Amigos',el('button','✕',()=>painel.hidden=true)));
 if(!eu){painel.append(el('p','Entre com o Discord para usar amigos e equipe.'));return}
 const i=el('input');i.placeholder='Código do amigo';i.maxLength=8;
 painel.append(linha('Seu código: '+codigo),linha('',i,el('button','Adicionar',()=>adiciona(i.value))));
 if(aviso)painel.append(el('p',aviso));
 for(const a of amigos){const on=online.has(a.id),na=equipe&&equipe.membros.some(m=>m.id===a.id),b=[];
  if(!a.aceito&&a.pediu)b.push(el('button','Aceitar',async()=>{await sb.from('amigos').update({aceito:true}).eq('de',a.id).eq('para',eu.id);manda('amizade',{para:a.id});carrega()}));
  else if(a.aceito&&on&&!na&&(!equipe||lidero()&&equipe.membros.length<4))b.push(el('button','Convidar',e=>{manda('convite',{para:a.id,nome:eu.usuario});e.target.textContent='Convidado';e.target.disabled=true}));
  painel.append(linha(a.nome+(a.aceito?(na?' · na equipe':on?' · online':' · offline'):a.pediu?' · quer ser seu amigo':' · pedido enviado'),...b))}
 if(equipe)painel.append(linha('Equipe: '+equipe.membros.length+'/4',el('button','Sair da equipe',sair)))}
const ouve=(ev,fn)=>canal.on('broadcast',{event:ev},({payload:d})=>fn(d));
async function liga(){
 sb=window.nuvem.sb;eu=window.nuvem;
 await sb.from('perfis').upsert({user_id:eu.id,nome:String(eu.usuario).slice(0,32)});
 codigo=((await sb.from('perfis').select('codigo').eq('user_id',eu.id).single()).data||{}).codigo||'';
 await carrega();
 canal=sb.channel('bluefire:social',{config:{presence:{key:eu.id},broadcast:{self:false}}});
 canal.on('presence',{event:'sync'},()=>{online=new Set(Object.keys(canal.presenceState()));
  if(equipe){if(!online.has(equipe.lider)){equipe=null;mostra()}else if(lidero()&&equipe.membros.some(m=>!online.has(m.id))){equipe.membros=equipe.membros.filter(m=>online.has(m.id));publica()}}desenha()});
 ouve('amizade',d=>{if(d.para===eu.id)carrega()});
 ouve('convite',d=>{if(d.para!==eu.id||!ehAmigo(d.de)||!noMenu())return;conv.textContent='';
  conv.append(linha(d.nome+' te chamou para a equipe',el('button','Entrar',()=>{conv.hidden=true;sair();equipe={lider:d.de,membros:[]};manda('aceito',{para:d.de,m:meu()})}),el('button','Agora não',()=>conv.hidden=true)));conv.hidden=false});
 ouve('aceito',d=>{if(d.para!==eu.id||!ehAmigo(d.de)||equipe&&!lidero())return;
  if(!equipe)equipe={lider:eu.id,membros:[meu()]};
  if(equipe.membros.length<4&&!equipe.membros.some(m=>m.id===d.de))equipe.membros.push({...d.m,id:d.de});publica([d.de])});
 ouve('equipe',d=>{if(!equipe||equipe.lider!==d.lider||d.de!==d.lider)return;
  equipe=d.membros.length>1&&d.membros.some(m=>m.id===eu.id)?{lider:d.lider,membros:d.membros}:null;mostra()});
 ouve('sair',d=>{if(d.para!==eu.id||!lidero())return;const ids=equipe.membros.map(m=>m.id);equipe.membros=equipe.membros.filter(m=>m.id!==d.de);publica(ids)});
 // o líder chamou para jogar
 ouve('ir',d=>{if(!equipe||d.de!==equipe.lider||!noMenu())return;window.filaEquipe={g:d.de,q:d.q,t:d.t};
  $('mn4').click();document.querySelector('#mn [data-a="j"]').click()});
 canal.subscribe(s=>{if(s==='SUBSCRIBED')canal.track({})});
}
// líder aperta Jogar no 4v4: leva a equipe junto
addEventListener('click',e=>{if(!e.isTrusted||!e.target.closest||!e.target.closest('#mn [data-a="j"]'))return;
 window.filaEquipe=null;if(!lidero()||!$('mntr').textContent.includes('4v4'))return;
 window.filaEquipe={g:eu.id,q:equipe.membros.length,t:Date.now()};manda('ir',window.filaEquipe)},true);
// usa o ícone de amigos que já existe no topo do menu
addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#mn [aria-label="Amigos"]'))return;
 e.stopPropagation();painel.hidden=false;aviso='';desenha();if(eu)carrega()},true);
const espera=setInterval(()=>{if(window.nuvem){clearInterval(espera);liga().catch(e=>console.error('social',e))}},700);
})();
