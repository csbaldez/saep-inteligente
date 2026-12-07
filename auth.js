// Autenticação SAEP — versão 09.3.2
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
    document.getElementById('saepTesteValido')?.remove();

    window.dispatchEvent(
      new CustomEvent('saep:signed-out')
    );
  }


  // ==================================================
  // DIAGNOSTICO TEMPORARIO — ETAPA 09.3
  // ==================================================

  function instalarDiagnosticoCadastro(profile) {

    document.getElementById('saepTesteCadastro')?.remove();
    document.getElementById('saepTesteDuplicado')?.remove();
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

    // TESTE 07 — criação real de uma conta fictícia.
    const valido = document.createElement('button');
    valido.id = 'saepTesteValido';
    valido.type = 'button';
    valido.textContent = 'Testar cadastro válido';
    valido.style.cssText = testeCadastro.style.cssText;
    valido.style.bottom = '130px';
    let enviado = false;
    valido.addEventListener('click', async () => {
      const g = generation;
      const atual = () => generation === g && activeUser === profile.id;
      if (!atual() || enviado || valido.disabled) return;
      valido.disabled = true;
      duplicado.disabled = true;
      testeCadastro.disabled = true;
      try {
        const email = 'professor.teste093@example.com';
        const nome = 'Professor Teste SAEP 093';
        const nomes = ['HT-ELM-01-N-22-13490','HT-MEC-01-N-25-13490'];
        const {data:admin,error:ea} = await client.from('perfis').select('papel,ativo').eq('id',profile.id).single();
        if (ea || admin?.papel !== 'administrador' || !admin.ativo) throw Error('Permissão não confirmada.');
        const {data:u,error:eu} = await client.from('unidades').select('id').eq('nome','SENAI - Ubá').eq('ativo',true).single();
        if (eu || !u) throw Error('Unidade não confirmada.');
        const {data:t,error:et} = await client.from('turmas').select('id,nome').eq('unidade_id',u.id).eq('ativo',true).in('nome',nomes);
        if (et || t?.length !== 2 || !nomes.every(n=>t.filter(x=>x.nome===n).length===1)) throw Error('Turmas não confirmadas.');
        const {data:p,error:ep} = await client.from('perfis').select('id').ilike('email',email);
        if (ep || p?.length !== 0) throw Error('E-mail já existente ou consulta inconclusiva.');
        if (!atual() || !confirm('Criar uma conta fictícia real: '+email+'\nUnidade: SENAI - Ubá\nTurmas: '+nomes.join(', ')+'\nConfirmar criação?')) return;
        if (!atual()) return;
        enviado = true;
        const {data,error,response} = await client.functions.invoke('saep-cadastrar-professor',{body:{nome,email,unidade_id:u.id,turmas:t.map(x=>x.id)}});
        const status = error?.context?.status ?? response?.status ?? 'Indisponível';
        if (!atual()) return;
        const aprovado = !error && status === 201 && data?.sucesso === true && data?.total_vinculos === 2 && data?.alteracao_senha_obrigatoria === true && typeof data?.senha_temporaria === 'string' && data.senha_temporaria.length > 0;
        alert('TESTE 07 — CADASTRO VÁLIDO\nHTTP: '+status+'\n'+(aprovado?'Resposta aprovada — dois vínculos e senha temporária gerada. Conferir banco de dados.':'Resultado não confirmado. Não repita antes de revisão administrativa.'));
        if (aprovado && atual()) {
          // Exibição separada, somente mediante confirmação; nunca em logs.
          if (confirm('Exibir a senha temporária uma única vez? Não compartilhe nem capture esta próxima tela.')) alert('Senha temporária da conta fictícia:\n'+data.senha_temporaria);
        }
      } catch (e) {
        if (atual()) alert(enviado?'Resultado incerto. Não repita antes de conferir o banco.': 'Teste cancelado antes do envio. Confira unidade, turmas e e-mail.');
      } finally {
        valido.disabled = enviado;
        duplicado.disabled = false;
        testeCadastro.disabled = false;
      }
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

    instalarDiagnosticoCadastro(profile);

  }


  // ==================================================
  // CARREGAMENTO DO PERFIL
  // ==================================================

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
          throw Error('Seu perfil está inativo.');
        }

        if (!allowedViews[data.papel]) {
          throw Error('Papel não reconhecido.');
        }

        activeUser = user.id;

        showApp(data);

      } catch (err) {

        if (token !== generation) {
          return;
        }

        await client.auth.signOut();

        showLogin(
          'Não foi possível carregar seu perfil: ' +
          (err.message || 'erro inesperado')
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
