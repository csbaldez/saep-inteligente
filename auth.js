// Autenticação SAEP — versão 09.3.3
// Diagnóstico temporário de segurança do cadastro

(() => {

  const cfg = window.SAEP_SUPABASE_CONFIG;

  const loginScreen = document.getElementById('loginScreen'),
        appShell = document.getElementById('appShell'),
        form = document.getElementById('loginForm'),
        message = document.getElementById('loginMessage'),
        button = document.getElementById('loginButton');

  let client = null,
      generation = 0,
      activeUser = null,
      pending = null;

  const roleNames = {
    administrador: 'Administrador',
    coordenacao: 'Coordenação',
    professor: 'Professor'
  };

  const allowedViews = {
    administrador: [
      'dashboard',
      'agenda',
      'professores',
      'comunicacao',
      'turmas',
      'matrizes',
      'resultados',
      'competencias',
      'relatorios',
      'usuarios',
      'configuracoes'
    ],

    coordenacao: [
      'dashboard',
      'agenda',
      'professores',
      'comunicacao',
      'turmas',
      'matrizes',
      'resultados',
      'competencias',
      'relatorios'
    ],

    professor: [
      'dashboard',
      'agenda',
      'turmas',
      'resultados'
    ]
  };


  // ==================================================
  // TELA DE LOGIN
  // ==================================================

  function showLogin(text = '') {

    fecharAlteracaoObrigatoria();
    generation++;
    activeUser = null;
    pending = null;

    loginScreen.classList.remove('hidden');
    appShell.classList.add('hidden');

    message.textContent = text;
    message.className = 'login-message';

    button.disabled = false;
    button.textContent = 'Entrar';

    document.getElementById('saepTesteCadastro')?.remove();
    document.getElementById('saepTesteDuplicado')?.remove();
    fecharSenhaTemporaria();
    document.getElementById('saepTesteValido')?.remove();

    window.dispatchEvent(
      new CustomEvent('saep:signed-out')
    );
  }


  // ==================================================
  // DIAGNOSTICO TEMPORARIO — ETAPA 09.3
  // ==================================================

  function fecharSenhaTemporaria() {
    const janela = document.getElementById('saepSenhaTemporaria');
    if (!janela) return;
    janela.querySelectorAll('input').forEach(campo => { campo.value = ''; });
    janela.remove();
  }

  function mostrarSenhaTemporaria(senha, nome, turmas, atual, demonstracao = false) {
    if (!atual()) return;
    fecharSenhaTemporaria();
    const janela = document.createElement('dialog');
    janela.id = 'saepSenhaTemporaria';
    janela.setAttribute('aria-labelledby', 'saepSenhaTitulo');
    Object.assign(janela.style, {width:'min(440px, 90vw)', padding:'24px', border:'1px solid #cbd5e1', borderRadius:'12px', color:'#102b50', background:'#fff'});
    const titulo = document.createElement('h2');
    titulo.id = 'saepSenhaTitulo';
    titulo.textContent = demonstracao ? 'Prévia — nenhuma conta criada' : 'Professor cadastrado com sucesso';
    const resumo = document.createElement('p');
    resumo.textContent = nome + ' — ' + turmas.join(', ');
    const aviso = document.createElement('p');
    aviso.textContent = demonstracao ? 'Valor fictício, sem validade para acesso.' : 'Senha temporária exibida uma única vez. Não compartilhe capturas. Alteração obrigatória no primeiro acesso.';
    const campo = document.createElement('input');
    campo.type = 'password'; campo.readOnly = true; campo.autocomplete = 'off';
    campo.setAttribute('aria-label', 'Senha temporária'); campo.value = senha;
    senha = '';
    Object.assign(campo.style, {width:'100%', boxSizing:'border-box', padding:'12px', margin:'8px 0', fontFamily:'monospace'});
    const controles = document.createElement('div');
    Object.assign(controles.style, {display:'flex', gap:'8px', flexWrap:'wrap'});
    const criarBotao = texto => { const b = document.createElement('button'); b.type='button'; b.textContent=texto; Object.assign(b.style,{padding:'10px', border:'1px solid #cbd5e1', borderRadius:'6px', background:'#102b50', color:'#fff', cursor:'pointer'}); return b; };
    const exibir = criarBotao('Exibir senha');
    const copiar = criarBotao('Copiar senha');
    const concluir = criarBotao('Concluir');
    const status = document.createElement('p'); status.setAttribute('role','status');
    exibir.addEventListener('click', () => {
      if (!atual()) return fecharSenhaTemporaria();
      campo.type = campo.type === 'password' ? 'text' : 'password';
      exibir.textContent = campo.type === 'password' ? 'Exibir senha' : 'Ocultar senha';
    });
    copiar.addEventListener('click', async () => {
      if (!atual()) return fecharSenhaTemporaria();
      try { await navigator.clipboard.writeText(campo.value); if (janela.isConnected) status.textContent = 'Copiada. Limpe a área de transferência após usar.'; }
      catch { if (!janela.isConnected) return; campo.type='text'; exibir.textContent='Ocultar senha'; campo.focus(); campo.select(); status.textContent='Cópia automática indisponível. Pressione Ctrl+C.'; }
    });
    concluir.addEventListener('click', fecharSenhaTemporaria);
    janela.addEventListener('cancel', e => { e.preventDefault(); fecharSenhaTemporaria(); });
    controles.append(exibir,copiar,concluir);
    janela.append(titulo,resumo,aviso,campo,controles,status);
    document.body.appendChild(janela);
    try { janela.showModal(); } catch { fecharSenhaTemporaria(); alert('Não foi possível abrir a janela. Não repita o cadastro; solicite redefinição.'); }
  }

  window.addEventListener("saep:senha-temporaria", event => {
    const d=event.detail; const g=generation; const u=activeUser;
    if(!u || !d || typeof d.senha!=="string")return;
    mostrarSenhaTemporaria(d.senha,d.nome,d.turmas||[],()=>generation===g&&activeUser===u);
    const titulo=document.getElementById("saepSenhaTitulo"); if(titulo&&d.redefinicao)titulo.textContent="Senha redefinida com sucesso";
    d.senha="";
  });

  function instalarDiagnosticoCadastro(profile) {

    document.getElementById('saepTesteCadastro')?.remove();
    document.getElementById('saepTesteDuplicado')?.remove();
    fecharSenhaTemporaria();
    document.getElementById('saepTesteValido')?.remove();

    const testeCadastro = document.createElement('button');

    testeCadastro.id = 'saepTesteCadastro';
    testeCadastro.type = 'button';
    testeCadastro.textContent = 'Testar segurança do cadastro';

    Object.assign(testeCadastro.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: '9999',
      padding: '12px 18px',
      background: '#1d4ed8',
      color: '#ffffff',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
    });

    testeCadastro.addEventListener('click', async () => {

      if (activeUser !== profile.id) {
        return;
      }

      const geracaoTeste = generation;

      testeCadastro.disabled = true;
      testeCadastro.textContent = 'Testando...';

      try {

        const { data, error, response } =
          await client.functions.invoke(
            'saep-cadastrar-professor',
            {
              body: {}
            }
          );

        let status = response?.status ?? 'Indisponível';
        let resultado = data;

        if (error) {

          status = error.context?.status ??
                   response?.status ??
                   'Indisponível';

          if (error.context instanceof Response) {

            try {
              resultado = await error.context.json();
            } catch {
              resultado = {
                mensagem: 'Resposta não disponível em JSON.'
              };
            }

          } else {

            resultado = {
              mensagem: 'Falha de comunicação com a função.'
            };

          }
        }

        if (
          geracaoTeste !== generation ||
          activeUser !== profile.id
        ) {
          return;
        }

        // Exibir somente os campos necessários ao diagnóstico.
        // Não exibir senhas, tokens ou dados de autenticação.

        const resultadoSeguro = {
          sucesso: resultado?.sucesso ?? null,
          mensagem: resultado?.mensagem ??
                    'Resposta sem mensagem.'
        };

        alert(
          'DIAGNÓSTICO SAEP 09.3\n\n' +
          'Perfil: ' + profile.papel + '\n' +
          'HTTP: ' + status + '\n\n' +
          JSON.stringify(resultadoSeguro, null, 2)
        );

      } catch {

        if (
          geracaoTeste === generation &&
          activeUser === profile.id
        ) {
          alert('Não foi possível concluir o diagnóstico.');
        }

      } finally {

        testeCadastro.disabled = false;
        testeCadastro.textContent =
          'Testar segurança do cadastro';

      }

    });

    document.body.appendChild(testeCadastro);

    if (profile.papel !== 'administrador') return;

    const duplicado = document.createElement('button');
    duplicado.id = 'saepTesteDuplicado';
    duplicado.type = 'button';
    duplicado.textContent = 'Testar cadastro duplicado';
    duplicado.style.cssText = testeCadastro.style.cssText;
    duplicado.style.bottom = '75px';
    duplicado.addEventListener('click', async () => {
      const g = generation;
      const atual = () => generation === g && activeUser === profile.id;
      if (!atual()) return;
      duplicado.disabled = true;
      try {
        const {data: admin, error: ea} = await client.from('perfis')
          .select('papel,ativo').eq('id',profile.id).single();
        if (ea || admin?.papel !== 'administrador' || !admin.ativo) throw Error('Permissão não confirmada.');
        const {data: professores,error: ep} = await client.from('perfis')
          .select('id,email,nome,unidade_id').eq('papel','professor').eq('ativo',true).order('id').limit(100);
        if (ep) throw Error('Consulta de professores falhou.');
        let corpo = null;
        for (const p of professores || []) {
          if (!p.nome?.trim() || !p.email || p.email !== p.email.trim().toLowerCase() || !p.unidade_id) continue;
          const {data:u,error:eu} = await client.from('unidades').select('id').eq('id',p.unidade_id).eq('ativo',true).maybeSingle();
          if (eu) throw Error('Consulta de unidade falhou.');
          if (!u) continue;
          const {data:v,error:ev} = await client.from('professor_turmas').select('turma_id').eq('professor_id',p.id);
          if (ev) throw Error('Consulta de vínculos falhou.');
          if (!v?.length) continue;
          const {data:t,error:et} = await client.from('turmas').select('id').in('id',v.map(x=>x.turma_id)).eq('unidade_id',u.id).eq('ativo',true).limit(1);
          if (et) throw Error('Consulta de turmas falhou.');
          if (!t?.length) continue;
          corpo = {nome:p.nome,email:p.email,unidade_id:u.id,turmas:[t[0].id]};
          break;
        }
        if (!corpo) throw Error('Nenhum cadastro elegível encontrado.');
        if (!atual() || !confirm('Enviar teste de duplicidade com um cadastro existente?')) return;
        const {data: existente,error: ee} = await client.from('perfis').select('id').eq('email',corpo.email).single();
        if (ee || !existente) throw Error('Duplicidade não confirmada. Teste cancelado.');
        if (!atual()) return;
        const {data,error,response} = await client.functions.invoke('saep-cadastrar-professor',{body:corpo});
        const status = error?.context?.status ?? response?.status ?? 'Indisponível';
        let resultado = data;
        if (error?.context instanceof Response) { try { resultado = await error.context.json(); } catch { resultado = null; } }
        if (!atual()) return;
        const aprovado = status === 409 && resultado?.sucesso === false && resultado?.mensagem === 'Ja existe um perfil com este email.';
        alert('TESTE 06 — CADASTRO DUPLICADO\nHTTP: '+status+'\n'+(aprovado?'APROVADO — perfil duplicado bloqueado.':'NÃO CONFIRMADO — não repita antes de revisão administrativa.'));
      } catch (e) {
        if (atual()) alert('Teste interrompido. Confira os registros antes de repetir.');
      } finally { duplicado.disabled = false; }
    });
    document.body.appendChild(duplicado);

    // Prévia local: não cria contas nem chama a Edge Function.
    const valido = document.createElement('button');
    valido.id = 'saepTesteValido';
    valido.type = 'button';
    valido.textContent = 'Testar janela de senha';
    valido.style.cssText = testeCadastro.style.cssText;
    valido.style.bottom = '130px';
    valido.addEventListener('click', () => {
      const g = generation;
      const atual = () => generation === g && activeUser === profile.id;
      mostrarSenhaTemporaria('Exemplo!00000000', 'Professor fictício', ['Turma demonstrativa'], atual, true);
    });
    document.body.appendChild(valido);



  }


  // ==================================================
  // EXIBICAO DA PLATAFORMA
  // ==================================================

  function showApp(profile) {

    const name = profile.nome || 'Usuário';
    const role = profile.papel;
    const allowed = allowedViews[role] || [];

    document.getElementById('userName').textContent =
      name;

    document.getElementById('userRole').textContent =
      roleNames[role] || role;

    document.getElementById('userAvatar').textContent =
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(x => x[0])
        .join('')
        .toUpperCase();

    document
      .querySelectorAll('#navigation [data-view]')
      .forEach(el => {
        el.classList.toggle(
          'hidden',
          !allowed.includes(el.dataset.view)
        );
      });

    document
      .querySelectorAll('#navigation .nav-separator')
      .forEach(el => {
        el.classList.toggle(
          'hidden',
          role !== 'administrador'
        );
      });

    const unit = document.querySelector('.unit-name');

    if (unit) {
      unit.textContent = 'SENAI - Ubá';
    }

    loginScreen.classList.add('hidden');
    appShell.classList.remove('hidden');

    window.dispatchEvent(
      new CustomEvent(
        'saep:profile-ready',
        {
          detail: {
            client,
            profile
          }
        }
      )
    );

    // Diagnóstico temporário da Edge Function.

    // Diagnósticos flutuantes desativados na versão 09.4.

  }


  // ==================================================
  // CARREGAMENTO DO PERFIL
  // ==================================================


  function fecharAlteracaoObrigatoria() {
    const d = document.getElementById('saepAlteracaoObrigatoria');
    if (d) { d.querySelectorAll('input').forEach(i => i.value = ''); d.remove(); }
  }

  function mostrarAlteracaoObrigatoria(profile, token, controle) {
    fecharAlteracaoObrigatoria();
    appShell.classList.add('hidden');
    loginScreen.classList.add('hidden');
    window.dispatchEvent(new CustomEvent('saep:signed-out'));
    const d = document.createElement('dialog');
    d.id = 'saepAlteracaoObrigatoria';
    d.setAttribute('aria-labelledby','saepAlteracaoTitulo');
    d.innerHTML = `<div class="saep-password-brand">SAEP INTELIGENTE · SEGURANÇA</div>
      <h2 id="saepAlteracaoTitulo">Alteração obrigatória de senha</h2>
      <p>Para acessar a plataforma, cadastre uma nova senha.</p>
      <form class="saep-password-form">
      <label>Senha atual<input type="password" name="atual" autocomplete="current-password" required></label>
      <label>Nova senha<input type="password" name="nova" autocomplete="new-password" required></label>
      <label>Confirmar nova senha<input type="password" name="confirmacao" autocomplete="new-password" required></label>
      <label class="saep-password-toggle"><input type="checkbox" name="mostrar"> Mostrar senhas</label>
      <div class="saep-password-rules" aria-live="polite"></div>
      <div class="saep-password-message" role="status"></div>
      <button class="saep-password-submit" type="submit">Alterar senha</button>
      <button class="saep-password-exit" type="button">Sair</button></form>`;
    document.body.appendChild(d);
    const f = d.querySelector('form'), e = f.elements;
    const msg = d.querySelector('[role=status]'), submit = f.querySelector('[type=submit]'), exit = f.querySelector('[type=button]');
    const atual = () => generation === token && activeUser === profile.id && d.isConnected;
    let busy = false, bloqueado = !!(controle.alteracao_operacao_id || controle.redefinicao_operacao_id || controle.alteracao_etapa);
    const regras = () => { const v = e.nova.value; return [[v.length >= 12,'Mínimo de 12 caracteres'],[new TextEncoder().encode(v).length <= 72,'Até 72 bytes'],[/[A-Z]/.test(v) && /[a-z]/.test(v),'Maiúsculas e minúsculas'],[/[0-9]/.test(v),'Número'],[/[^A-Za-z0-9\s]/.test(v),'Caractere especial']]; };
    function atualizar() {
      const r = regras();
      d.querySelector('.saep-password-rules').replaceChildren(...r.map(([ok,t]) => {const x=document.createElement('div'); x.textContent=(ok?'✓ ':'○ ')+t; x.className=ok?'ok':''; return x;}));
      submit.disabled = busy || bloqueado || !r.every(([ok])=>ok) || !e.atual.value || e.atual.value===e.nova.value || e.nova.value!==e.confirmacao.value;
    }
    f.addEventListener('input',atualizar);
    e.mostrar.addEventListener('change',()=>{for(const i of [e.atual,e.nova,e.confirmacao]) i.type=e.mostrar.checked?'text':'password';});
    d.addEventListener('cancel',ev=>ev.preventDefault());
    async function sair(text='') {
      try { const {error}=await client.auth.signOut({scope:'local'}); if(error) throw error; showLogin(text); }
      catch { if(atual()) msg.textContent='Não foi possível sair. Tente novamente.'; }
    }
    exit.addEventListener('click',()=>{if(!busy) sair();});
    if(bloqueado) msg.textContent='Existe uma operação em andamento. Procure o administrador antes de tentar novamente.';
    f.addEventListener('submit',async ev=>{
      ev.preventDefault(); atualizar(); if(!atual() || submit.disabled) return;
      busy=true; exit.disabled=true; atualizar(); msg.textContent='Verificando e atualizando senha…';
      try {
        const {data,error}=await client.functions.invoke('saep-alterar-senha-professor',{body:{senha_atual:e.atual.value,nova_senha:e.nova.value,confirmacao_senha:e.confirmacao.value}});
        if(!atual()) return;
        let r=data;
        if(error?.context instanceof Response) {try {r=await error.context.json();}catch{r=null;}}
        if(!atual()) return;
        if(!error && r?.sucesso===true && r?.nova_autenticacao_obrigatoria===true){bloqueado=true; msg.textContent='Senha alterada. Entre novamente.'; await sair('Senha alterada. Entre com sua nova senha.'); return;}
        const status=error?.context?.status;
        bloqueado=!!r?.revisao_necessaria || !r || ![400,401,429].includes(status);
        msg.textContent=bloqueado?'Operação não confirmada. Procure o administrador antes de repetir.':(r.mensagem || 'Não foi possível alterar a senha.');
      } catch {if(atual()){bloqueado=true;msg.textContent='Operação não confirmada. Procure o administrador.';}}
      finally {if(atual()){for(const i of [e.atual,e.nova,e.confirmacao]) i.value=''; busy=false;exit.disabled=false;atualizar();}}
    });
    atualizar(); d.showModal();
  }

  function loadProfile(user) {

    if (activeUser === user.id) {
      return Promise.resolve();
    }

    if (pending?.id === user.id) {
      return pending.promise;
    }

    const token = ++generation;

    const promise = (async () => {

      try {

        const { data, error } = await client
          .from('perfis')
          .select('id,nome,email,papel,unidade_id,ativo')
          .eq('id', user.id)
          .maybeSingle();

        if (token !== generation) {
          return;
        }

        if (error) {
          throw error;
        }

        if (!data) {
          throw Error(
            'Sua conta existe, mas não há perfil cadastrado.'
          );
        }

        if (!data.ativo) {
          throw Error('Sua conta está bloqueada. Entre em contato com o administrador do sistema.');
        }

        if (!allowedViews[data.papel]) {
          throw Error('Papel não reconhecido.');
        }

        if (data.papel === 'professor') {
          const {data: controle,error: ec} = await client.from('professores_controle_acesso')
            .select('alteracao_senha_obrigatoria,alteracao_operacao_id,alteracao_etapa,redefinicao_operacao_id').eq('professor_id',user.id).maybeSingle();
          if (token !== generation) return;
          if (ec || !controle) throw Error('Controle de acesso não confirmado.');
          if (controle.alteracao_senha_obrigatoria === true) {
            activeUser = user.id;
            mostrarAlteracaoObrigatoria(data,token,controle);
            return;
          }
          const {data: liberado,error: el} = await client.rpc('saep_acesso_liberado');
          if (token !== generation) return;
          if (el || liberado !== true) throw Error('Sessão não autorizada. Entre novamente.');
        }
        activeUser = user.id;

        showApp(data);

      } catch (err) {

        if (token !== generation) {
          return;
        }

        await client.auth.signOut();

        showLogin(
          err.message === 'Sua conta está bloqueada. Entre em contato com o administrador do sistema.' ? err.message : 'Não foi possível carregar seu perfil: ' + (err.message || 'erro inesperado')
        );

      } finally {

        if (pending?.token === token) {
          pending = null;
        }

      }

    })();

    pending = {
      id: user.id,
      token,
      promise
    };

    return promise;

  }


  // ==================================================
  // INICIALIZACAO DO SUPABASE
  // ==================================================

  async function start() {

    if (
      !window.supabase ||
      !cfg?.url ||
      !cfg?.publishableKey
    ) {

      return showLogin(
        'Não foi possível inicializar a conexão com o Supabase. Confira os arquivos de configuração.'
      );

    }

    client = window.supabase.createClient(
      cfg.url,
      cfg.publishableKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );

    client.auth.onAuthStateChange(
      (event, session) => {

        if (event === 'SIGNED_OUT') {

          showLogin();
          return;

        }

        if (event === 'SIGNED_IN' && session?.user) {

          const token = generation;

          setTimeout(() => {

            if (token === generation) {
              loadProfile(session.user);
            }

          }, 0);

        }

      }
    );

    const {
      data: { session },
      error
    } = await client.auth.getSession();

    if (error) {
      throw error;
    }

    if (session?.user) {

      await loadProfile(session.user);

    } else {

      showLogin();

    }

  }


  // ==================================================
  // FORMULARIO DE LOGIN
  // ==================================================

  form.addEventListener('submit', async event => {

    event.preventDefault();

    if (!client) {

      return showLogin(
        'Conexão com o Supabase ainda não inicializada.'
      );

    }

    button.disabled = true;
    button.textContent = 'Verificando...';

    message.textContent = '';

    try {

      const { data, error } =
        await client.auth.signInWithPassword({

          email: document
            .getElementById('loginEmail')
            .value.trim(),

          password: document
            .getElementById('loginPassword')
            .value

        });

      if (error || !data.user) {

        throw Error(
          'Não foi possível entrar. Verifique o e-mail e a senha.'
        );

      }

      document.getElementById('loginPassword').value = '';

      await loadProfile(data.user);

    } catch (err) {

      message.textContent = err.message;

      button.disabled = false;
      button.textContent = 'Entrar';

    }

  });


  // ==================================================
  // ENCERRAMENTO DA SESSAO
  // ==================================================

  document
    .getElementById('logoutButton')
    .addEventListener('click', async () => {

      const { error } = await client.auth.signOut();

      if (error) {

        toast(
          'Não foi possível encerrar a sessão. Tente novamente.'
        );

      }

    });


  // ==================================================
  // INICIAR AUTENTICACAO
  // ==================================================

  start().catch(() => {

    showLogin(
      'Falha ao iniciar a autenticação. Atualize a página e tente novamente.'
    );

  });

})();
