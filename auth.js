// Autenticação SAEP — versão 08.1
(() => {
 const cfg=window.SAEP_SUPABASE_CONFIG;
 const loginScreen=document.getElementById('loginScreen'),appShell=document.getElementById('appShell'),form=document.getElementById('loginForm'),message=document.getElementById('loginMessage'),button=document.getElementById('loginButton');
 let client=null, generation=0, activeUser=null, pending=null;
 const roleNames={administrador:'Administrador',coordenacao:'Coordenação',professor:'Professor'};
 const allowedViews={administrador:['dashboard','agenda','professores','comunicacao','turmas','matrizes','resultados','competencias','relatorios','usuarios','configuracoes'],coordenacao:['dashboard','agenda','professores','comunicacao','turmas','matrizes','resultados','competencias','relatorios'],professor:['dashboard','agenda','turmas','resultados']};
 function showLogin(text=''){
  generation++;activeUser=null;pending=null;loginScreen.classList.remove('hidden');appShell.classList.add('hidden');message.textContent=text;message.className='login-message';button.disabled=false;button.textContent='Entrar';window.dispatchEvent(new CustomEvent('saep:signed-out'));
 }
 function showApp(profile){
  const name=profile.nome||'Usuário',role=profile.papel,allowed=allowedViews[role]||[];
  document.getElementById('userName').textContent=name;document.getElementById('userRole').textContent=roleNames[role]||role;document.getElementById('userAvatar').textContent=name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  document.querySelectorAll('#navigation [data-view]').forEach(el=>el.classList.toggle('hidden',!allowed.includes(el.dataset.view)));
  document.querySelectorAll('#navigation .nav-separator').forEach(el=>el.classList.toggle('hidden',role!=='administrador'));
  const unit=document.querySelector('.unit-name');if(unit)unit.textContent='SENAI - Ubá';
  loginScreen.classList.add('hidden');appShell.classList.remove('hidden');
  window.dispatchEvent(new CustomEvent('saep:profile-ready',{detail:{client,profile}}));
 }
 function loadProfile(user){
  if(activeUser===user.id)return Promise.resolve();if(pending?.id===user.id)return pending.promise;
  const token=++generation;
  const promise=(async()=>{try{
   const {data,error}=await client.from('perfis').select('id,nome,email,papel,unidade_id,ativo').eq('id',user.id).maybeSingle();
   if(token!==generation)return;if(error)throw error;if(!data)throw Error('Sua conta existe, mas não há perfil cadastrado.');if(!data.ativo)throw Error('Seu perfil está inativo.');if(!allowedViews[data.papel])throw Error('Papel não reconhecido.');
   activeUser=user.id;showApp(data);
  }catch(err){if(token!==generation)return;await client.auth.signOut();showLogin('Não foi possível carregar seu perfil: '+(err.message||'erro inesperado'));}finally{if(pending?.token===token)pending=null;}})();
  pending={id:user.id,token,promise};return promise;
 }
 async function start(){
  if(!window.supabase||!cfg?.url||!cfg?.publishableKey)return showLogin('Não foi possível inicializar a conexão com o Supabase. Confira os arquivos de configuração.');
  client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){showLogin();return;}if(event==='SIGNED_IN'&&session?.user){const token=generation;setTimeout(()=>{if(token===generation)loadProfile(session.user);},0);}});
  const {data:{session},error}=await client.auth.getSession();if(error)throw error;if(session?.user)await loadProfile(session.user);else showLogin();
 }
 form.addEventListener('submit',async event=>{event.preventDefault();if(!client)return showLogin('Conexão com o Supabase ainda não inicializada.');button.disabled=true;button.textContent='Verificando...';message.textContent='';try{const {data,error}=await client.auth.signInWithPassword({email:document.getElementById('loginEmail').value.trim(),password:document.getElementById('loginPassword').value});if(error||!data.user)throw Error('Não foi possível entrar. Verifique o e-mail e a senha.');document.getElementById('loginPassword').value='';await loadProfile(data.user);}catch(err){message.textContent=err.message;button.disabled=false;button.textContent='Entrar';}});
 document.getElementById('logoutButton').addEventListener('click',async()=>{const {error}=await client.auth.signOut();if(error)toast('Não foi possível encerrar a sessão. Tente novamente.');});
 start().catch(()=>showLogin('Falha ao iniciar a autenticação. Atualize a página e tente novamente.'));
})();
