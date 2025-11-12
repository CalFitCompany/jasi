// Cal.Fit enhanced — app.js (dark, polished, functional)
const USERS_KEY = 'calfit_users';
const CURRENT_KEY = 'calfit_currentUser';

const qs = sel => document.querySelector(sel);
const qsa = sel => document.querySelectorAll(sel);

let users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
let currentUser = JSON.parse(localStorage.getItem(CURRENT_KEY) || 'null');

// DOM refs
const loginBtn = qs('#loginBtn');
const loginModal = qs('#loginModal');
const closeLogin = qs('#closeLogin');
const tabLogin = qs('#tabLogin');
const tabRegister = qs('#tabRegister');
const formLogin = qs('#formLogin');
const formRegister = qs('#formRegister');
const payModal = qs('#payModal');
const closePay = qs('#closePay');
const confirmPay = qs('#confirmPay');
const cancelPay = qs('#cancelPay');
const payTitle = qs('#payTitle');
const payDesc = qs('#payDesc');

const formAvaliacao = qs('#formAvaliacao');
const tabelaBody = qs('#historicoTabela tbody');
const profilePicDisplay = qs('#profilePicDisplay');
const welcomeUser = qs('#welcomeUser');
const userPlanLabel = qs('#userPlan');

const planButtons = qsa('.planBtn');
const simulatePayment = qs('#simulatePayment');

const ctxPeso = qs('#graficoProgresso').getContext('2d');
const ctxIMC = qs('#graficoIMC').getContext('2d');
let chartPeso, chartIMC;

// utility
const saveUsers = ()=> localStorage.setItem(USERS_KEY, JSON.stringify(users));
const saveCurrent = ()=> localStorage.setItem(CURRENT_KEY, JSON.stringify(currentUser));
const reloadState = ()=> { users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); currentUser = JSON.parse(localStorage.getItem(CURRENT_KEY) || 'null'); };

// UI init
function openLogin(){ loginModal.style.display='flex'; tabLogin.classList.add('active'); tabRegister.classList.remove('active'); formLogin.style.display='block'; formRegister.style.display='none'; }
function closeModal(mod){ mod.style.display='none'; }
loginBtn.addEventListener('click', ()=> { if(currentUser) { if(confirm('Sair da conta?')){ currentUser=null; saveCurrent(); updateUI(); } } else openLogin(); });
closeLogin.addEventListener('click', ()=> closeModal(loginModal));
closePay.addEventListener('click', ()=> closeModal(payModal));
cancelPay.addEventListener('click', ()=> closeModal(payModal));

tabLogin.addEventListener('click', ()=> { tabLogin.classList.add('active'); tabRegister.classList.remove('active'); formLogin.style.display='block'; formRegister.style.display='none'; });
tabRegister.addEventListener('click', ()=> { tabRegister.classList.add('active'); tabLogin.classList.remove('active'); formLogin.style.display='none'; formRegister.style.display='block'; });

// auth
formRegister.addEventListener('submit', e=>{ e.preventDefault(); const nome = qs('#nomeReg').value.trim(); const email = qs('#emailReg').value.trim().toLowerCase(); const senha = qs('#senhaReg').value; const fotoFile = qs('#fotoReg').files[0]; if(!nome||!email||!senha) return alert('Preencha todos os campos'); if(users.find(u=>u.email===email)) return alert('Email já cadastrado'); const createUser = (foto)=>{ const newUser = {nome,email,senha,foto:foto||' ',progresso:[],plan:null}; users.push(newUser); saveUsers(); currentUser=newUser; saveCurrent(); updateUI(); closeModal(loginModal); alert('Conta criada e logado'); }; if(fotoFile){ const reader=new FileReader(); reader.onload=()=> createUser(reader.result); reader.readAsDataURL(fotoFile); } else createUser(''); });

formLogin.addEventListener('submit', e=>{ e.preventDefault(); const email = qs('#emailLogin').value.trim().toLowerCase(); const senha = qs('#senhaLogin').value; const user = users.find(u=>u.email===email && u.senha===senha); if(!user) return alert('Email ou senha incorretos'); currentUser = user; saveCurrent(); updateUI(); closeModal(loginModal); alert('Logado com sucesso'); });

// progress
formAvaliacao.addEventListener('submit', e=>{ e.preventDefault(); reloadState(); if(!currentUser) return alert('Faça login para registrar o progresso'); const data = qs('#data').value; const peso = parseFloat(qs('#peso').value); const alturaCm = parseFloat(qs('#altura').value); if(!data||!peso||!alturaCm) return alert('Preencha data, peso e altura'); const altura = alturaCm/100; const imc = Number((peso/(altura*altura)).toFixed(2)); const observacoes = qs('#observacoes').value||''; currentUser.progresso = currentUser.progresso||[]; currentUser.progresso.push({data,peso,altura,imc,observacoes}); users = users.map(u=>u.email===currentUser.email?currentUser:u); saveUsers(); saveCurrent(); updateUI(); formAvaliacao.reset(); alert('Avaliação salva'); });

function renderTable(){ tabelaBody.innerHTML=''; reloadState(); if(!currentUser||!currentUser.progresso) return; const sorted = currentUser.progresso.slice().sort((a,b)=> new Date(b.data)-new Date(a.data)); sorted.forEach((p,i)=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${p.data}</td><td>${p.peso}</td><td>${(p.altura*100).toFixed(1)}</td><td>${p.imc}</td><td>${p.observacoes||''}</td><td><button class='btn secondary' data-action='edit' data-i='${i}'>Editar</button> <button class='btn' data-action='del' data-i='${i}'>Excluir</button></td>`; tabelaBody.appendChild(tr); }); }
// table actions
tabelaBody.addEventListener('click', e=>{ const btn = e.target.closest('button'); if(!btn) return; const action = btn.dataset.action; const i = Number(btn.dataset.i); reloadState(); if(!currentUser) return; const sorted = currentUser.progresso.slice().sort((a,b)=> new Date(b.data)-new Date(a.data)); const item = sorted[i]; if(action==='del'){ if(!confirm('Excluir avaliação?')) return; const idxOrig = currentUser.progresso.indexOf(item); if(idxOrig>-1) currentUser.progresso.splice(idxOrig,1); users = users.map(u=>u.email===currentUser.email?currentUser:u); saveUsers(); saveCurrent(); updateUI(); } if(action==='edit'){ // populate and remove original
  qs('#data').value = item.data; qs('#peso').value = item.peso; qs('#altura').value = (item.altura*100).toFixed(1); qs('#observacoes').value = item.observacoes; const idxOrig = currentUser.progresso.indexOf(item); if(idxOrig>-1) currentUser.progresso.splice(idxOrig,1); users = users.map(u=>u.email===currentUser.email?currentUser:u); saveUsers(); saveCurrent(); updateUI(); } });

// charts
function buildCharts(){ const d = loadData(); chartPeso = new Chart(ctxPeso,{type:'line',data:{labels:d.datas,datasets:[{label:'Peso (kg)',data:d.pesos,borderColor:getComputedStyle(document.documentElement).getPropertyValue('--accent')||'#29d07d',borderWidth:2,fill:false,tension:0.3}]},options:{responsive:true}}); chartIMC = new Chart(ctxIMC,{type:'line',data:{labels:d.datas,datasets:[{label:'IMC',data:d.imcs,borderColor:getComputedStyle(document.documentElement).getPropertyValue('--accent-2')||'#1bb163',borderWidth:2,fill:false,tension:0.3}]},options:{responsive:true}}); }
function updateCharts(){ const d=loadData(); if(!chartPeso) return buildCharts(); chartPeso.data.labels=d.datas; chartPeso.data.datasets[0].data=d.pesos; chartPeso.update(); chartIMC.data.labels=d.datas; chartIMC.data.datasets[0].data=d.imcs; chartIMC.update(); }
function loadData(){ reloadState(); if(!currentUser||!currentUser.progresso) return {datas:[],pesos:[],imcs:[]}; const p = currentUser.progresso.slice().sort((a,b)=> new Date(a.data)-new Date(b.data)); return {datas:p.map(x=>x.data),pesos:p.map(x=>x.peso),imcs:p.map(x=>x.imc)}; }

// update UI
function updateUI(){ reloadState(); if(currentUser){ welcomeUser.textContent = `Bem-vindo(a), ${currentUser.nome}`; userPlanLabel.textContent = currentUser.plan?`Plano: ${currentUser.plan}`:''; if(currentUser.foto && currentUser.foto.trim()) { profilePicDisplay.src = currentUser.foto; profilePicDisplay.style.display='block'; } else profilePicDisplay.style.display='none'; loginBtn.textContent='Sair'; } else { welcomeUser.textContent=''; userPlanLabel.textContent=''; loginBtn.textContent='Login'; }
 renderTable(); updateCharts(); }

// plans / payment simulation
planButtons.forEach(b=> b.addEventListener('click', ()=>{ const plan = b.closest('.plan').dataset.plan; const price = b.closest('.plan').dataset.price; payTitle.textContent = `Assinar ${plan}`; payDesc.textContent = `Confirmar assinatura do plano ${plan} por R$${Number(price).toFixed(2)}/mês`; payModal.style.display='flex'; payModal.dataset.pendingPlan = plan; }));
confirmPay.addEventListener('click', ()=>{ const plan = payModal.dataset.pendingPlan; reloadState(); if(!currentUser) { alert('Faça login antes de assinar'); closeModal(payModal); openLogin(); return; } currentUser.plan = plan; users = users.map(u=>u.email===currentUser.email?currentUser:u); saveUsers(); saveCurrent(); updateUI(); closeModal(payModal); alert(`Plano ${plan} ativado`); });
simulatePayment.addEventListener('click', ()=>{ reloadState(); if(!currentUser) { alert('Faça login para simular pagamento'); openLogin(); return; } const choice = prompt('Qual plano deseja simular? (FitStart / CalBurn / MindFit)', 'MindFit'); if(!choice) return; currentUser.plan = choice; users = users.map(u=>u.email===currentUser.email?currentUser:u); saveUsers(); saveCurrent(); updateUI(); alert(`Simulação: plano ${choice} ativado`); });

// initial
document.addEventListener('DOMContentLoaded', ()=>{ // build charts after DOM and Chart.js ready
 buildCharts(); updateUI(); });
