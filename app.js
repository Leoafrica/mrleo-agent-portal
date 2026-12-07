(() => {
const SUPABASE_URL='https://boroytbohktoelzsaefh.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJvcm95dGJvaGt0b2VsenNhZWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MjI0NTIsImV4cCI6MjExMTk5ODQ1Mn0.qHpdilygVCoOmXaRyAk61sK9JGjlRofgsfJL2xQGpFg';
const API_URL=SUPABASE_URL+'/functions/v1/agent-portal-api';
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
function showLogin(){$('login-view').hidden=false;$('dashboard-view').hidden=true;}
function showDashboard(){$('login-view').hidden=true;$('dashboard-view').hidden=false;}
function escapeText(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
async function agentAction(session,action){const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token},body:JSON.stringify({action})});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.error||'Unable to load your agent account.');return data;}
async function loadDashboard(session){const data=await agentAction(session,'overview');$('agent-name').textContent=data.agent.name||'Agent';$('agent-email').textContent=data.agent.email||'';$('customers-count').textContent=data.stats.customers??0;$('numbers-count').textContent=data.stats.assignedNumbers??0;renderCustomers(data.customers||[]);}
function renderCustomers(rows){$('customer-list').innerHTML=rows.length?rows.map(item=>'<article class="customer-row"><div><b>'+escapeText(item.full_name||'Customer')+'</b><span>'+escapeText(item.email||'')+'</span><span>'+(item.country_code?'Country: '+escapeText(item.country_code):'Customer account')+' · Joined '+(item.created_at?new Date(item.created_at).toLocaleDateString():'—')+'</span></div><div class="customer-meta"><strong>'+Number(item.assigned_numbers||0)+'</strong><small>Assigned numbers</small></div></article>').join(''):'<div class="muted">No customers have been assigned to your account yet.</div>';}
let activeUserId=null;
async function enter(session){if(!session?.user?.id||activeUserId===session.user.id)return;activeUserId=session.user.id;showDashboard();$('login-error').textContent='';try{await loadDashboard(session);}catch(error){activeUserId=null;showLogin();$('login-error').textContent=error.message||'Unable to sign in.';if(/not registered|suspended|already linked|access/i.test(error.message||''))await client.auth.signOut();}}
$('login-form').addEventListener('submit',async event=>{event.preventDefault();const button=$('login-button');button.disabled=true;button.textContent='Signing in…';$('login-error').textContent='';try{const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim().toLowerCase(),password:$('password').value});if(error)throw error;await enter(data.session);}catch(error){$('login-error').textContent=error.message||'Sign-in failed.';}finally{button.disabled=false;button.textContent='Sign in securely';}});
$('create-account-button').addEventListener('click',async()=>{const email=$('email').value.trim().toLowerCase(),password=$('password').value;const button=$('create-account-button');$('login-error').textContent='';if(!email||!password){$('login-error').textContent='Enter your registered agent email and choose a password first.';return;}if(password.length<8){$('login-error').textContent='Use a password with at least 8 characters.';return;}button.disabled=true;button.textContent='Creating account…';try{const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin}});if(error)throw error;if(data.session){await enter(data.session);}else{$('login-error').textContent='Account created. Check your email to confirm it, then sign in here.';}}catch(error){$('login-error').textContent=error.message||'Unable to create your account.';}finally{button.disabled=false;button.textContent='Create agent account';}});
const menu=$('agent-menu'),backdrop=$('menu-backdrop'),menuToggle=$('menu-toggle');
function closeMenu(){menu.classList.remove('open');menu.setAttribute('aria-hidden','true');backdrop.hidden=true;menuToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');}
function openMenu(){menu.classList.add('open');menu.setAttribute('aria-hidden','false');backdrop.hidden=false;menuToggle.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');}
menuToggle.addEventListener('click',openMenu);
$('menu-close').addEventListener('click',closeMenu);
backdrop.addEventListener('click',closeMenu);
menu.querySelectorAll('[data-target]').forEach(button=>button.addEventListener('click',()=>{menu.querySelectorAll('.menu-item').forEach(item=>item.classList.remove('active'));button.classList.add('active');const target=$(button.dataset.target);if(target)target.scrollIntoView({behavior:'smooth',block:'start'});closeMenu();}));
async function signOut(){closeMenu();await client.auth.signOut();activeUserId=null;showLogin();}
$('signout-button').addEventListener('click',signOut);
$('menu-signout').addEventListener('click',signOut);
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'&&session)enter(session);if(event==='SIGNED_OUT'){activeUserId=null;showLogin();}});
client.auth.getSession().then(({data})=>data.session?enter(data.session):showLogin());
})();