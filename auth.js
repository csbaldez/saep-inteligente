
// Autenticação SAEP — versão 09.3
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

    window.dispatchEvent(
      new CustomEvent('saep:signed-out')
    );
  }


  // ==================================================
  // DIAGNOSTICO TEMPORARIO — ETAPA 09.3
  // ==================================================

  function instalarDiagnosticoCadastro(profile) {

    document.getElementById('saepTesteCadastro')?.remove();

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
