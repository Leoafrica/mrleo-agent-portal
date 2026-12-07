(() => {
const SUPABASE_URL='https://boroytbohktoelzsaefh.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJvcm95dGJvaGt0b2VsenNhZWZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MjI0NTIsImV4cCI6MjExMTk5ODQ1Mn0.qHpdilygVCoOmXaRyAk61sK9JGjlRofgsfJL2xQGpFg';
const API_URL=SUPABASE_URL+'/functions/v1/agent-portal-api';
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
function showLogin(){$('login-view').hidden=false;$('dashboard-view').hidden=true;}
function showDashboard(){$('login-view').hidden=true;$('dashboard-view').hidden=false;showPage('dashboard-page');}
function showPage(id){document.querySelectorAll('.portal-page').forEach(page=>page.hidden=page.id!==id);document.querySelectorAll('.menu-item').forEach(item=>item.classList.toggle('active',item.dataset.target===id));}
function escapeText(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function money(value){return String.fromCharCode(36)+Number(value||0).toFixed(2);}
async function agentAction(session,action,extra={}){const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...extra})});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.error||'Unable to load your agent account.');return data;}
function renderAgentProfile(agent){const name=agent.name||'Agent';$('agent-name').textContent=name;$('agent-email').textContent=agent.email||'';$('profile-display-name').textContent=name;$('profile-avatar').textContent=name.trim().charAt(0).toUpperCase()||'A';$('profile-name').value=name;$('profile-email').value=agent.email||'';$('profile-status').textContent=(agent.status||'active')==='active'?'Active account':'Account '+(agent.status||'unknown');}
function renderFinance(finance={}){const otps=Number(finance.total_otps||0),earned=money(finance.total_earned_usd),available=money(finance.available_usd);$('earnings-otp-count').textContent=otps.toLocaleString();$('earnings-total').textContent=earned;$('earnings-available').textContent=available;$('earnings-rate').textContent=String.fromCharCode(36)+(Math.floor(Number(finance.commission_usd_per_otp||0)*10000)/10000).toFixed(4);$('dashboard-available').textContent=available;$('dashboard-earned').textContent=earned;$('dashboard-otp-count').textContent=otps.toLocaleString();$('payout-amount').max=Number(finance.available_usd||0).toFixed(2);}
function renderCustomers(rows){$('customer-list').innerHTML=rows.length?rows.map(item=>'<article class="customer-row"><div><b>'+escapeText(item.full_name||'Customer')+'</b><span>'+escapeText(item.email||'')+'</span><span>'+(item.country_code?'Country: '+escapeText(item.country_code):'Customer account')+' · '+Number(item.otp_count||0)+' OTPs received</span></div><div class="customer-meta"><strong>'+money(item.wallet_balance_usd)+'</strong><small>Wallet balance · '+Number(item.assigned_numbers||0)+' numbers</small></div></article>').join(''):'<div class="muted">No customers have been assigned to your account yet.</div>';}
async function loadDashboard(session){const data=await agentAction(session,'overview');renderAgentProfile(data.agent);$('customers-count').textContent=data.stats.customers??0;$('numbers-count').textContent=data.stats.assignedNumbers??0;renderCustomers(data.customers||[]);renderFinance(data.finance||{});}
async function loadPayouts(){const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');const result=await agentAction(data.session,'payouts');renderFinance(result.finance||{});const rows=result.payouts||[];$('payout-history').innerHTML=rows.length?rows.map(p=>'<article class="customer-row"><div><b>'+money(p.amount_usd)+' · '+escapeText(p.status)+'</b><span>'+escapeText(p.payout_details)+'</span><span>'+new Date(p.created_at).toLocaleString()+(p.owner_note?' · Owner note: '+escapeText(p.owner_note):'')+'</span></div></article>').join(''):'<p class="muted">No payout requests yet.</p>';const history=result.commissions||[];$('commission-history').innerHTML=history.length?history.map(c=>'<article class="customer-row"><div><b>+'+money(c.amount_usd)+'</b><span>Eligible OTP commission</span><span>'+new Date(c.created_at).toLocaleString()+'</span></div></article>').join(''):'<p class="muted">No commission has been recorded yet.</p>';}
let currentSupportTicket=null;
async function loadSupportTickets(){
  const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');
  const result=await agentAction(data.session,'support_tickets');const rows=result.tickets||[];
  $('support-ticket-list').innerHTML=rows.length?rows.map(t=>'<button type="button" class="customer-row support-ticket-button" data-support-ticket="'+escapeText(t.id)+'"><div><b>'+escapeText(t.ticket_number||'Support ticket')+' · '+escapeText(t.subject)+'</b><span>'+escapeText(t.customer?.full_name||t.customer?.email||'Customer')+' · '+escapeText(t.customer?.email||'')+'</span><span>'+escapeText(t.status)+' · '+new Date(t.last_message_at).toLocaleString()+'</span></div><strong>Open →</strong></button>').join(''):'<p class="muted">No support tickets from your assigned customers yet.</p>';
  $('support-thread-panel').hidden=true;
}
async function openSupportTicket(ticketId){
  const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');
  const result=await agentAction(data.session,'support_thread',{ticket_id:ticketId});currentSupportTicket=result.ticket;
  $('support-thread-title').textContent=(result.ticket.ticket_number||'Ticket')+' · '+result.ticket.subject;
  $('support-thread-meta').textContent='Status: '+result.ticket.status+' · Customer ID: '+result.ticket.user_id;
  $('support-thread-messages').innerHTML=(result.messages||[]).map(m=>'<article class="customer-row"><div><b>'+escapeText(m.sender_role==='agent'?'Agent':'Customer')+'</b><span>'+escapeText(m.message).replace(/\n/g,'<br>')+'</span><span>'+new Date(m.created_at).toLocaleString()+'</span></div></article>').join('')||'<p class="muted">No messages yet.</p>';
  $('support-attachments').innerHTML=(result.attachments||[]).length?'<h3>Attachments</h3>'+(result.attachments||[]).map(a=>'<article class="customer-row"><div><b>'+escapeText(a.name)+'</b><span>Customer attachment</span></div><a href="'+escapeText(a.url)+'" target="_blank" rel="noopener">View file</a></article>').join(''):'<p class="muted">No attachments on this ticket.</p>';
  $('support-status-toggle').textContent=result.ticket.status==='closed'?'Reopen ticket':'Close ticket';
  $('support-reply').disabled=result.ticket.status==='closed';$('support-reply-submit').disabled=result.ticket.status==='closed';
  $('support-thread-panel').hidden=false;$('support-thread-panel').scrollIntoView({behavior:'smooth',block:'start'});
}
$('support-ticket-list').addEventListener('click',async event=>{const button=event.target.closest('[data-support-ticket]');if(!button)return;
  $('support-ticket-list').querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await openSupportTicket(button.dataset.supportTicket);$('support-reply-message').textContent='';}
  catch(error){$('support-ticket-list').textContent=error.message||'Unable to open ticket.';}
  finally{$('support-ticket-list').querySelectorAll('button').forEach(b=>b.disabled=false);}
});
$('support-reply-form').addEventListener('submit',async event=>{event.preventDefault();if(!currentSupportTicket)return;
  const button=$('support-reply-submit'),message=$('support-reply').value.trim();if(!message)return;
  button.disabled=true;$('support-reply-message').textContent='Sending…';
  try{const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');
    await agentAction(data.session,'reply_ticket',{ticket_id:currentSupportTicket.id,message});
    $('support-reply').value='';await openSupportTicket(currentSupportTicket.id);$('support-reply-message').textContent='Reply sent.';
  }catch(error){$('support-reply-message').textContent=error.message||'Unable to send reply.';}finally{button.disabled=false;}
});
$('support-status-toggle').addEventListener('click',async()=>{if(!currentSupportTicket)return;
  const status=currentSupportTicket.status==='closed'?'open':'closed',button=$('support-status-toggle');button.disabled=true;
  try{const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');
    await agentAction(data.session,'set_ticket_status',{ticket_id:currentSupportTicket.id,status});
    await openSupportTicket(currentSupportTicket.id);await loadSupportTickets();
  }catch(error){$('support-reply-message').textContent=error.message||'Unable to update ticket.';}finally{button.disabled=false;}
});

let activeUserId=null;
async function enter(session){if(!session?.user?.id||activeUserId===session.user.id)return;activeUserId=session.user.id;showDashboard();$('login-error').textContent='';try{await loadDashboard(session);}catch(error){activeUserId=null;showLogin();$('login-error').textContent=error.message||'Unable to sign in.';if(/not registered|suspended|already linked|access/i.test(error.message||''))await client.auth.signOut();}}
$('login-form').addEventListener('submit',async event=>{event.preventDefault();const button=$('login-button');button.disabled=true;button.textContent='Signing in…';$('login-error').textContent='';try{const {data,error}=await client.auth.signInWithPassword({email:$('email').value.trim().toLowerCase(),password:$('password').value});if(error)throw error;await enter(data.session);}catch(error){$('login-error').textContent=error.message||'Sign-in failed.';}finally{button.disabled=false;button.textContent='Sign in securely';}});
$('profile-form').addEventListener('submit',async event=>{event.preventDefault();const button=$('profile-save'),message=$('profile-message'),name=$('profile-name').value.trim();message.textContent='';message.classList.remove('error');if(name.length<2){message.textContent='Enter a name with at least 2 characters.';message.classList.add('error');return;}button.disabled=true;button.textContent='Saving…';try{const {data:sessionData}=await client.auth.getSession();if(!sessionData.session)throw new Error('Please sign in again.');const result=await agentAction(sessionData.session,'update_profile',{full_name:name});renderAgentProfile(result.agent);message.textContent='Profile updated successfully.';}catch(error){message.textContent=error.message||'Unable to update profile.';message.classList.add('error');}finally{button.disabled=false;button.textContent='Save profile';}});
$('payout-form').addEventListener('submit',async event=>{event.preventDefault();const button=$('payout-submit');button.disabled=true;$('payout-message').textContent='Submitting withdrawal request…';try{const {data}=await client.auth.getSession();if(!data.session)throw new Error('Please sign in again.');const wallet=$('payout-details').value.trim();if(!/^0x[a-fA-F0-9]{40}$/.test(wallet))throw new Error('Enter a valid BEP20 wallet address (0x followed by 40 hexadecimal characters).');await agentAction(data.session,'request_payout',{amount_usd:Number($('payout-amount').value),payout_details:'USDT BEP20: '+wallet});$('payout-form').reset();$('payout-message').textContent='Withdrawal request submitted for Owner review.';await loadPayouts();}catch(error){$('payout-message').textContent=error.message||'Unable to submit payout request.';}finally{button.disabled=false;}});
$('create-account-button').addEventListener('click',async()=>{const email=$('email').value.trim().toLowerCase(),password=$('password').value;const button=$('create-account-button');$('login-error').textContent='';if(!email||!password){$('login-error').textContent='Enter your registered agent email and choose a password first.';return;}if(password.length<8){$('login-error').textContent='Use a password with at least 8 characters.';return;}button.disabled=true;button.textContent='Creating account…';try{const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin}});if(error)throw error;if(data.session){await enter(data.session);}else{$('login-error').textContent='Account created. Check your email to confirm it, then sign in here.';}}catch(error){$('login-error').textContent=error.message||'Unable to create your account.';}finally{button.disabled=false;button.textContent='Create agent account';}});
const menu=$('agent-menu'),backdrop=$('menu-backdrop'),menuToggle=$('menu-toggle');
function closeMenu(){menu.classList.remove('open');menu.setAttribute('aria-hidden','true');backdrop.hidden=true;menuToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');}
function openMenu(){menu.classList.add('open');menu.setAttribute('aria-hidden','false');backdrop.hidden=false;menuToggle.setAttribute('aria-expanded','true');document.body.classList.add('menu-open');}
menuToggle.addEventListener('click',openMenu);
$('menu-close').addEventListener('click',closeMenu);
backdrop.addEventListener('click',closeMenu);
menu.querySelectorAll('[data-target]').forEach(button=>button.addEventListener('click',async()=>{showPage(button.dataset.target);closeMenu();if(button.dataset.target==='payouts-page'||button.dataset.target==='earnings-page'){try{await loadPayouts();}catch(error){$('payout-message').textContent=error.message;}}if(button.dataset.target==='customers-page'){try{const {data}=await client.auth.getSession();if(data.session){const d=await agentAction(data.session,'customers');renderCustomers(d.customers||[]);renderFinance(d.finance||{});}}catch(error){$('customer-list').textContent=error.message;}}if(button.dataset.target==='support-page'){try{await loadSupportTickets();}catch(error){$('support-ticket-list').textContent=error.message||'Unable to load tickets.';}}}));
async function signOut(){closeMenu();await client.auth.signOut();activeUserId=null;showLogin();}
$('signout-button').addEventListener('click',signOut);
$('menu-signout').addEventListener('click',signOut);
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'&&session)enter(session);if(event==='SIGNED_OUT'){activeUserId=null;showLogin();}});
client.auth.getSession().then(({data})=>data.session?enter(data.session):showLogin());
})();