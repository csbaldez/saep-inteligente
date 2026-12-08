// Apresentação institucional: datas e confirmação administrativa.
function saepDataHora(value){if(!value)return '—';const d=new Date(value);if(!Number.isFinite(d.getTime()))return '—';const parts=Object.fromEntries(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));return `${parts.day}/${parts.month}/${parts.year} às ${parts.hour}:${parts.minute}:${parts.second}`;}
function saepData(value){if(!value)return '—';const s=String(value);if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.split('-').reverse().join('/');return saepDataHora(value).split(' às ')[0];}
function saepHora(value){return value?String(value).replace(/^(\d{2}:\d{2}):\d{2}(?:\.\d+)?$/,'$1'):'';}
function saepConfirm(message){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='saep-confirm';d.innerHTML='<form method="dialog"><h2>Confirmar operação</h2><p></p><div class="form-actions"><button class="secondary" value="cancel" autofocus>Cancelar</button><button class="primary" value="ok">Confirmar</button></div></form>';d.querySelector('p').textContent=message;d.addEventListener('close',()=>{const ok=d.returnValue==='ok';d.remove();resolve(ok);},{once:true});document.body.append(d);d.showModal();});}
let importedRows=[];

const $=s=>document.querySelector(s);
const fmtDate=saepData;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function metric(label,value,sub,icon){return `<div class="metric"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><strong>${value}</strong><small>${sub}</small></div>`}
function renderDashboard(){
 if(!$('#metrics'))return;
 $('#metrics').innerHTML=metric('Turmas monitoradas','—','Consultando Supabase','▤')+metric('Estudantes cadastrados','—','Consultando Supabase','♙')+metric('Aplicações realizadas','—','Consultando Supabase','✓')+metric('Média institucional','—','Consultando Supabase','↗');
 for(const id of ['evolutionChart','statusSummary','attentionList','dashboardPriorities'])if($('#'+id))$('#'+id).textContent='Aguardando dados...';
}

const views={
 agenda:["Agenda SAEP",`<div class="panel calendar-panel">
 <div class="calendar-toolbar"><div><h3>Calendário de aplicações</h3><p>Visualização mensal das aplicações dos simulados SAEP.</p></div>
 <div class="calendar-nav"><button class="secondary" id="prevMonth" aria-label="Mês anterior">‹</button><strong id="monthLabel"></strong><button class="secondary" id="nextMonth" aria-label="Próximo mês">›</button><button class="secondary" id="todayMonth">Hoje</button></div></div>
 <div class="calendar-legend"><span><i class="legend-dot done-dot"></i> Concluída</span><span><i class="legend-dot scheduled-dot"></i> Agendada</span><span><i class="legend-dot pending-dot"></i> Pendente</span><span><i class="legend-dot" style="background:#b45353"></i> Cancelada</span></div>
 <div class="calendar-grid" id="calendarGrid"></div>
 <div class="selected-day" id="selectedDay"><h3>Aplicações do dia</h3><p>Selecione uma data no calendário para visualizar os detalhes.</p></div>
 <div class="calendar-actions"><button class="primary" id="newApplication">＋ Cadastrar aplicação</button> <button class="secondary" id="verifyAgenda">Verificar agendamentos</button></div>
  <dialog id="applicationForm" style="width:min(680px,94vw);max-height:90vh;overflow:auto;border:1px solid #dce4ec;border-radius:14px;padding:24px;color:inherit;background:white"><h3>Nova aplicação SAEP</h3><div class="form-grid">
  <label>Data<input id="appDate" type="date"></label><label>Horário<input id="appTime" type="time"></label>
  <label>Professor<select id="appProfessor"></select></label><label>E-mail<input id="appEmail" readonly></label>
  <label>Turma<select id="appTurma"></select></label><label>Avaliação<input id="appSim" list="agendaSimNames" maxlength="160" placeholder="Ex.: Simulado 1" autocomplete="off"><datalist id="agendaSimNames"></datalist></label><label>Matriz de referência<select id="appMatrix"></select></label><label>Curso<input id="appCurso" readonly></label>
  <label>Status<select id="appStatus"><option>Agendado</option><option>Pendente</option><option>Aplicado</option><option>Concluído</option><option>Cancelado</option></select></label></div>
  <p class="hint" id="agendaHint"></p><details><summary>Visualizar e editar e-mail</summary><label>Assunto<input class="text-input" id="appSubject"></label><label>Mensagem<textarea id="appMessage" rows="12" style="width:100%"></textarea></label><button class="secondary" id="reloadAppMail">Recarregar modelo padrão</button></details>
  <p class="hint">Agendamentos salvos no Supabase. O envio é confirmado no Outlook Web.</p>
  <div class="form-actions"><button class="primary" id="saveApplication">Salvar agendamento</button><button class="secondary" id="sendApplication">Verificar e enviar pelo Outlook</button><button class="secondary" id="cancelApplication">Cancelar</button></div></dialog>
 </div>`],
 turmas:["Turmas e alunos",`<div class="panel" id="turmasPanel"><div class="panel-heading"><div><h3>Turmas e estudantes</h3><p>Consulta de estudantes vinculados às turmas disponíveis no seu perfil.</p></div></div><p class="muted">Carregando dados do Supabase...</p></div>`],
 resultados:["Resultados e notas",`<div class="panel" id="pedagogicalPanel"><div class="panel-heading"><div><h3>Resultados e notas</h3><p>Notas registradas nas aplicações das turmas acessíveis ao seu perfil.</p></div></div><p class="muted">Carregando resultados do Supabase...</p></div>`],
 competencias:["Competências",`<div class="panel" id="pedagogicalPanel"><div class="panel-heading"><div><h3>Desempenho por competência</h3><p>Consolidação das pontuações registradas por competência.</p></div></div><p class="muted">Carregando dados do Supabase...</p></div>`],
 relatorios:["Relatórios",`<div class="panel" id="pedagogicalPanel"><div class="panel-heading"><div><h3>Relatórios pedagógicos</h3><p>Desempenho dos estudantes, competências e intervenções pedagógicas.</p></div></div><p class="muted">Carregando dados do Supabase...</p></div>`],
 professores:["Professores",`<div class="panel"><div class="panel-heading"><div><h3>Contatos para agendamentos</h3><p>Cadastre o e-mail que receberá os comunicados de agendamento.</p></div></div>
 <div class="inline-form"><div class="form-grid"><label>Nome do professor<input id="profName" placeholder="Nome completo"></label><label>E-mail institucional<input id="profEmail" type="email" placeholder="professor@instituicao.com.br"></label></div><div class="form-actions"><button class="primary" id="saveProfessor">Cadastrar professor</button><button class="secondary hidden" id="cancelProfessorEdit" type="button">Cancelar edição</button></div></div>
 <div class="table-wrap"><table><thead><tr><th>Professor</th><th>E-mail</th><th>Situação</th><th>Ações</th></tr></thead><tbody id="professorRows"></tbody></table></div></div>`],
 comunicacao:["Modelos de e-mail",`<div class="panel"><div class="panel-heading"><div><h3>Modelo padrão de comunicação</h3><p>Edite as recomendações e a assinatura que serão utilizadas nos avisos de agendamento.</p></div></div>
 <div class="email-editor"><label>Assunto padrão<input id="emailSubject" class="text-input" value="Agendamento de aplicação do Simulado SAEP"></label>
 <label>Mensagem e recomendações<textarea id="emailBody" rows="10">Prezado(a) professor(a),\\n\\nInformamos que foi agendada uma aplicação do Simulado SAEP para sua turma.\\n\\nRecomendações para a aplicação:\\n• Verifique previamente o acesso dos estudantes ao ambiente do simulado.\\n• Oriente a turma sobre os objetivos e o tempo disponível.\\n• Garanta condições adequadas, tranquilidade e organização do ambiente.\\n• Registre ausências, intercorrências e dificuldades técnicas.\\n• Ao finalizar, confirme a realização da aplicação junto à coordenação.\\n\\nDados do agendamento:\\n{TURMA}\\n{CURSO}\\n{DATA}\\n{PROFESSOR}\\n\\nAtenciosamente,</textarea></label>
 <label>Assinatura padrão<textarea id="emailSignature" rows="4">Coordenação Pedagógica\\nSENAI – {UNIDADE}</textarea></label>
 <div class="hint">Campos automáticos disponíveis: {TURMA}, {CURSO}, {DATA}, {PROFESSOR} e {UNIDADE}.</div>
 <div class="form-actions"><button class="primary" id="saveEmailTemplate">Salvar modelo padrão</button><button class="secondary" id="previewEmail">Visualizar exemplo</button></div><div id="emailPreview" class="email-preview hidden"></div></div></div>`],
 usuarios:["Usuários e acessos",`<div class="panel"><h3>Perfis de acesso</h3><div class="role-grid"><div><b>Administrador</b><p>Configura a plataforma, gerencia usuários e acessa todos os dados.</p></div><div><b>Coordenação</b><p>Monitora aplicações, resultados, indicadores e intervenções.</p></div><div><b>Professor / Aplicador</b><p>Acessa somente suas turmas e respectivos resultados.</p></div></div><p class="hint">A autenticação e as permissões reais serão ativadas com o Supabase na etapa de integração.</p></div>`],
 configuracoes:["Configurações",`<div class="panel"><h3>Configuração da unidade</h3><label class="field-label">Nome de exibição da unidade</label><input class="text-input" id="unitName" value="Minha unidade SENAI"><button class="primary" onclick="document.querySelector('.unit-name').textContent=document.getElementById('unitName').value;toast('Nome atualizado nesta demonstração.')">Salvar configuração</button><p class="hint">A configuração será persistida no banco de dados na etapa de integração.</p></div>`]
};
const dashboardMarkup = `
<div class="welcome"><div><div class="eyebrow light">PAINEL DA UNIDADE</div><h2>Acompanhamento dos simulados SAEP</h2><p>Monitore aplicações, resultados e oportunidades de melhoria pedagógica.</p></div><div class="welcome-icon">◉</div></div>
<div class="panel"><div class="form-grid"><label>Curso<select id="dashCourse"><option value="">Todos os cursos</option></select></label><label>Turma<select id="dashClass"></select></label><label>Avaliação<select id="dashSim"></select></label><label>De<input type="date" id="dashFrom"></label><label>Até<input type="date" id="dashTo"></label></div><p class="hint">Curso e turma filtram os cadastros; avaliação e período filtram aplicações e resultados.</p><button class="secondary" id="dashRefresh">Atualizar dados</button></div><div class="metric-grid" id="metrics"></div>
<div class="dashboard-grid">
 <article class="panel chart-panel"><div class="panel-heading"><div><h3>Evolução do desempenho</h3><p>Média das notas gerais por aplicação</p></div></div><div class="chart" id="evolutionChart"></div></article>
 <article class="panel"><div class="panel-heading"><div><h3>Status das aplicações</h3><p>Planejamento e execução</p></div></div><div id="statusSummary" class="status-summary"></div></article>
 <article class="panel wide"><div class="panel-heading"><div><h3>Turmas vinculadas</h3><p>Dados consultados diretamente no Supabase conforme seu perfil</p></div><button class="text-button" data-go="agenda">Ver agenda →</button></div><div class="table-wrap"><table><thead><tr><th>Turma</th><th>Curso</th><th>Professor vinculado</th><th>Média geral</th></tr></thead><tbody id="dashboardTurmaRows"><tr><td colspan="4">Carregando turmas...</td></tr></tbody></table></div></article>
 <article class="panel"><div class="panel-heading"><div><h3>Pontos de atenção</h3><p>Indicadores para acompanhamento</p></div></div><div id="attentionList" class="attention-list"></div></article>
<article class="panel"><h3>Prioridades pedagógicas</h3><p class="hint">Cruzamentos abaixo da meta interna de 75%</p><div id="dashboardPriorities"></div><button class="text-button" data-go="competencias">Ver competências →</button></article></div><div class="notice" id="dashNotice">Aguardando consulta ao Supabase.</div>`;
let saepSession = { client: null, profile: null };
let currentView = 'dashboard';
const safeText = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
window.addEventListener('saep:profile-ready', event => {
  saepSession = event.detail || saepSession;
  if (currentView === 'dashboard') loadDashboardTurmas();
  if (currentView === 'agenda') initAgenda();
  if (currentView === 'professores') {initProfessors();saepGestaoProfessores();}
  if (currentView === 'comunicacao') initMail();
});
async function getTurmasDoUsuario(){
  const {client, profile} = saepSession;
  if(!client || !profile) throw new Error('Sessão do usuário ainda não foi carregada.');
  let turmaIds = null;
  if(profile.papel === 'professor'){
    const {data: vinculos, error: vinculoError} = await client.from('professor_turmas').select('turma_id').eq('professor_id', profile.id);
    if(vinculoError) throw vinculoError;
    turmaIds = (vinculos || []).map(v => v.turma_id);
    if(!turmaIds.length) return [];
  }
  let query = client.from('turmas').select('id,nome,curso_id,unidade_id').order('nome');
  if(profile.papel === 'coordenacao') query = query.eq('unidade_id', profile.unidade_id);
  if(turmaIds) query = query.in('id', turmaIds);
  const {data: turmas, error} = await query;
  if(error) throw error;
  const rows = turmas || [];
  const cursoIds = [...new Set(rows.map(t=>t.curso_id).filter(Boolean))];
  let cursos = [];
  if(cursoIds.length){
    const result = await client.from('cursos').select('id,nome').in('id',cursoIds);
    if(result.error) throw result.error;
    cursos = result.data || [];
  }
  const cursoMap = new Map(cursos.map(c=>[c.id,c.nome]));
  return rows.map(t=>({...t, curso_nome:cursoMap.get(t.curso_id) || 'Curso não disponível'}));
}
async function loadDashboardTurmas(){
 const root=$('#metrics');if(!root||currentView!=='dashboard')return;
 const {client,profile}=saepSession;if(!client||!profile)return;
 const token=Symbol();root.dashboardToken=token;
 const live=()=>root.isConnected&&root.dashboardToken===token&&saepSession.profile===profile;
 renderDashboard();
 const notice=$('#dashNotice');
 const read=async(table,fields,key,ids)=>{const out=[];for(let i=0;i<ids.length;i+=50){for(let offset=0;;offset+=500){const {data,error}=await client.from(table).select(fields).in(key,ids.slice(i,i+50)).order(table==='professor_turmas'?'id':'id').range(offset,offset+499);if(error)throw error;out.push(...(data||[]));if((data||[]).length<500)break;}}return out;};
 const pct=n=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
 const avg=rs=>rs.length?rs.reduce((a,r)=>a+Number(r.pontuacao),0)/rs.length:null;
 const opts=(rows,label)=>`<option value="">${label}</option>`+rows.map(x=>`<option value="${safeText(x.id)}">${safeText(x.nome)}</option>`).join('');
 try{
 const turmas=(await getTurmasDoUsuario()).filter(t=>t.unidade_id===profile.unidade_id),ids=turmas.map(t=>t.id);
 const [students,apps,links]=await Promise.all([read('alunos','id,turma_id,ativo','turma_id',ids),read('aplicacoes','id,turma_id,simulado_id,professor_id,agenda_professor_id,data_aplicacao,status','turma_id',ids),read('professor_turmas','id,turma_id,professor_id','turma_id',ids)]);
 const unique=xs=>[...new Set(xs.filter(Boolean))];
 const appIds=apps.map(a=>a.id);
 const [results,sims,profiles,reports]=await Promise.all([read('resultados','id,aluno_id,aplicacao_id,competencia_id,pontuacao','aplicacao_id',appIds),read('simulados','id,nome','id',unique(apps.map(a=>a.simulado_id))),read('perfis','id,nome','id',unique(links.map(l=>l.professor_id).concat(apps.map(a=>a.professor_id)))),read('relatorios_competencia_saep','id,aplicacao_id,cruzamentos','aplicacao_id',appIds)]);
 if(!live())return;
 const course=$('#dashCourse'),cls=$('#dashClass'),sim=$('#dashSim'),from=$('#dashFrom'),to=$('#dashTo');
 const fill=(el,rows,label)=>{const old=el.value;el.innerHTML=opts(rows,label);if(rows.some(r=>r.id===old))el.value=old;};
 fill(course,[...new Map(turmas.filter(t=>t.curso_id).map(t=>[t.curso_id,{id:t.curso_id,nome:t.curso_nome}])).values()],'Todos os cursos');
 const draw=()=>{if(!live())return;
 const ct=turmas.filter(t=>!course.value||t.curso_id===course.value);fill(cls,ct,'Todas as turmas');const ts=ct.filter(t=>!cls.value||t.id===cls.value),tid=new Set(ts.map(t=>t.id));
 const base=apps.filter(a=>tid.has(a.turma_id));fill(sim,sims.filter(s=>base.some(a=>a.simulado_id===s.id)),'Todas as avaliações');
 if(from.value&&to.value&&from.value>to.value){notice.textContent='Período inválido: data inicial posterior à final.';return;}
 const aa=base.filter(a=>(!sim.value||a.simulado_id===sim.value)&&(!from.value||a.data_aplicacao>=from.value)&&(!to.value||a.data_aplicacao<=to.value));const aid=new Set(aa.map(a=>a.id));
 const ss=students.filter(s=>tid.has(s.turma_id)),sid=new Set(ss.map(s=>s.id));const rr=results.filter(r=>aid.has(r.aplicacao_id)&&sid.has(r.aluno_id)&&r.competencia_id===null&&r.pontuacao!=null&&r.pontuacao!==''&&Number.isFinite(Number(r.pontuacao))&&Number(r.pontuacao)>=0&&Number(r.pontuacao)<=100);
 const done=aa.filter(a=>['concluida','aplicada'].includes(a.status)).length;
 root.innerHTML=metric('Turmas monitoradas',ts.length,'Turmas cadastradas no recorte','▤')+metric('Estudantes cadastrados',ss.length,ss.filter(s=>s.ativo).length+' ativos','♙')+metric('Aplicações realizadas',done,'De '+aa.length+' aplicações','✓')+metric('Média institucional',pct(avg(rr)),new Set(rr.map(r=>r.aluno_id)).size+' estudantes avaliados · '+rr.length+' notas gerais','↗');
 const series=aa.map(a=>({a,v:avg(rr.filter(r=>r.aplicacao_id===a.id))})).filter(x=>x.v!==null).sort((x,y)=>x.a.data_aplicacao.localeCompare(y.a.data_aplicacao));
 $('#evolutionChart').innerHTML=series.length?series.slice(-12).map(({a,v})=>`<div class="chart-col" title="${safeText(sims.find(s=>s.id===a.simulado_id)?.nome||'Avaliação')} · ${safeText(ts.find(t=>t.id===a.turma_id)?.nome)}"><div class="bar" style="height:${Math.max(1,v)}%"><b>${pct(v)}</b></div><small>${safeText(fmtDate(a.data_aplicacao))}</small></div>`).join(''):'<p>Sem notas gerais no recorte.</p>';
 const statuses=[['Concluídas','concluida','#159b78'],['Aplicadas','aplicada','#159b78'],['Agendadas','agendada','#3978b8'],['Pendentes','pendente','#e99a3e'],['Canceladas','cancelada','#b45353'],['Outras',null,'#888']];
 $('#statusSummary').innerHTML=statuses.map(([n,k,c])=>{const v=aa.filter(a=>k?a.status===k:!statuses.filter(x=>x[1]).some(x=>x[1]===a.status)).length;return `<div class="status-row"><span>${n}</span><div class="track"><div class="fill" style="width:${aa.length?100*v/aa.length:0}%;background:${c}"></div></div><b>${v}</b></div>`;}).join('');
 $('#dashboardTurmaRows').innerHTML=ts.map(t=>{const names=unique(links.filter(l=>l.turma_id===t.id).map(l=>profiles.find(p=>p.id===l.professor_id)?.nome));const tr=rr.filter(r=>aa.some(a=>a.id===r.aplicacao_id&&a.turma_id===t.id));return `<tr><td>${safeText(t.nome)}</td><td>${safeText(t.curso_nome)}</td><td>${safeText(names.join(', ')||'—')}</td><td>${pct(avg(tr))}</td></tr>`;}).join('')||'<tr><td colspan="4">Nenhuma turma no recorte.</td></tr>';
 const crosses=reports.filter(r=>aid.has(r.aplicacao_id)).flatMap(r=>(Array.isArray(r.cruzamentos)?r.cruzamentos:[]).filter(x=>Number.isFinite(x.aproveitamento)&&x.aproveitamento<75).map(x=>({...x,app:aa.find(a=>a.id===r.aplicacao_id)}))).sort((a,b)=>a.aproveitamento-b.aproveitamento);
 const alerts=[aa.filter(a=>a.status==='pendente').length+' aplicações pendentes.',aa.filter(a=>a.status==='concluida'&&!rr.some(r=>r.aplicacao_id===a.id)).length+' aplicações concluídas sem notas gerais.',crosses.length+' agrupamentos/cruzamentos abaixo da meta interna de 75%.'];
 $('#attentionList').innerHTML=alerts.map(x=>`<div class="attention"><i></i><span>${safeText(x)}</span></div>`).join('');
 $('#dashboardPriorities').innerHTML=`<p><b>${pct(avg(rr))}</b> · meta interna 75%</p>`+(crosses.slice(0,5).map(x=>`<div style="margin:12px 0"><b>${safeText(x.codigo||x.codigos?.join(', ')||'')} · ${safeText(reportGroupLabel(x))}</b> — ${pct(x.aproveitamento)}<p class="hint">${safeText(ts.find(t=>t.id===x.app?.turma_id)?.nome||'')} · ${safeText(dateFmt(x.app?.data_aplicacao))}</p><div class="track"><div class="fill" style="width:${Math.max(0,x.aproveitamento)}%;background:#e99a3e"></div></div></div>`).join('')||'<p>Nenhum agrupamento ou registro prioritário disponível no recorte.</p>');
 notice.textContent='Dados do Supabase · média aritmética das notas gerais válidas · gráfico limitado às 12 últimas aplicações com notas · meta interna, não oficial.';
 const pill=$('#dataModePill');if(pill){pill.textContent='DADOS DO SUPABASE';pill.title='Dados consultados conforme o perfil.';}
 };
 for(const el of [course,cls,sim,from,to])el.onchange=draw;$('#dashRefresh').onclick=loadDashboardTurmas;draw();
 }catch(e){if(!live())return;renderDashboard();notice.textContent='Falha ao consultar dados: '+(e.message||'Erro desconhecido');$('#dashRefresh').onclick=loadDashboardTurmas;const pill=$('#dataModePill');if(pill)pill.textContent='FALHA NA CONSULTA';}
}
// Leitor cadastral compartilhável: não grava notas nem respostas.
function parseSaepRoster(wb){
 const clean=v=>String(v??'').trim(),norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases={matricula:['matricula'],nome:['nomedoestudante','nome','aluno'],curso:['curso'],turma:['turma'],unidade:['unidade','escola']};
 for(const sheet of wb.SheetNames){
  const grid=XLSX.utils.sheet_to_json(wb.Sheets[sheet],{header:1,defval:'',raw:false});
  for(let h=0;h<Math.min(grid.length,100);h++){
   const heads=grid[h].map(norm),cols=Object.fromEntries(Object.entries(aliases).map(([k,a])=>[k,heads.findIndex(v=>a.includes(v))]));
   if(Object.values(cols).some(i=>i<0))continue;
   const report=heads.includes('identificador')&&heads.includes('escola');const seen=new Map();let repeated=0;
   for(let i=h+1;i<grid.length;i++){
    const r=Object.fromEntries(Object.entries(cols).map(([k,c])=>[k,clean(grid[i][c])]));
    if(!Object.values(r).some(Boolean))continue;
    if(Object.values(r).some(v=>!v))throw new Error('Campos cadastrais incompletos na linha '+(i+1)+' da aba '+sheet+'.');
    const id=norm(r.matricula);if(!id)throw new Error('Matrícula inválida na linha '+(i+1));
    if(seen.has(id)){const old=seen.get(id);if(!report||Object.keys(r).some(k=>norm(r[k])!==norm(old[k])))throw new Error('Matrícula repetida ou divergente na linha '+(i+1));repeated++;continue;}
    seen.set(id,r);
   }
   const rows=[...seen.values()];if(!rows.length)continue;
   if(rows.some(r=>['curso','turma','unidade'].some(k=>norm(r[k])!==norm(rows[0][k]))))throw new Error('Importe uma única turma por arquivo.');
   return {rows,sheet,repeated};
  }
 }
 throw new Error('Nenhuma aba contém Matrícula, Aluno/Nome do estudante, Curso, Turma e Escola/Unidade.');
}
// Cadastro de turmas e alunos - importacao de cinco colunas (sem notas).
async function renderTurmasReais(){
  const root=document.getElementById('turmasPanel'); if(!root)return;
  const {client,profile}=saepSession;
  const manage=['administrador','coordenacao'].includes(profile?.papel)&&profile?.ativo!==false;
  const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const clean=v=>String(v??'').trim();
  const options=(rows,placeholder)=>`<option value="">${placeholder}</option>`+rows.map(r=>`<option value="${safeText(r.id)}">${safeText(r.nome)}</option>`).join('');
  let turmas=[],cursos=[],unidades=[],previewRows=[],pendingClass=null;
  const fail=err=>{console.error('SAEP Turmas e alunos:',err);toast(err.message||'Erro no Supabase.');};
  const fetchData=async()=>{
    turmas=await getTurmasDoUsuario();
    if(manage){
      const [c,u]=await Promise.all([client.from('cursos').select('id,nome,unidade_id,ativo').order('nome'),client.from('unidades').select('id,nome,ativo').order('nome')]);
      if(c.error)throw c.error;if(u.error)throw u.error;
      cursos=c.data||[];unidades=u.data||[];
    }
  };
  const classOpts=()=>options(turmas,'Selecione a turma');
  const fillClasses=(selectId,courseId)=>{
    const el=document.getElementById(selectId);if(!el)return;
    const rows=courseId?turmas.filter(t=>t.curso_id===courseId):turmas;
    el.innerHTML=options(rows,'Selecione a turma');
  };
  const updateLists=()=>{
    for(const id of ['studentCourse','classCourse']){
      const el=document.getElementById(id);if(el){const old=el.value;el.innerHTML=options(cursos.filter(c=>c.ativo!==false),'Selecione o curso');if(cursos.some(c=>c.id===old))el.value=old;}
    }
    const search=document.getElementById('classCourseSearch');
    const suggestions=document.getElementById('classCourseSuggestions');
    if(suggestions)suggestions.innerHTML=cursos.filter(c=>c.ativo!==false).map(c=>`<option value="${safeText(c.nome)}"></option>`).join('');
    const existingSuggestions=document.getElementById('existingCourseSuggestions');if(existingSuggestions)existingSuggestions.innerHTML=cursos.filter(c=>c.ativo!==false).map(c=>`<option value="${safeText(c.nome)}"></option>`).join('');
    if(search){const selected=cursos.find(c=>c.id===document.getElementById('classCourse')?.value);search.value=selected?.nome||'';}
    const courseUnit=document.getElementById('courseUnit');if(courseUnit){const old=courseUnit.value;courseUnit.innerHTML=options(unidades.filter(u=>u.ativo!==false),'Selecione a unidade');if(unidades.some(u=>u.id===old))courseUnit.value=old;if(profile.papel==='coordenacao'){courseUnit.value=profile.unidade_id||'';courseUnit.disabled=true;}}
    const unit=document.getElementById('classUnit');if(unit){const old=unit.value;unit.innerHTML=options(unidades.filter(u=>u.ativo!==false),'Selecione a unidade');if(unidades.some(u=>u.id===old))unit.value=old;if(profile.papel==='coordenacao'){unit.value=profile.unidade_id||'';unit.disabled=true;}}
    const filter=document.getElementById('filterStudentClass');if(filter){const old=filter.value;filter.innerHTML=options(turmas,'Todas as turmas');if(turmas.some(t=>t.id===old))filter.value=old;}
    fillClasses('studentClass',document.getElementById('studentCourse')?.value||'');
  };
  const loadStudents=async()=>{
    const target=document.getElementById('studentsTable');if(!target)return;
    if(!turmas.length){target.innerHTML='<p class="muted">Nenhuma turma cadastrada para este perfil.</p>';return;}
    target.innerHTML='<p class="muted">Consultando estudantes...</p>';
    try{
      const chosen=document.getElementById('filterStudentClass')?.value||'';
      const ids=chosen?[chosen]:turmas.map(t=>t.id);
      const {data,error}=await client.from('alunos').select('id,turma_id,matricula,nome,ativo').in('turma_id',ids).order('nome');if(error)throw error;
      const students=data||[];const map=new Map(turmas.map(t=>[t.id,t]));
      target.innerHTML=students.length?`<div class="table-wrap"><table><thead><tr><th>Matrícula</th><th>Nome do estudante</th><th>Curso</th><th>Turma</th><th>Unidade</th><th>Situação</th>${manage?'<th>Ação</th>':''}</tr></thead><tbody>${students.map(a=>{const t=map.get(a.turma_id);const u=unidades.find(x=>x.id===t?.unidade_id);return `<tr><td>${safeText(a.matricula||'—')}</td><td>${safeText(a.nome)}</td><td>${safeText(t?.curso_nome||'—')}</td><td>${safeText(t?.nome||'—')}</td><td>${safeText(u?.nome||'—')}</td><td>${a.ativo?'Ativo':'Inativo'}</td>${manage?`<td><button type="button" class="secondary" data-edit-student="${safeText(a.id)}">Editar</button></td>`:''}</tr>`;}).join('')}</tbody></table></div><p class="hint">${students.length} estudante(s).</p>`:'<p class="muted">Nenhum estudante encontrado.</p>';
      if(manage)target.querySelectorAll('[data-edit-student]').forEach(btn=>btn.addEventListener('click',()=>{
        const s=students.find(x=>x.id===btn.dataset.editStudent);if(!s)return;
        document.getElementById('editStudentId').value=s.id;
        document.getElementById('editStudentName').value=s.nome;
        document.getElementById('editStudentEnrollment').value=s.matricula||'';
        document.getElementById('editStudentStatus').value=String(s.ativo);
        document.getElementById('studentEditForm').classList.remove('hidden');
      }));
    }catch(err){target.innerHTML=`<p class="muted">Erro ao consultar estudantes: ${safeText(err.message)}</p>`;}
  };
  root.innerHTML='<p class="muted">Carregando cursos, turmas e alunos...</p>';
  try{
    await fetchData();if(!document.getElementById('turmasPanel'))return;
    root.innerHTML=`<div class="panel-heading"><div><h3>Turmas e alunos</h3><p>Cadastro e consulta de estudantes por curso e turma.</p></div></div>
      ${manage?`<div class="form-actions"><button class="secondary" id="toggleCourseForm" type="button">＋ Cadastrar curso</button><button class="primary" id="toggleClassForm" type="button">＋ Cadastrar turma</button><button class="secondary" id="toggleStudentForm" type="button">＋ Cadastrar aluno</button><button class="secondary" id="toggleImportStudents" type="button">⇧ Importar Excel</button><button class="secondary" id="exportStudents" type="button">⇩ Exportar alunos</button><button class="secondary" id="manageClasses" type="button">Gerenciar turmas</button></div><div class="inline-form hidden" id="manageClassesPanel"><h3>Gerenciar turmas</h3><p class="hint">Somente turmas sem alunos, aplicações ou vínculos podem ser excluídas. Encerrar preserva o histórico.</p><label>Situação<select id="manageClassFilter"><option value="all">Todas</option><option value="active">Ativas</option><option value="closed">Encerradas</option></select></label><div id="manageClassRows"></div><button class="secondary" id="closeManageClasses" type="button">Fechar</button></div>
      <div class="inline-form hidden" id="courseForm"><h3>Cadastrar curso</h3><p class="hint">Pesquise um curso já cadastrado antes de criar outro. Cursos novos ficam disponíveis para futuras turmas.</p><div class="form-grid"><label>Pesquisar ou digitar o nome do curso<input id="newCourseName" maxlength="160" list="existingCourseSuggestions" autocomplete="off" placeholder="Ex.: Técnico em ..."><datalist id="existingCourseSuggestions"></datalist></label><label>Unidade<select id="courseUnit"></select></label></div><div id="courseMatchMessage" class="hint"></div><div class="form-actions"><button class="primary" id="saveCourse" type="button">Salvar novo curso</button><button class="secondary" id="cancelCourse" type="button">Cancelar</button></div></div>
      <div class="inline-form hidden" id="classForm"><h3>Nova turma</h3><div class="form-grid"><label>Pesquisar curso existente<input id="classCourseSearch" list="classCourseSuggestions" autocomplete="off" placeholder="Digite para localizar um curso"><datalist id="classCourseSuggestions"></datalist><select id="classCourse" style="display:none" aria-hidden="true" tabindex="-1"></select></label><label>Código / nome da turma<input id="className" maxlength="160" placeholder="Ex.: HT-ELM-01-N-22-13490"></label><label>Unidade<select id="classUnit"></select></label><label>Situação<select id="classActive"><option value="true">Ativa</option><option value="false">Encerrada</option></select></label></div><p class="hint">Os campos turno e datas ainda não existem na tabela turmas. Nenhuma turma existente será modificada.</p><div class="form-actions"><button class="primary" id="saveClass" type="button">Salvar turma</button><button class="secondary" id="cancelClass" type="button">Cancelar</button></div></div>
      <div class="inline-form hidden" id="studentForm"><h3>Novo aluno</h3><div class="form-grid"><label>Curso<select id="studentCourse"></select></label><label>Turma<select id="studentClass"></select></label><label>Nome completo<input id="studentName" maxlength="160"></label><label>Matrícula<input id="studentEnrollment" maxlength="60"></label></div><div class="form-actions"><button class="secondary" id="newClassFromStudent" type="button">＋ Nova turma</button><button class="primary" id="saveStudent" type="button">Salvar aluno</button><button class="secondary" id="cancelStudent" type="button">Cancelar</button></div></div>
      <div class="inline-form hidden" id="importStudentsForm"><h3>Importar cadastro de alunos</h3><p class="hint">Aceita o modelo de cinco colunas ou o relatório original de desempenho individual SAEP. Confirme a unidade e a turma antes de gravar. Não importa notas.</p><label>Arquivo Excel ou CSV<input id="studentImportFile" type="file" accept=".xlsx,.xls,.csv"></label><div id="studentImportPreview"></div><div class="form-actions"><button class="primary" id="confirmStudentImport" type="button" disabled>Confirmar importação</button><button class="secondary" id="cancelStudentImport" type="button">Cancelar</button></div></div>`:''}
      <div class="inline-form"><label>Filtrar por turma<select id="filterStudentClass"></select></label></div><div id="studentsTable"></div>
      ${manage?`<div class="inline-form hidden" id="studentEditForm"><h3>Editar aluno</h3><input type="hidden" id="editStudentId"><div class="form-grid"><label>Nome<input id="editStudentName"></label><label>Matrícula<input id="editStudentEnrollment"></label><label>Situação<select id="editStudentStatus"><option value="true">Ativo</option><option value="false">Inativo</option></select></label></div><div class="form-actions"><button class="primary" id="updateStudent" type="button">Salvar alterações</button><button class="secondary" id="cancelEditStudent" type="button">Cancelar</button></div></div>`:''}`;
    updateLists();document.getElementById('filterStudentClass').addEventListener('change',loadStudents);
    if(manage){
      const show=id=>document.getElementById(id).classList.remove('hidden');
      const hide=id=>document.getElementById(id).classList.add('hidden');
      const toggle=id=>document.getElementById(id).classList.toggle('hidden');
      document.getElementById('toggleCourseForm').onclick=()=>toggle('courseForm');
      document.getElementById('cancelCourse').onclick=()=>hide('courseForm');
      const management=document.getElementById('manageClassesPanel'), managementRows=document.getElementById('manageClassRows');
      let managementBusy=false, managementVersion=0;
      const countsFor=async id=>Promise.all(['alunos','aplicacoes','professor_turmas'].map(async table=>{const {count,error}=await client.from(table).select('id',{count:'exact',head:true}).eq('turma_id',id);if(error)throw error;if(count==null)throw new Error('Contagem indisponível.');return count;}));
      const drawManagement=async()=>{
        const version=++managementVersion;managementRows.textContent='Consultando turmas e vínculos...';
        try{
          const {data,error}=await client.from('turmas').select('id,nome,curso_id,unidade_id,ativo').eq('unidade_id',profile.unidade_id).order('nome');if(error)throw error;
          const all=data||[],filter=document.getElementById('manageClassFilter').value;
          const rows=await Promise.all(all.filter(t=>filter==='all'||t.ativo===(filter==='active')).map(async t=>({...t,counts:await countsFor(t.id)})));
          if(!root.isConnected||version!==managementVersion)return;
          managementRows.innerHTML=rows.map(t=>`<div class="inline-form"><b>${safeText(t.nome)}</b> · ${t.ativo?'Ativa':'Encerrada'}<p>${safeText(cursos.find(c=>c.id===t.curso_id)?.nome||'Curso')} · ${t.counts[0]} aluno(s) · ${t.counts[1]} aplicação(ões) · ${t.counts[2]} vínculo(s)</p><div class="form-actions"><button class="secondary" data-class-action="edit" data-class-id="${safeText(t.id)}">Editar código</button><button class="secondary" data-class-action="status" data-class-id="${safeText(t.id)}">${t.ativo?'Encerrar':'Reativar'}</button><button class="secondary" data-class-action="delete" data-class-id="${safeText(t.id)}" ${t.counts.some(Boolean)?'disabled':''}>${t.counts.some(Boolean)?'Exclusão bloqueada':'Excluir'}</button></div></div>`).join('')||'<p>Nenhuma turma encontrada.</p>';
          managementRows.querySelectorAll('[data-class-action]').forEach(btn=>btn.onclick=async()=>{
            if(managementBusy||saepSession.profile!==profile)return;
            const t=rows.find(x=>x.id===btn.dataset.classId),action=btn.dataset.classAction;if(!t)return;
            let patch;
            if(action==='edit'){const input=window.prompt('Novo código da turma:',t.nome);if(input===null)return;const nome=clean(input);if(!nome||nome.length>160){toast('Código inválido.');return;}if(all.some(x=>x.id!==t.id&&norm(x.nome)===norm(nome))){toast('Já existe turma com este código.');return;}patch={nome};}
            else if(action==='status'){if(!window.confirm(`${t.ativo?'Encerrar':'Reativar'} a turma ${t.nome}?`))return;patch={ativo:!t.ativo};}
            else if(action==='delete'){if(!window.confirm(`Excluir definitivamente a turma vazia ${t.nome}?`))return;}else return;
            managementBusy=true;btn.disabled=true;
            try{
              if(action==='delete'&&(await countsFor(t.id)).some(Boolean))throw new Error('Turma possui vínculos. Exclusão bloqueada.');
              const query=action==='delete'?client.from('turmas').delete():client.from('turmas').update(patch);
              const {data,error}=await query.eq('id',t.id).eq('unidade_id',profile.unidade_id).select('id').single();if(error)throw error;if(!data)throw new Error('Operação não autorizada ou turma inexistente.');
              previewRows=[];pendingClass=null;document.getElementById('studentImportFile').value='';document.getElementById('studentImportPreview').textContent='';document.getElementById('confirmStudentImport').disabled=true;
              await fetchData();updateLists();await loadStudents();toast('Turma atualizada com sucesso.');
            }catch(err){fail(err);}finally{managementBusy=false;if(root.isConnected)await drawManagement();}
          });
        }catch(err){if(version===managementVersion)managementRows.textContent='Falha na consulta: '+(err.message||'Erro desconhecido');}
      };
      document.getElementById('manageClasses').onclick=()=>{if(managementBusy)return;toggle('manageClassesPanel');if(!management.classList.contains('hidden'))drawManagement();};
      document.getElementById('closeManageClasses').onclick=()=>{if(!managementBusy)hide('manageClassesPanel');};
      document.getElementById('manageClassFilter').onchange=()=>{if(!managementBusy)drawManagement();};
      const courseInput=document.getElementById('newCourseName');
      const refreshCourseMatches=()=>{
        const name=clean(courseInput.value),unitId=document.getElementById('courseUnit').value;
        const found=cursos.find(c=>norm(c.nome)===norm(name)&&(!unitId||c.unidade_id===unitId));
        document.getElementById('courseMatchMessage').textContent=found?'Este curso já está cadastrado nesta unidade. Selecione-o ao cadastrar uma turma.':'Informe o nome completo de um curso ainda não cadastrado.';
        document.getElementById('saveCourse').disabled=!name||!!found;
      };
      courseInput.oninput=refreshCourseMatches;document.getElementById('courseUnit').onchange=refreshCourseMatches;
      document.getElementById('saveCourse').onclick=async()=>{
        const btn=document.getElementById('saveCourse');btn.disabled=true;
        try{
          const nome=clean(courseInput.value),unidade_id=document.getElementById('courseUnit').value;
          if(!nome||!unidade_id)throw new Error('Informe o nome do curso e a unidade.');
          if(profile.papel==='coordenacao'&&unidade_id!==profile.unidade_id)throw new Error('Unidade não autorizada.');
          const {data:existing,error:readError}=await client.from('cursos').select('id,nome,unidade_id').eq('unidade_id',unidade_id);if(readError)throw readError;
          if((existing||[]).some(c=>norm(c.nome)===norm(nome)))throw new Error('Este curso já está cadastrado nesta unidade.');
          const {error}=await client.from('cursos').insert({nome,unidade_id,ativo:true});if(error)throw error;
          await fetchData();updateLists();courseInput.value='';hide('courseForm');toast('Curso cadastrado no Supabase.');
        }catch(err){fail(err);}finally{refreshCourseMatches();}
      };
      const classSearch=document.getElementById('classCourseSearch');
      classSearch.oninput=()=>{const match=cursos.filter(c=>c.ativo!==false&&norm(c.nome)===norm(clean(classSearch.value)));document.getElementById('classCourse').value=match.length===1?match[0].id:'';};
      document.getElementById('toggleClassForm').onclick=()=>toggle('classForm');
      document.getElementById('toggleStudentForm').onclick=()=>toggle('studentForm');
      document.getElementById('newClassFromStudent').onclick=()=>show('classForm');
      document.getElementById('toggleImportStudents').onclick=()=>toggle('importStudentsForm');
      document.getElementById('cancelClass').onclick=()=>hide('classForm');
      document.getElementById('cancelStudent').onclick=()=>hide('studentForm');
      document.getElementById('cancelEditStudent').onclick=()=>hide('studentEditForm');
      document.getElementById('cancelStudentImport').onclick=()=>{hide('importStudentsForm');previewRows=[];pendingClass=null;document.getElementById('studentImportPreview').innerHTML='';document.getElementById('studentImportFile').value='';document.getElementById('confirmStudentImport').disabled=true;};
      document.getElementById('studentCourse').onchange=e=>fillClasses('studentClass',e.target.value);
      document.getElementById('existingCourseSuggestions').innerHTML=cursos.filter(c=>c.ativo!==false).map(c=>`<option value="${safeText(c.nome)}"></option>`).join('');
      refreshCourseMatches();
      const createClass=async(courseId,name,unitId,active=true)=>{
        if(!courseId||!name||!unitId)throw new Error('Informe curso, código da turma e unidade.');
        if(profile.papel==='coordenacao'&&unitId!==profile.unidade_id)throw new Error('Unidade não autorizada.');
        const course=cursos.find(c=>c.id===courseId);if(!course)throw new Error('Pesquise e selecione um curso já cadastrado.');
        if(course.unidade_id&&course.unidade_id!==unitId)throw new Error('O curso pertence a outra unidade.');
        if(turmas.some(t=>norm(t.nome)===norm(name)&&t.unidade_id===unitId))throw new Error('Já existe turma com este código nesta unidade.');
        const {data,error}=await client.from('turmas').insert({nome:name,curso_id:courseId,unidade_id:unitId,ativo:active}).select('id').single();if(error)throw error;
        await fetchData();updateLists();loadStudents();loadDashboardTurmas();return data.id;
      };
      document.getElementById('saveClass').onclick=async()=>{
        const btn=document.getElementById('saveClass');btn.disabled=true;
        try{classSearch.oninput();const courseId=document.getElementById('classCourse').value;const name=clean(document.getElementById('className').value);const unitId=document.getElementById('classUnit').value;const id=await createClass(courseId,name,unitId,document.getElementById('classActive').value==='true');hide('classForm');document.getElementById('studentCourse').value=courseId;fillClasses('studentClass',courseId);document.getElementById('studentClass').value=id;toast('Turma cadastrada no Supabase.');}
        catch(err){fail(err);}finally{btn.disabled=false;}
      };
      document.getElementById('saveStudent').onclick=async()=>{
        const btn=document.getElementById('saveStudent');btn.disabled=true;
        try{
          const turma_id=document.getElementById('studentClass').value;const t=turmas.find(x=>x.id===turma_id);
          const nome=clean(document.getElementById('studentName').value),matricula=clean(document.getElementById('studentEnrollment').value);
          if(!t||!nome||!matricula)throw new Error('Selecione uma turma e informe nome e matrícula.');
          const {data:found,error:lookupError}=await client.from('alunos').select('id,matricula').eq('turma_id',turma_id).eq('matricula',matricula).limit(1);if(lookupError)throw lookupError;
          if(found?.length)throw new Error('Matrícula já cadastrada nesta turma.');
          const {error}=await client.from('alunos').insert({turma_id,unidade_id:t.unidade_id,nome,matricula,ativo:true});if(error)throw error;
          document.getElementById('studentName').value='';document.getElementById('studentEnrollment').value='';hide('studentForm');document.getElementById('filterStudentClass').value=turma_id;await loadStudents();toast('Aluno cadastrado.');
        }catch(err){fail(err);}finally{btn.disabled=false;}
      };
      document.getElementById('updateStudent').onclick=async()=>{
        const btn=document.getElementById('updateStudent');btn.disabled=true;
        try{const id=document.getElementById('editStudentId').value;const nome=clean(document.getElementById('editStudentName').value);if(!nome)throw new Error('Informe o nome.');const {error}=await client.from('alunos').update({nome,matricula:clean(document.getElementById('editStudentEnrollment').value)||null,ativo:document.getElementById('editStudentStatus').value==='true'}).eq('id',id);if(error)throw error;hide('studentEditForm');await loadStudents();toast('Aluno atualizado.');}catch(err){fail(err);}finally{btn.disabled=false;}
      };
      const importBtn=document.getElementById('confirmStudentImport');
      let importVersion=0, importBusy=false;
      const fileInput=document.getElementById('studentImportFile');
      const target=document.getElementById('studentImportPreview');
      const cancelImport=document.getElementById('cancelStudentImport');
      cancelImport.onclick=()=>{if(importBusy)return;importVersion++;hide('importStudentsForm');previewRows=[];pendingClass=null;target.innerHTML='';fileInput.value='';importBtn.disabled=true;};
      fileInput.onchange=async()=>{
        const token=++importVersion;previewRows=[];pendingClass=null;importBtn.disabled=true;
        target.innerHTML='';const file=fileInput.files?.[0];if(!file)return;
        try{
          if(!/\.(xlsx|xls|csv)$/i.test(file.name)||file.size>10*1024*1024)throw new Error('Use Excel ou CSV de até 10 MB.');
          if(!window.XLSX)throw new Error('Biblioteca XLSX não carregada.');
          const wb=/\.csv$/i.test(file.name)?XLSX.read(await file.text(),{type:'string'}):XLSX.read(await file.arrayBuffer(),{type:'array'});
          if(token!==importVersion||!root.isConnected)return;
          const parsed=parseSaepRoster(wb);const rows=parsed.rows,first=rows[0];
          const allowed=unidades.filter(u=>u.ativo!==false&&u.id===profile.unidade_id);
          target.innerHTML=`<p><b>${rows.length} aluno(s)</b> · Aba: ${safeText(parsed.sheet)} · ${parsed.repeated} registro(s) repetido(s) consolidado(s).</p><p>Curso: ${safeText(first.curso)} · Turma: ${safeText(first.turma)} · Escola/unidade no arquivo: ${safeText(first.unidade)}</p><label>Confirme a unidade de destino<select id="importDestinationUnit">${options(allowed,'Selecione a unidade')}</select></label><div id="importResolved"></div>`;
          const unitSelect=target.querySelector('#importDestinationUnit'),detail=target.querySelector('#importResolved');
          const resolve=()=>{
            pendingClass=null;previewRows=[];importBtn.disabled=true;detail.innerHTML='';
            try{
              const unit=allowed.find(u=>u.id===unitSelect.value);if(!unit)return;
              const courses=cursos.filter(c=>c.ativo!==false&&c.unidade_id===unit.id&&norm(c.nome)===norm(first.curso));
              if(courses.length!==1)throw new Error('Cadastre ou confira o curso na unidade selecionada: '+first.curso);
              const course=courses[0];const matches=turmas.filter(t=>norm(t.nome)===norm(first.turma)&&t.unidade_id===unit.id);
              if(matches.length>1||matches.some(t=>t.curso_id!==course.id))throw new Error('Código de turma ambíguo ou associado a outro curso.');
              pendingClass={course,unit,nome:first.turma,turma:matches[0]||null};previewRows=rows;
              detail.innerHTML=`<p class="hint">${matches.length?'Turma existente. Matrículas já cadastradas serão ignoradas.':'Nova turma: será solicitada confirmação para criá-la.'}</p><div class="table-wrap"><table><thead><tr><th>Matrícula</th><th>Nome do estudante</th></tr></thead><tbody>${rows.slice(0,30).map(r=>`<tr><td>${safeText(r.matricula)}</td><td>${safeText(r.nome)}</td></tr>`).join('')}</tbody></table></div><p class="hint">Prévia de ${Math.min(rows.length,30)} estudante(s). Nenhuma nota será importada.</p>`;
              importBtn.disabled=false;
            }catch(err){detail.textContent=err.message;}
          };
          unitSelect.onchange=resolve;
          const exact=allowed.find(u=>norm(u.nome)===norm(first.unidade));if(exact){unitSelect.value=exact.id;resolve();}
        }catch(err){if(token===importVersion)target.textContent=err.message;}
      };
      importBtn.onclick=async()=>{
        if(importBusy||!previewRows.length||!pendingClass)return;
        if(!pendingClass.turma&&!window.confirm(`A turma ${pendingClass.nome} não existe. Deseja cadastrá-la e importar os alunos?`))return;
        importBusy=true;fileInput.disabled=true;cancelImport.disabled=true;const unitControl=target.querySelector('#importDestinationUnit');if(unitControl)unitControl.disabled=true;importBtn.disabled=true;importBtn.textContent='Importando...';
        try{
          let turmaId=pendingClass.turma?.id;
          if(!turmaId){turmaId=await createClass(pendingClass.course.id,pendingClass.nome,pendingClass.unit.id,true);pendingClass.turma={id:turmaId};}
          const {data:existing,error:checkError}=await client.from('alunos').select('matricula').eq('turma_id',turmaId);if(checkError)throw checkError;
          const known=new Set((existing||[]).map(a=>norm(a.matricula)).filter(Boolean));
          const fresh=previewRows.filter(r=>!known.has(norm(r.matricula)));
          let count=0;
          for(let i=0;i<fresh.length;i+=100){
            const batch=fresh.slice(i,i+100).map(r=>({nome:r.nome,matricula:r.matricula,turma_id:turmaId,unidade_id:pendingClass.unit.id,ativo:true}));
            const {error}=await client.from('alunos').insert(batch);if(error)throw new Error(`Falha após ${count} aluno(s) importado(s): ${error.message}`);
            count+=batch.length;
          }
          document.getElementById('filterStudentClass').value=turmaId;await loadStudents();
          document.getElementById('studentImportPreview').innerHTML=`<p><b>Importação concluída:</b> ${count} novo(s) aluno(s), ${previewRows.length-count} matrícula(s) já existente(s).</p>`;
          previewRows=[];pendingClass=null;document.getElementById('studentImportFile').value='';toast(`${count} aluno(s) importado(s).`);
        }catch(err){fail(err);document.getElementById('studentImportPreview').insertAdjacentHTML('beforeend',`<p class="muted">${safeText(err.message)}. Confira os cadastros antes de repetir.</p>`);}
        finally{importBusy=false;fileInput.disabled=false;cancelImport.disabled=false;if(unitControl)unitControl.disabled=false;importBtn.textContent='Confirmar importação';importBtn.disabled=!previewRows.length;}
      };
      document.getElementById('exportStudents').onclick=async()=>{
        try{
          if(!window.XLSX)throw new Error('Biblioteca XLSX não carregada.');
          const selected=document.getElementById('filterStudentClass').value;
          const chosen=selected?turmas.filter(t=>t.id===selected):turmas;
          if(!chosen.length)throw new Error('Não há turmas para exportar.');
          const {data,error}=await client.from('alunos').select('nome,matricula,turma_id').in('turma_id',chosen.map(t=>t.id)).order('nome');if(error)throw error;
          const map=new Map(turmas.map(t=>[t.id,t]));
          const rows=(data||[]).map(a=>{const t=map.get(a.turma_id),u=unidades.find(x=>x.id===t?.unidade_id);return {'Matrícula':a.matricula||'','Nome do estudante':a.nome,'Curso':t?.curso_nome||'','Turma':t?.nome||'','Unidade':u?.nome||''};});
          const ws=XLSX.utils.json_to_sheet(rows,{header:['Matrícula','Nome do estudante','Curso','Turma','Unidade']});
          const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Alunos');
          XLSX.writeFile(wb,`SAEP_Alunos_${selected?chosen[0].nome.replace(/[^a-z0-9_-]/gi,'_'):'Todas_as_turmas'}.xlsx`);
        }catch(err){fail(err);}
      };
    }
    await loadStudents();
  }catch(err){console.error(err);if(document.getElementById('turmasPanel'))root.innerHTML=`<p class="muted">Não foi possível carregar o cadastro: ${safeText(err.message)}</p>`;}
}

// Módulo pedagógico integrado ao Supabase - v3.5.0
let pedagogicalData = null;
const scoreFmt = value => value === null || value === undefined || value === '' ? '—' : Number(value).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dateFmt = saepData;
async function loadPedagogicalData(){
  const {client, profile} = saepSession;
  if(!client || !profile) throw new Error('Sessão do usuário ainda não foi carregada.');
  const turmas = await getTurmasDoUsuario();
  const turmaIds = turmas.map(t=>t.id);
  if(!turmaIds.length) return {turmas,students:[],applications:[],results:[],competencies:[],simulados:[],interventions:[]};
  const [studentRes, appRes] = await Promise.all([
    client.from('alunos').select('id,nome,matricula,turma_id,ativo').in('turma_id',turmaIds).order('nome'),
    client.from('aplicacoes').select('id,simulado_id,turma_id,professor_id,data_aplicacao,horario,status,observacoes').in('turma_id',turmaIds).order('data_aplicacao',{ascending:false})
  ]);
  if(studentRes.error) throw studentRes.error;
  if(appRes.error) throw appRes.error;
  const students = studentRes.data || [], applications = appRes.data || [];
  const appIds = applications.map(a=>a.id);
  const studentIds = students.map(a=>a.id);
  const simuladoIds = [...new Set(applications.map(a=>a.simulado_id).filter(Boolean))];
  const [resultRes, simRes] = await Promise.all([
    appIds.length ? client.from('resultados').select('id,aluno_id,aplicacao_id,competencia_id,pontuacao,criado_em').in('aplicacao_id',appIds) : Promise.resolve({data:[],error:null}),
    simuladoIds.length ? client.from('simulados').select('id,nome,descricao,ativo,matriz_id').in('id',simuladoIds) : Promise.resolve({data:[],error:null})
  ]);
  if(resultRes.error) throw resultRes.error;
  if(simRes.error) throw simRes.error;
  const results = resultRes.data || [], simulados = simRes.data || [];
  const competencyIds = [...new Set(results.map(r=>r.competencia_id).filter(Boolean))];
  const courseIds = [...new Set(turmas.map(t=>t.curso_id).filter(Boolean))];
  const [compRes, interventionRes] = await Promise.all([
    competencyIds.length ? client.from('competencias').select('id,codigo,descricao,curso_id').in('id',competencyIds) : Promise.resolve({data:[],error:null}),
    studentIds.length ? client.from('intervencoes').select('id,aluno_id,competencia_id,descricao,status,criado_em').in('aluno_id',studentIds) : Promise.resolve({data:[],error:null})
  ]);
  if(compRes.error) throw compRes.error;
  if(interventionRes.error) throw interventionRes.error;
  return {turmas,students,applications,results,competencies:compRes.data||[],simulados,interventions:interventionRes.data||[],courseIds};
}
function pedMaps(data){
  return {
    turma:new Map(data.turmas.map(x=>[x.id,x.nome])),
    student:new Map(data.students.map(x=>[x.id,x])),
    app:new Map(data.applications.map(x=>[x.id,x])),
    sim:new Map(data.simulados.map(x=>[x.id,x.nome])),
    comp:new Map(data.competencies.map(x=>[x.id,x]))
  };
}
function pedFiltersMarkup(data){
  return `<div class="inline-form"><div class="form-grid">
    <label>Turma<select id="pedFilterClass"><option value="">Todas as turmas</option>${data.turmas.map(t=>`<option value="${safeText(t.id)}">${safeText(t.nome)}</option>`).join('')}</select></label>
    <label>Estudante<select id="pedFilterStudent"><option value="">Todos os estudantes</option>${data.students.map(s=>`<option value="${safeText(s.id)}">${safeText(s.nome)}</option>`).join('')}</select></label>
    <label>Avaliação<select id="pedFilterApplication"><option value="">Todas as avaliações</option>${data.applications.map(a=>`<option value="${safeText(a.id)}">${safeText(data.simulados.find(s=>s.id===a.simulado_id)?.nome || 'Simulado')} · ${safeText(dateFmt(a.data_aplicacao))}</option>`).join('')}</select></label>
  </div></div>`;
}
function getPedFiltered(data){
  const turmaId=document.getElementById('pedFilterClass')?.value||'';
  const studentId=document.getElementById('pedFilterStudent')?.value||'';
  const appId=document.getElementById('pedFilterApplication')?.value||'';
  const allowedStudents=new Set(data.students.filter(s=>(!turmaId||s.turma_id===turmaId)&&(!studentId||s.id===studentId)).map(s=>s.id));
  const allowedApps=new Set(data.applications.filter(a=>(!turmaId||a.turma_id===turmaId)&&(!appId||a.id===appId)).map(a=>a.id));
  const results=data.results.filter(r=>allowedStudents.has(r.aluno_id)&&allowedApps.has(r.aplicacao_id));
  return {turmaId,studentId,appId,results,students:data.students.filter(s=>(!turmaId||s.turma_id===turmaId)&&(!studentId||s.id===studentId)),applications:data.applications.filter(a=>(!turmaId||a.turma_id===turmaId)&&(!appId||a.id===appId)),interventions:data.interventions.filter(i=>allowedStudents.has(i.aluno_id))};
}
function wirePedFilters(data, render){
  const cls=document.getElementById('pedFilterClass'), stu=document.getElementById('pedFilterStudent'), app=document.getElementById('pedFilterApplication');
  const refresh=()=>{
    const oldStudent=stu.value, oldApp=app.value, turmaId=cls.value;
    const students=data.students.filter(s=>!turmaId||s.turma_id===turmaId);
    const apps=data.applications.filter(a=>!turmaId||a.turma_id===turmaId);
    stu.innerHTML='<option value="">Todos os estudantes</option>'+students.map(s=>`<option value="${safeText(s.id)}">${safeText(s.nome)}</option>`).join('');
    app.innerHTML='<option value="">Todas as avaliações</option>'+apps.map(a=>`<option value="${safeText(a.id)}">${safeText(data.simulados.find(s=>s.id===a.simulado_id)?.nome||'Simulado')} · ${safeText(dateFmt(a.data_aplicacao))}</option>`).join('');
    if(students.some(s=>s.id===oldStudent)) stu.value=oldStudent;
    if(apps.some(a=>a.id===oldApp)) app.value=oldApp;
    render();
  };
  cls.addEventListener('change',refresh); stu.addEventListener('change',render); app.addEventListener('change',render);
}

// Importação SAEP: notas gerais, confirmação explícita e RPC transacional.
function canPreviewResultImport(){return ['administrador','coordenacao'].includes(saepSession.profile?.papel)&&saepSession.profile?.ativo!==false;}
const resultNorm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[–—−]/g,'-').replace(/\s+/g,' ').trim().toLowerCase();
function parseSaepSummary(wb){
  const required=['turma','curso','avaliacao','periodo de agendamento','aluno','matricula','desempenho','acertos','erros'];
  const candidates=wb.SheetNames.map(name=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:false});return {name,rows,h:rows.findIndex(r=>required.every(k=>r.map(resultNorm).includes(k)))};}).filter(x=>x.h>=0);
  const selected=candidates.find(x=>resultNorm(x.name)==='desempenho individual - resumo')||candidates.find(x=>resultNorm(x.name)==='desemp. ind. por registro')||candidates[0];
  if(!selected)throw new Error('Cabeçalho SAEP não encontrado em nenhuma aba.');
  const {rows,h}=selected;
  const cols=rows[h].map(resultNorm), seen=new Map(), records=[];
  for(const r of rows.slice(h+1)){
    const get=k=>String(r[cols.indexOf(k)]??'').trim();
    if(!get('matricula')&&!get('turma')&&!get('aluno'))continue;
    if(!required.every(k=>get(k)!==''))throw new Error('Linha de estudante incompleta.');
    const matricula=get('matricula');
    const raw=get('desempenho');
    if(!/^\d+(?:[,.]\d+)?\s*%$/.test(raw))throw new Error('Desempenho deve estar em percentual explícito.');
    const pontuacao=Number(raw.replace('%','').replace(',','.'));
    const acertos=Number(get('acertos')), erros=Number(get('erros'));
    if(!Number.isFinite(pontuacao)||pontuacao<0||pontuacao>100||!Number.isInteger(acertos)||!Number.isInteger(erros)||acertos<0||erros<0||acertos+erros===0||Math.abs(pontuacao-100*acertos/(acertos+erros))>0.011)throw new Error('Nota ou contagem inconsistente: '+matricula);
    const record={matricula,pontuacao,acertos,erros,nome:get('aluno'),turma:get('turma'),curso:get('curso'),avaliacao:get('avaliacao'),periodo:get('periodo de agendamento')};
    if(seen.has(matricula)){if(!cols.includes('identificador')||JSON.stringify(seen.get(matricula))!==JSON.stringify(record))throw new Error('Registros repetidos ou divergentes: '+matricula);continue;}
    seen.set(matricula,record);records.push(record);
  }
  if(!records.length)throw new Error('Nenhum estudante encontrado.');
  const first=records[0];
  if(records.some(r=>['turma','curso','avaliacao','periodo'].some(k=>resultNorm(r[k])!==resultNorm(first[k]))||r.acertos+r.erros!==first.acertos+first.erros))throw new Error('O arquivo deve conter uma única turma, avaliação e período, com o mesmo total de questões.');
  return records;
}
function resultImportMarkup(){if(!canPreviewResultImport())return '';return `<div class="form-actions"><button type="button" class="secondary" data-open-result-import>⇧ Importar resultados (Excel/CSV)</button></div><div class="inline-form hidden" id="resultImportPanel"><h3>Importar notas gerais SAEP</h3><p class="hint">Confira o relatório original. A gravação ocorre somente após confirmação. Questões e capacidades serão importadas em etapa posterior.</p><label>Arquivo Excel ou CSV<input type="file" id="resultImportFile" accept=".xlsx,.xls,.csv"></label><div id="resultImportPreview" aria-live="polite"></div><div class="form-actions"><button type="button" class="primary" id="confirmResultImport" disabled>Confirmar importação</button><button type="button" class="secondary" data-close-result-import>Fechar</button></div></div>`;}
function wireResultImportPreview(){
 const panel=document.getElementById('resultImportPanel');if(!panel||!canPreviewResultImport())return;
 const fileInput=panel.querySelector('#resultImportFile'),preview=panel.querySelector('#resultImportPreview'),btn=panel.querySelector('#confirmResultImport'),close=panel.querySelector('[data-close-result-import]');
 let pending=null,version=0,busy=false;
 panel.parentElement.querySelector('[data-open-result-import]')?.addEventListener('click',()=>{if(!busy)panel.classList.toggle('hidden');});
 close.onclick=()=>{if(busy)return;version++;pending=null;btn.disabled=true;fileInput.value='';preview.innerHTML='';panel.classList.add('hidden');};
 fileInput.onchange=async()=>{
  const token=++version;pending=null;btn.disabled=true;preview.textContent='Validando arquivo e cadastros...';const file=fileInput.files?.[0];if(!file){preview.textContent='';return;}
  try{
   if(!/\.(xlsx|xls|csv)$/i.test(file.name)||file.size>10*1024*1024)throw new Error('Selecione Excel ou CSV de até 10 MB.');
   if(!window.XLSX)throw new Error('Leitor Excel indisponível.');
   const wb=/\.csv$/i.test(file.name)?XLSX.read(await file.text(),{type:'string'}):XLSX.read(await file.arrayBuffer(),{type:'array'});
   const records=parseSaepSummary(wb),first=records[0],{client,profile}=saepSession;
   const turmas=(await getTurmasDoUsuario()).filter(t=>t.unidade_id===profile.unidade_id&&resultNorm(t.nome)===resultNorm(first.turma)&&resultNorm(t.curso_nome)===resultNorm(first.curso));
   if(turmas.length!==1)throw new Error('Turma/curso inexistente ou ambíguo na sua unidade.');
   const turma=turmas[0];
   const [students,sims]=await Promise.all([client.from('alunos').select('id,nome,matricula,unidade_id').eq('turma_id',turma.id).eq('unidade_id',profile.unidade_id),client.from('simulados').select('id,nome,matriz_id').eq('ativo',true)]);
   if(students.error)throw students.error;if(sims.error)throw sims.error;
   const [apps,mats]=await Promise.all([client.from('aplicacoes').select('id,simulado_id,data_aplicacao,status').eq('turma_id',turma.id),client.from('matrizes').select('id').eq('curso_id',turma.curso_id)]);
   if(apps.error)throw apps.error;if(mats.error)throw mats.error;
   const eligible=(apps.data||[]).filter(a=>['aplicada','concluida'].includes(a.status)&&a.data_aplicacao<=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})).map(a=>({...a,sim:(sims.data||[]).find(x=>x.id===a.simulado_id&&(mats.data||[]).some(m=>m.id===x.matriz_id))})).filter(a=>a.sim); 
   for(const r of records){const matches=(students.data||[]).filter(x=>String(x.matricula??'').trim()===r.matricula);if(matches.length!==1)throw new Error('Matrícula não encontrada ou ambígua: '+r.matricula);r.cadastro=matches[0].nome;}
   if(token!==version||!panel.isConnected)return;
   const mean=records.reduce((a,r)=>a+r.pontuacao,0)/records.length;
   const d=first.periodo.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+à\s+\1\/\2\/\3$/);
   const suggested=d?`${d[3]}-${d[2]}-${d[1]}`:'';
   pending={turma:turma.id,records,eligible,suggested};
   preview.innerHTML=`<p><b>${safeText(file.name)}</b> — ${records.length} notas validadas por matrícula.</p><p>${safeText(first.curso)} · ${safeText(first.turma)} · ${safeText(first.avaliacao)}</p><p>Média: <b>${safeText(scoreFmt(mean))}%</b> · ${first.acertos+first.erros} questões por estudante.</p><p>Agendamento no relatório: ${safeText(first.periodo)}</p><p class="hint">Selecione uma aplicação histórica correspondente. Se não existir, cadastre-a na Agenda como Aplicado, na data real do relatório. Não utilize um agendamento futuro.</p><label>Aplicação cadastrada<select id="resultApplication"><option value="">Selecione</option>${eligible.filter(a=>!suggested||a.data_aplicacao===suggested).map(a=>`<option value="${safeText(a.id)}">${safeText(a.sim.nome)} · ${safeText(dateFmt(a.data_aplicacao))}</option>`).join('')}</select></label><label>Data efetiva da aplicação<input type="date" id="resultDate" value="${suggested}" readonly></label><label><input type="checkbox" id="resultDateConfirmed"> Confirmo a data efetiva da aplicação e a importação somente das notas gerais.</label><div class="table-wrap"><table><thead><tr><th>Matrícula</th><th>Estudante cadastrado</th><th>Nota (%)</th><th>Acertos</th><th>Erros</th></tr></thead><tbody>${records.map(r=>`<tr><td>${safeText(r.matricula)}</td><td>${safeText(r.cadastro)}</td><td>${safeText(scoreFmt(r.pontuacao))}</td><td>${r.acertos}</td><td>${r.erros}</td></tr>`).join('')}</tbody></table></div><p class="hint">Nenhuma nota gravada. Acertos e erros são apenas exibidos nesta etapa.</p><div id="resultImportStatus" aria-live="polite"></div>`;
   const date=preview.querySelector('#resultDate'),check=preview.querySelector('#resultDateConfirmed');const select=preview.querySelector('#resultApplication');const update=()=>btn.disabled=!(pending&&select.value&&date.value&&date.validity.valid&&check.checked&&!busy);select.onchange=()=>{date.value=eligible.find(a=>a.id===select.value)?.data_aplicacao||suggested;check.checked=false;update();};check.onchange=update;update();
  }catch(err){if(token===version){pending=null;preview.textContent=err.message||'Falha na validação.';}}
 };
 btn.onclick=async()=>{
  if(!pending||busy||btn.disabled)return;
  const date=preview.querySelector('#resultDate').value,status=preview.querySelector('#resultImportStatus');
  const chosen=pending.eligible.find(a=>a.id===preview.querySelector('#resultApplication').value);
  if(!preview.querySelector('#resultDateConfirmed').checked||!date||!chosen||chosen.data_aplicacao!==date||(pending.suggested&&pending.suggested!==date))return;
  busy=true;btn.disabled=true;fileInput.disabled=true;close.disabled=true;btn.textContent='Importando...';let saved=false;
  try{
   const verify=await saepSession.client.from('aplicacoes').select('id,status').eq('turma_id',pending.turma).eq('simulado_id',chosen.simulado_id).eq('data_aplicacao',date);if(verify.error)throw verify.error;if(verify.data?.length!==1||verify.data[0].id!==chosen.id||!['aplicada','concluida'].includes(verify.data[0].status))throw new Error('Aplicação alterada ou ambígua. Recarregue o arquivo.');
   const {data,error}=await saepSession.client.rpc('saep_importar_resultados',{p_turma_id:pending.turma,p_simulado_id:chosen.simulado_id,p_data_aplicacao:date,p_resultados:pending.records.map(({matricula,pontuacao})=>({matricula,pontuacao}))});
   if(error)throw error;if(!data?.sucesso)throw new Error('Retorno inesperado. Consulte os resultados antes de repetir.');
   saved=true;pending=null;toast(`${data.total_importados} notas importadas. Média: ${scoreFmt(data.media_turma)}%.`);
   if(panel.isConnected)await renderPedagogicalView('resultados');
  }catch(err){status.textContent=(saved?'Notas gravadas; falha na atualização: ':'Importação não confirmada: ')+(err.message||'Erro desconhecido')+'. Consulte os resultados antes de repetir.';}
  finally{busy=false;fileInput.disabled=false;close.disabled=false;btn.textContent='Confirmar importação';btn.disabled=!pending;}
 };
}
function renderResultsContent(data){
  const target=document.getElementById('pedagogicalPanel'); if(!target)return;
  if(!data.turmas.length){target.innerHTML='<p class="muted">Não há turmas disponíveis para este perfil.</p>';return;}
  const maps=pedMaps(data);
  const draw=()=>{
    const f=getPedFiltered(data);
    const rows=f.results.map(r=>{const s=maps.student.get(r.aluno_id),a=maps.app.get(r.aplicacao_id),c=maps.comp.get(r.competencia_id);return `<tr><td>${safeText(dateFmt(a?.data_aplicacao))}</td><td>${safeText(maps.turma.get(a?.turma_id)||'—')}</td><td>${safeText(s?.nome||'Estudante não disponível')}</td><td>${safeText(maps.sim.get(a?.simulado_id)||'Simulado')}</td><td>${safeText(c?.codigo||'')} ${safeText(c?.descricao||(r.competencia_id===null?'Nota geral':'Competência não informada'))}</td><td>${safeText(scoreFmt(r.pontuacao))}</td></tr>`;}).join('');
    const table=rows?`<div class="table-wrap"><table><thead><tr><th>Data</th><th>Turma</th><th>Estudante</th><th>Avaliação</th><th>Competência</th><th>Pontuação</th></tr></thead><tbody>${rows}</tbody></table></div><p class="hint">${f.results.length} registro(s) de resultado. A pontuação é exibida conforme gravada no banco, sem conversão para percentual.</p>`:'<p class="muted">Nenhum resultado encontrado para os filtros selecionados.</p>';
    const heading=target.querySelector('#pedResultsTable'); if(heading)heading.innerHTML=table;
  };
target.innerHTML = `<div class="panel-heading"><div><h3>Resultados e notas</h3><p>Consulta de pontuações reais do Supabase, respeitando as permissões do seu perfil.</p></div></div>${resultImportMarkup()}${pedFiltersMarkup(data)}<div id="pedResultsTable"></div>`;

wirePedFilters(data, draw);
wireResultImportPreview();
draw();
}
// Indicadores derivados somente de itens com uma capacidade identificada.
function reportCapacityStats(details,caps){
 const byItem=new Map();
 for(const d of details){if(!d.identificador)continue;const codes=Array.isArray(d.codigos)&&d.codigos.length?d.codigos:[d.codigo||caps.find(c=>c.id===d.capacidade_id)?.codigo];const entry=byItem.get(d.identificador)||{codes:new Set(),values:new Set(),unknown:false};for(const code of codes){if(caps.some(c=>c.codigo===code))entry.codes.add(code);else entry.unknown=true;}if(Number.isFinite(d.acertos)&&d.acertos>=0&&d.acertos<=100)entry.values.add(d.acertos);else entry.unknown=true;byItem.set(d.identificador,entry);}
 const groups=caps.map(c=>{const items=[...byItem.values()].filter(e=>!e.unknown&&e.codes.size===1&&e.codes.has(c.codigo)&&e.values.size===1);return {...c,n:items.length,mean:items.length?items.reduce((n,e)=>n+[...e.values][0],0)/items.length:null};});
 return {groups,excluded:[...byItem.values()].filter(e=>e.unknown||e.codes.size!==1||e.values.size!==1).length,total:byItem.size};
}
function reportGroupLabel(x){return x.escopo==='agrupamento'||(x.codigos?.length>1)?'Agrupamento · '+(x.subfuncao||'Subfunção não informada'):'Registro original · '+(x.conhecimento||x.subfuncao||'');}
function renderCompetenciesContent(data){
 const target=document.getElementById('pedagogicalPanel');if(!target)return;
 const esc=safeText, pct=v=>scoreFmt(v)+'%', color=v=>v<60?'#b91c1c':v<75?'#a16207':'#047857';
 const level=v=>v<60?'Crítico':v<70?'Insuficiente':v<75?'Atenção':v<90?'Satisfatório':'Avançado';
 const norm=v=>resultNorm(v).replace('intepretar','interpretar').replace(/\.$/,'');
 target.innerHTML=`<div class="panel-heading"><div><h3>Diagnóstico de competências</h3><p>Prioridades pedagógicas da turma · dados do relatório original SAEP</p></div></div><div class="inline-form"><div class="form-grid"><label>Turma<select id="diagClass"><option value="">Selecione a turma</option>${data.turmas.map(t=>`<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('')}</select></label><label>Avaliação<select id="diagApp"></select></label><label>Meta interna (%)<input id="diagGoal" type="number" min="0" max="100" value="75"></label><label>Exibir<select id="diagFilter"><option value="priority">Abaixo da meta</option><option value="all">Todos os agrupamentos/cruzamentos</option></select></label></div></div><div id="diagBody" aria-live="polite"></div>`;
 const cls=target.querySelector('#diagClass'),app=target.querySelector('#diagApp'),goal=target.querySelector('#diagGoal'),filter=target.querySelector('#diagFilter'),body=target.querySelector('#diagBody');let version=0,report=null,caps=[];
 const bar=(label,v)=>`<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:12px"><span>${esc(label)}</span><b style="color:${color(v)}">${pct(v)}</b></div><div style="height:9px;background:#e2e8f0;border-radius:8px;overflow:hidden"><div style="height:100%;width:${Math.max(0,Math.min(100,v))}%;background:${color(v)}"></div></div></div>`;
 function draw(){if(!report)return;const r=report, threshold=Number(goal.value);if(goal.value===''||!Number.isFinite(threshold)||threshold<0||threshold>100){body.textContent='Informe uma meta entre 0 e 100.';return;}
 const crosses=r.cruzamentos.filter(x=>Number.isFinite(x.aproveitamento)).sort((a,b)=>a.aproveitamento-b.aproveitamento), priority=crosses.filter(x=>x.aproveitamento<threshold), shown=filter.value==='all'?crosses:priority;
 const notes=data.results.filter(x=>x.aplicacao_id===app.value&&x.competencia_id===null), stats=reportCapacityStats(r.detalhes,caps), groups=stats.groups;
 const functions=x=>x.escopo==='agrupamento'?[]:[...new Set(r.detalhes.filter(d=>d.capacidade_id===x.capacidade_id&&norm(d.conhecimento)===norm(x.conhecimento)&&norm(d.subfuncao_padrao).includes(norm(x.subfuncao))&&(!x.padrao||norm(d.subfuncao_padrao).includes(norm(x.padrao)))).map(d=>d.funcao).filter(Boolean))];
 const cards=shown.map(x=>{const f=functions(x);return `<article style="border:1px solid #dce4ec;border-left:5px solid ${color(x.aproveitamento)};border-radius:12px;padding:18px;margin:14px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><b style="color:${color(x.aproveitamento)}">${esc(level(x.aproveitamento))} · ${esc(x.codigo||x.codigos?.join(', ')||'Capacidade')}</b><strong style="font-size:26px;color:${color(x.aproveitamento)}">${pct(x.aproveitamento)}</strong></div><h3>${esc(reportGroupLabel(x))}</h3><p><b>Conhecimento(s):</b> ${esc(x.conhecimento)}</p><p><b>Capacidade:</b> ${esc(x.capacidade)}</p><p><b>Função (relatório original):</b> ${esc(f.join(' | ')||'Não identificada com segurança neste registro')}</p><p><b>Subfunção:</b> ${esc(x.subfuncao)}</p><p><b>Padrão de desempenho:</b> ${esc(x.padrao||'Não informado')}</p><p><b>Sugestão de intervenção:</b> Revisar ${esc(x.conhecimento)}, propor estudo de caso relacionado à capacidade e aplicar avaliação formativa para verificar a aprendizagem.</p></article>`;}).join('');
 body.innerHTML=`<div class="metric-grid">${metric('Média da turma',pct(r.desempenho_medio),'Relatório original','↗')}${metric('Estudantes avaliados',new Set(notes.map(n=>n.aluno_id)).size,'Notas gerais','♙')}${metric('Capacidades da matriz',caps.length,'Matriz vinculada','▤')}${metric('Abaixo da meta',priority.length,'Agrupamentos/cruzamentos · meta '+threshold+'%','!')}</div><h3>Desempenho por capacidade</h3><p class="hint">Média dos percentuais de acertos dos itens únicos com uma única capacidade identificada no relatório. Indicador derivado, não nota oficial individual. ${stats.excluded} de ${stats.total} itens excluídos por associação múltipla, desconhecida ou dados conflitantes. A cobertura pode ser parcial.</p>${groups.map(g=>g.mean===null?`<p>${esc(g.codigo)} — ${esc(g.descricao)}: sem indicador confiável</p>`:bar(g.codigo+' · '+g.descricao+' ('+g.n+' itens)',g.mean)).join('')}<h3>Prioridades pedagógicas</h3><p class="hint">Classificação interna: crítico &lt;60%; insuficiente &lt;70%; atenção &lt;75%; satisfatório &lt;90%; avançado ≥90%. Ordenação do menor aproveitamento.</p>${shown.map(x=>bar((x.codigo||x.codigos?.join(', ')||'')+' · '+reportGroupLabel(x),x.aproveitamento)).join('')}<button class="secondary" id="diagExport">Exportar diagnóstico (Excel)</button>${cards||'<p>Nenhum agrupamento ou registro abaixo da meta selecionada.</p>'}`;
 body.querySelector('#diagExport').onclick=()=>{if(!window.XLSX){toast('Leitor Excel indisponível.');return;}const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(shown.map(x=>({'Escopo':x.escopo==='agrupamento'?'Agrupamento':'Registro original','Capacidade':x.codigo||x.codigos?.join(', '),'Descrição':x.capacidade,'Função':functions(x).join(' | '),'Subfunção':x.subfuncao,'Padrão':x.padrao,'Conhecimento':x.conhecimento,'Aproveitamento (%)':x.aproveitamento,'Classificação':level(x.aproveitamento),'Meta (%)':threshold}))), 'Diagnóstico');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(groups.map(g=>({'Código':g.codigo,'Capacidade':g.descricao,'Itens únicos':g.n,'Média derivada (%)':g.mean,'Itens excluídos no relatório':stats.excluded,'Total de itens no relatório':stats.total}))), 'Capacidades');XLSX.writeFile(wb,'SAEP_Diagnostico.xlsx');};
 }
 async function load(){const token=++version;report=null;caps=[];body.textContent='Selecione turma e avaliação.';if(!cls.value||!app.value)return;body.textContent='Consultando relatório no Supabase...';try{const res=await saepSession.client.from('relatorios_competencia_saep').select('matriz_id,desempenho_medio,cruzamentos,detalhes').eq('aplicacao_id',app.value).maybeSingle();if(res.error)throw res.error;if(token!==version||!target.isConnected)return;if(!res.data){body.textContent='Nenhum relatório por competência importado para esta avaliação. Utilize a aba Relatórios.';return;}const m=await saepSession.client.from('capacidades_matriz').select('id,codigo,descricao,ordem').eq('matriz_id',res.data.matriz_id).order('ordem');if(m.error)throw m.error;if(token!==version||!target.isConnected)return;report=res.data;caps=m.data||[];draw();}catch(e){if(token===version)body.textContent='Não foi possível carregar o diagnóstico: '+e.message;}}
 function refresh(){app.innerHTML='<option value="">Selecione a avaliação</option>'+data.applications.filter(a=>a.turma_id===cls.value).map(a=>`<option value="${esc(a.id)}">${esc(data.simulados.find(s=>s.id===a.simulado_id)?.nome||'Simulado')} · ${esc(dateFmt(a.data_aplicacao))}</option>`).join('');load();}
 cls.onchange=refresh;app.onchange=load;goal.onchange=draw;filter.onchange=draw;refresh();
}
// Importação de relatório original SAEP, sem duplicar notas gerais.
function parseCompetencyReport(wb){
 const names=['Cruzamento','Itens','Detalhes'];
 const rows=names.map(n=>{const name=wb.SheetNames.find(s=>resultNorm(s)===resultNorm('D. por Competência - '+n));if(!name)throw Error('Aba ausente: '+n);return XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:false,blankrows:true});});
 const norm=resultNorm, txt=v=>String(v??'').trim();
 const num=(v,pct=false)=>{const s=txt(v);if(!(pct?/^\d+(?:[,.]\d+)?\s*%$/:/^\d+(?:[,.]\d+)?$/).test(s))throw Error('Indicador inválido: '+s);const n=Number(s.replace('%','').replace(',','.'));if(!Number.isFinite(n)||(pct&&n>100))throw Error('Indicador fora da faixa.');return n;};
 const meta=rows[0][5].slice(0,6).map(txt);
 for(const r of rows){if(r[5].slice(0,6).map(txt).join('|')!==meta.join('|'))throw Error('Indicadores divergentes entre abas.');}
 const [curso,avaliacao,periodo,media,acertos,erros]=meta;
 const header=(r,keys)=>{const i=r.findIndex(x=>keys.every((k,j)=>norm(x[j])===norm(k)));if(i<0)throw Error('Cabeçalho não encontrado: '+keys[0]);return i;};
 const crossKeys=['Subfunção','Padrão de desempenho','Capacidade','Conhecimento','Aproveitamento'];
 const itemKeys=['Identificador','Dificuldade','Acertos','Erros','Gabarito','A','B','C','D','E','Em branco'];
 const cross=rows[0].slice(header(rows[0],crossKeys)+1).filter(r=>r.some(Boolean)).map(r=>({subfuncao:txt(r[0]),padrao:txt(r[1]),capacidade:txt(r[2]),conhecimento:txt(r[3]),aproveitamento:num(r[4],true)}));
 const item=r=>{if(!/^SAEP_\d+$/i.test(txt(r[0]))||! /^[A-E]$/.test(txt(r[4])))throw Error('Item inválido.');return {identificador:txt(r[0]),dificuldade:txt(r[1]),acertos:num(r[2],true),erros:num(r[3],true),gabarito:txt(r[4]),distribuicao:r.slice(5,11).map(v=>num(v,true))};};
 const items=rows[1].slice(header(rows[1],itemKeys)+1).filter(r=>r.some(Boolean)).map(item);
 let context=null,q=null;const details=[],turmas=new Set(),matriculas=new Set();
 for(const r of rows[2].slice(10)){
  if(!r.some(Boolean))continue;
  if(norm(r[0])==='(avaliar a capacidade de) capacidade'||norm(r[0])==='identificador'||norm(r[0])==='dr')continue;
  if(/^SAEP_\d+$/i.test(txt(r[0]))){if(!context)throw Error('Item sem contexto.');q=item(r);details.push({...context,...q});continue;}
  if(txt(r[0])==='MG' || (txt(r[3])&&txt(r[5])&&q&& !txt(r[4]).endsWith('%'))){if(!q)throw Error('Resposta sem item.');turmas.add(txt(r[3]));matriculas.add(txt(r[5]));continue;}
  if(txt(r[4]).endsWith('%')){context={capacidade:txt(r[0]),subfuncao_padrao:txt(r[1]),funcao:txt(r[2]),conhecimento:txt(r[3]),aproveitamento:num(r[4],true)};q=null;continue;}
  throw Error('Linha de detalhes não reconhecida.');
 }
 if(!cross.length||!items.length||!details.length||turmas.size!==1||!matriculas.size)throw Error('Relatório incompleto ou com múltiplas turmas.');
 return {curso,avaliacao,periodo,media:num(media,true),acertos:num(acertos),erros:num(erros),cross,items,details,turma:[...turmas][0],matriculas:[...matriculas]};
}
// Validação somente leitura: candidatos da matriz não equivalem a vínculos avaliados.
function validateReportCrosses(groups, matrixRows){
 const norm=v=>resultNorm(v).replace(/[^a-z0-9]/g,'').replace('intepretar','interpretar');
 const parts=v=>String(v).split(/\/\/|\|/).map(norm).filter(Boolean);
 return groups.map(g=>{
  const cs=parts(g.capacidade),ks=parts(g.conhecimento);
  const candidates=matrixRows.filter(x=>norm(x.subfuncao)===norm(g.subfuncao)&&cs.includes(norm(x.capacidade))&&ks.includes(norm(x.conhecimento)));
  const missing=[...cs.filter(c=>!candidates.some(x=>norm(x.capacidade)===c)),...ks.filter(k=>!candidates.some(x=>norm(x.conhecimento)===k))];
  // Um vínculo é necessário se for a única opção para uma capacidade ou conhecimento listado.
  const required=candidates.filter(x=>candidates.filter(y=>norm(y.capacidade)===norm(x.capacidade)).length===1||candidates.filter(y=>norm(y.conhecimento)===norm(x.conhecimento)).length===1);
  return {group:g,candidates,required,missing};
 });
}
function mountCompetencyReport(data,target){
 const host=document.createElement('div');host.className='inline-form';target.insertBefore(host,target.querySelector('#pedFilterClass').closest('.inline-form'));
 host.innerHTML=`<h3>Relatório original por competência</h3><label>Aplicação<select data-cr-app><option value="">Selecione a aplicação</option>${data.applications.map(a=>`<option value="${safeText(a.id)}">${safeText(data.turmas.find(t=>t.id===a.turma_id)?.nome)} · ${safeText(data.simulados.find(s=>s.id===a.simulado_id)?.nome)} · ${safeText(dateFmt(a.data_aplicacao))}</option>`).join('')}</select></label>${canPreviewResultImport()?'<button class="secondary" data-cr-open>Importar relatório por competência (Excel)</button><div data-cr-form hidden><label>Matriz<select data-cr-matrix></select></label><label>Arquivo original<input data-cr-file type="file" accept=".xlsx,.xls"></label><p data-cr-preview></p><div data-cr-crosses></div><button class="primary" data-cr-save disabled>Confirmar importação</button></div>':''}<div data-cr-status aria-live="polite"></div><div data-cr-report></div>`;
 const el=s=>host.querySelector(s),app=el('[data-cr-app]'),status=el('[data-cr-status]'),report=el('[data-cr-report]'),file=el('[data-cr-file]'),matrix=el('[data-cr-matrix]'),save=el('[data-cr-save]'),preview=el('[data-cr-preview]');let pending=null,version=0,busy=false;
 const client=saepSession.client;
 const crossView=el('[data-cr-crosses]');
 const table=(headers,rows)=>`<div class="table-wrap"><table><thead><tr>${headers.map(x=>`<th>${safeText(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${safeText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 async function refresh(){const token=++version;pending=null;if(save)save.disabled=true;if(file)file.value='';if(preview)preview.textContent='';if(crossView)crossView.innerHTML='';report.innerHTML='';status.textContent='';if(matrix)matrix.innerHTML='';const a=data.applications.find(x=>x.id===app.value);if(!a)return;try{const res=await client.from('relatorios_competencia_saep').select('arquivo_nome,desempenho_medio,acertos_medio,erros_medio,cruzamentos,itens,detalhes').eq('aplicacao_id',a.id).maybeSingle();if(res.error)throw res.error;if(token!==version)return;if(res.data){const r=res.data;report.innerHTML=`<p><b>${safeText(r.arquivo_nome)}</b> · Média ${scoreFmt(r.desempenho_medio)}% · Acertos ${scoreFmt(r.acertos_medio)} · Erros ${scoreFmt(r.erros_medio)}</p><h4>Agrupamentos ou cruzamentos originais</h4><p>O aproveitamento pertence ao registro original; agrupamentos não equivalem a cruzamentos individuais confirmados.</p>${table(['Capacidade','Conhecimento','Subfunção','Padrão','Aproveitamento (%)'],r.cruzamentos.map(x=>[x.capacidade,x.conhecimento,x.subfuncao,x.padrao,x.aproveitamento]))}<h4>Itens (registros originais; identificadores podem se repetir)</h4>${table(['Identificador','Dificuldade','Acertos (%)','Erros (%)','Gabarito'],r.itens.map(x=>[x.identificador,x.dificuldade,x.acertos,x.erros,x.gabarito]))}`;status.textContent='Relatório já importado.';return;}status.textContent='Nenhum relatório importado para esta aplicação.';if(matrix){const t=data.turmas.find(x=>x.id===a.turma_id);const m=await client.from('matrizes').select('id,itinerario_versao,versao_matriz,periodo_aplicacao').eq('curso_id',t.curso_id).eq('id',data.simulados.find(s=>s.id===a.simulado_id)?.matriz_id);if(m.error)throw m.error;if(token!==version)return;matrix.innerHTML='<option value="">Selecione a matriz</option>'+m.data.map(x=>`<option value="${safeText(x.id)}">Itinerário ${safeText(x.itinerario_versao)} · Versão ${safeText(x.versao_matriz)} · ${safeText(x.periodo_aplicacao)}</option>`).join('');}}catch(e){if(token===version)status.textContent=e.message;}}
 app.onchange=refresh;if(data.applications.length===1){app.value=data.applications[0].id;refresh();}
 if(!file)return;el('[data-cr-open]').onclick=()=>{el('[data-cr-form]').hidden=!el('[data-cr-form]').hidden;};matrix.onchange=()=>{version++;pending=null;file.value='';preview.textContent='';crossView.innerHTML='';save.disabled=true;};
 file.onchange=async()=>{const token=++version;pending=null;save.disabled=true;preview.textContent='Validando...';crossView.innerHTML='';try{const f=file.files[0],a=data.applications.find(x=>x.id===app.value),mid=matrix.value;if(!f||!a||!mid)throw Error('Selecione aplicação, matriz e arquivo.');if(f.size>10485760||!window.XLSX)throw Error('Arquivo acima de 10 MB ou leitor Excel indisponível.');const r=parseCompetencyReport(XLSX.read(await f.arrayBuffer(),{type:'array'}));const t=data.turmas.find(x=>x.id===a.turma_id),sim=data.simulados.find(x=>x.id===a.simulado_id);if(t.unidade_id!==saepSession.profile.unidade_id||resultNorm(t.nome)!==resultNorm(r.turma)||resultNorm(t.curso_nome)!==resultNorm(r.curso))throw Error('Curso, turma ou unidade incompatível.');if(!sim?.matriz_id||sim.matriz_id!==mid)throw Error('Matriz incompatível com a avaliação.');if(!['aplicada','concluida'].includes(a.status)||a.data_aplicacao>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}))throw Error('Selecione uma aplicação histórica aplicada ou concluída.');const notes=data.results.filter(x=>x.aplicacao_id===a.id&&x.competencia_id===null);const ids=new Set(notes.map(x=>x.aluno_id));const enroll=new Set(data.students.filter(x=>ids.has(x.id)).map(x=>String(x.matricula).trim()));if(enroll.size!==r.matriculas.length||r.matriculas.some(x=>!enroll.has(x)))throw Error('Matrículas não correspondem às notas gerais.');if(!notes.length||Math.abs(notes.reduce((s,x)=>s+Number(x.pontuacao),0)/notes.length-r.media)>0.51)throw Error('Média divergente das notas gerais.');const caps=await client.from('capacidades_matriz').select('id,codigo,descricao').eq('matriz_id',mid);if(caps.error)throw caps.error;const cn=x=>resultNorm(x).replace('intepretar','interpretar').replace(/\.$/,'');for(const x of [...r.cross,...r.details]){const codes=[];for(const part of x.capacidade.split(/\/\/|\|/).map(v=>v.trim())){const matches=caps.data.filter(c=>cn(c.descricao)===cn(part));if(matches.length!==1)throw Error('Capacidade não localizada na matriz: '+part);codes.push(matches[0].codigo);}x.codigos=codes;}const read=async(table,fields,key,values)=>{const out=[];for(let i=0;i<values.length;i+=50){for(let off=0;;off+=500){const z=await client.from(table).select(fields).in(key,values.slice(i,i+50)).order('id').range(off,off+499);if(z.error)throw z.error;out.push(...z.data);if(z.data.length<500)break;}}return out;};const [fs,ks]=await Promise.all([read('unidades_competencia_matriz','id','matriz_id',[mid]),read('objetos_conhecimento_matriz','id,descricao','matriz_id',[mid])]);const es=await read('elementos_competencia_matriz','id,descricao','unidade_competencia_id',fs.map(x=>x.id));const xs=await read('elemento_capacidade_objeto','id,elemento_id,capacidade_id,objeto_id','elemento_id',es.map(x=>x.id));const mr=xs.map(x=>({id:x.id,subfuncao:es.find(e=>e.id===x.elemento_id)?.descricao,capacidade:caps.data.find(c=>c.id===x.capacidade_id)?.descricao,codigo:caps.data.find(c=>c.id===x.capacidade_id)?.codigo,conhecimento:ks.find(k=>k.id===x.objeto_id)?.descricao}));if(mr.some(x=>!x.subfuncao||!x.capacidade||!x.conhecimento))throw Error('Matriz incompleta ou inacessível.');const validation=validateReportCrosses(r.cross,mr);if(token!==version||!host.isConnected)return;crossView.innerHTML='<h4>Validação de cruzamentos — somente leitura</h4><p>Necessário = único vínculo possível para um dos termos do grupo; possível = associação não comprovada. Percentual pertence ao grupo.</p>'+table(['Subfunção','Capacidade','Conhecimento','Situação'],validation.flatMap(v=>v.candidates.map(x=>[x.subfuncao,x.codigo,x.conhecimento,v.missing.length?'Grupo inconsistente':v.required.includes(x)?'Necessário no grupo':'Possível — não confirmado'])))+table(['Grupo','Aproveitamento original','Candidatos','Necessários','Pendências'],validation.map(v=>[v.group.subfuncao,v.group.aproveitamento+'%',v.candidates.length,v.required.length,v.missing.length?'Termos sem vínculo: '+v.missing.join(', '):'Nenhuma ausência de vínculo']));preview.textContent=`PRÉVIA 08.7 — ${r.turma} · Excel: ${r.avaliacao} · Destino: ${sim.nome} (${dateFmt(a.data_aplicacao)}) · Média original ${r.media}% · ${r.matriculas.length} matrículas · ${r.cross.length} agrupamentos · ${new Set(r.items.map(x=>x.identificador)).size} questões únicas · ${r.details.length} detalhes. Capacidades: ${[...new Set(r.cross.flatMap(x=>x.codigos))].sort().join(', ')}. Nenhum dado gravado. Matriz: ${mr.length} cruzamentos · ${validation.reduce((n,v)=>n+v.candidates.length,0)} candidatos · ${validation.reduce((n,v)=>n+(v.missing.length?0:v.required.length),0)} necessários · ${validation.filter(v=>v.missing.length).length} grupos inconsistentes. Vínculos por questão ainda não comprovados.`;if(validation.some(v=>v.missing.length))throw Error("Há agrupamentos inconsistentes; gravação bloqueada.");pending={p_aplicacao_id:a.id,p_matriz_id:mid,p_arquivo_nome:f.name,p_periodo_vigencia:r.periodo,p_desempenho_medio:r.media,p_acertos_medio:r.acertos,p_erros_medio:r.erros,p_cruzamentos:r.cross.map(x=>({...x,escopo:"agrupamento"})),p_itens:r.items,p_detalhes:r.details};save.disabled=false;}catch(e){if(token===version)preview.textContent=e.message;}};
 save.textContent='Confirmar importação dos agrupamentos — 08.7';save.disabled=true;
 save.onclick=async()=>{if(!pending||busy||!canPreviewResultImport())return;if(!confirm('Confirma a gravação do relatório original nesta aplicação? Os percentuais pertencem aos agrupamentos; nenhum cruzamento individual será confirmado.'))return;const payload=pending;pending=null;busy=true;save.disabled=true;app.disabled=matrix.disabled=file.disabled=true;try{const res=await client.rpc('saep_importar_relatorio_competencia',payload);if(res.error)throw res.error;if(!res.data?.sucesso)throw Error('Retorno não confirmado.');await refresh();toast('Relatório importado.');}catch(e){status.textContent='Importação não confirmada: '+e.message+'. Selecione novamente a aplicação para consultar antes de repetir.';}finally{busy=false;app.disabled=matrix.disabled=file.disabled=false;}};
}

function mountGlobalReports(data,target){
 const profile=saepSession.profile, manager=profile?.ativo===true&&['administrador','coordenacao'].includes(profile.papel);
 const old=document.createElement('div');while(target.firstChild)old.appendChild(target.firstChild);target.appendChild(old);
 const nav=document.createElement('div');nav.className='inline-form';nav.innerHTML='<button class="primary" data-tab="ped">Relatórios pedagógicos</button> '+(manager?'<button class="secondary" data-tab="ger">Relatórios gerenciais</button>':'');target.prepend(nav);
 const global=document.createElement('div');global.className='inline-form';old.prepend(global);
 const ger=document.createElement('div');ger.hidden=true;target.appendChild(ger);
 const esc=safeText, fmt=v=>v==null?'—':scoreFmt(v)+'%', mean=rs=>rs.length?rs.reduce((s,r)=>s+Number(r.pontuacao),0)/rs.length:null;
 const valid=r=>r.competencia_id===null&&r.pontuacao!=null&&r.pontuacao!==''&&Number.isFinite(Number(r.pontuacao))&&Number(r.pontuacao)>=0&&Number(r.pontuacao)<=100;
 const statusLabel=v=>({aplicada:'Aplicada',concluida:'Concluída',cancelada:'Cancelada',agendada:'Agendada'}[v]||v);
 const table=(headers,rows)=>'<div class="table-wrap"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>'<td>'+esc(x==null?'—':typeof x==='number'&&(headers[i].includes('(%)')||(headers[0]==='Indicador'&&(/\(%\)|\(p\.p\.\)/.test(String(r[0])))))?scoreFmt(x):x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const opts=(rows)=>rows.map(([id,n])=>`<option value="${esc(id)}">${esc(n)}</option>`).join('');
 const courses=[...new Map(data.turmas.map(t=>[t.curso_id,t.curso_nome])).entries()];
 const label=a=>`${data.turmas.find(t=>t.id===a.turma_id)?.nome||'—'} · ${data.simulados.find(s=>s.id===a.simulado_id)?.nome||'Simulado'} · ${dateFmt(a.data_aplicacao)}`;
 const bars=(rows,i,errors=false)=>rows.filter(r=>r[i]!=null&&Number.isFinite(Number(r[i]))).map(r=>{const v=Math.max(0,Math.min(100,Number(r[i]))),color=errors?'#a63c38':v>=75?'#16805b':'#b45309';return '<div class="saep-bar" style="margin:6px 0;break-inside:avoid">'+esc(r[0])+' — '+esc(fmt(v))+'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 12" width="100%" height="14" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="300" height="12" fill="#e5e7eb"/><rect width="'+v*3+'" height="12" fill="'+color+'"/>'+(!errors?'<line x1="225" x2="225" y1="0" y2="12" stroke="#222" stroke-dasharray="3 2"/>':'')+'</svg></div>';}).join('');
 const studentStats=rs=>{const by=new Map();for(const r of rs){if(!by.has(r.aluno_id))by.set(r.aluno_id,[]);by.get(r.aluno_id).push(r);}const means=[...by.values()].map(mean);const below=means.filter(v=>v<75).length;return [means.length,below,means.length-below,means.length?below*100/means.length:null];};
 const distribution=rs=>{const [total,below,above,pct]=studentStats(rs);if(!total)return '<p>Sem notas válidas no recorte.</p>';return '<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;break-inside:avoid"><svg aria-hidden="true" viewBox="0 0 120 120" width="110" height="110"><circle cx="60" cy="60" r="44" fill="none" stroke="#b45309" stroke-width="16"/><circle cx="60" cy="60" r="44" fill="none" stroke="#16805b" stroke-width="16" pathLength="100" stroke-dasharray="'+(100-pct)+' 100" transform="rotate(-90 60 60)"/></svg><div><b>Na meta ou acima: '+above+' ('+fmt(100-pct)+')</b><br>Abaixo da meta: '+below+' ('+fmt(pct)+')</div></div>';};
 const difficulty=v=>({'Medio':'Médio','Facil':'Fácil','Muito Facil':'Muito fácil','Dificil':'Difícil','Muito Dificil':'Muito difícil'}[v]||v);
 const card=(k,v)=>'<div style="border:1px solid #aab5c0;border-radius:8px;padding:10px;break-inside:avoid"><small>'+esc(k)+'</small><div style="font-size:1.35em;font-weight:bold">'+esc(v)+'</div></div>';
 const cards=entries=>'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:12px 0">'+entries.map(([k,v])=>card(k,v)).join('')+'</div>';
 const numeric=v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=100;
 const unitIds=[...new Set(data.turmas.map(t=>t.unidade_id).filter(Boolean))];
 let unitNames=new Map();
 const unitReady=unitIds.length?Promise.resolve(saepSession.client.from('unidades').select('id,nome').in('id',unitIds)).then(({data,error})=>{if(!error)unitNames=new Map((data||[]).map(u=>[u.id,u.nome]));}).catch(()=>{}):Promise.resolve();

 function mount(host,management){
 host.innerHTML=`<h3>${management?'Relatório gerencial da unidade':'Diagnóstico pedagógico global'}</h3><p class="hint">Notas gerais válidas; médias por registro de avaliação. Meta interna de 75%, não oficial.</p><div class="form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px"><label>Curso<select data-course><option value="">Todos os cursos</option>${opts(courses)}</select></label><label>Turma<select data-class></select></label><label>Avaliação<select data-app></select></label><label>De<input type="date" data-from></label><label>Até<input type="date" data-to></label></div><div data-output aria-live="polite"></div><button class="secondary" data-xls disabled>Exportar Excel</button> <button class="secondary" data-print disabled>Imprimir / salvar PDF</button>`;
 const q=s=>host.querySelector(s), c=q('[data-course]'),t=q('[data-class]'),a=q('[data-app]'),from=q('[data-from]'),to=q('[data-to]'),out=q('[data-output]'),xls=q('[data-xls]'),print=q('[data-print]');let version=0,sheets=[],scope=[];
 function contextRows(apps){const ts=data.turmas.filter(y=>(!c.value||y.curso_id===c.value)&&(!t.value||y.id===t.value)&&(!a.value||apps.some(z=>z.turma_id===y.id)));const us=[...new Set(ts.map(y=>y.unidade_id).filter(Boolean))];return [['Campo','Valor'],['Unidade',us.map(id=>unitNames.get(id)||'Unidade não identificada').join(' | ')||'Sem unidade no recorte'],['Curso',c.selectedOptions[0]?.textContent||''],['Turma',t.selectedOptions[0]?.textContent||''],['Avaliação',a.value?`${data.simulados.find(z=>z.id===apps[0]?.simulado_id)?.nome||'Simulado'} · ${dateFmt(apps[0]?.data_aplicacao)}`:'Todas as avaliações'],['De',from.value||'Sem início'],['Até',to.value||'Sem fim'],['Meta interna','75% (não oficial)'],['Método','Média por registro de nota geral válida; classificação pela média de cada estudante no recorte antes do arredondamento']];}
 function filters(){const tv=t.value,av=a.value;const ts=data.turmas.filter(x=>!c.value||x.curso_id===c.value);t.innerHTML='<option value="">Todas as turmas</option>'+opts(ts.map(x=>[x.id,x.nome]));t.value=ts.some(x=>x.id===tv)?tv:'';const as=data.applications.filter(x=>ts.some(y=>y.id===x.turma_id)&&(!t.value||x.turma_id===t.value)&&(!from.value||x.data_aplicacao>=from.value)&&(!to.value||x.data_aplicacao<=to.value));a.innerHTML='<option value="">Todas as avaliações</option>'+opts(as.map(x=>[x.id,label(x)]));a.value=as.some(x=>x.id===av)?av:'';return as.filter(x=>!a.value||x.id===a.value);}
 async function draw(){const token=++version,apps=filters();sheets=[];xls.disabled=print.disabled=true;if(from.value&&to.value&&from.value>to.value){out.textContent='Período inválido.';return;}if(!management){target.saepReportScope={apps:new Set(apps.map(x=>x.id)),turmas:new Set(data.turmas.filter(x=>(!c.value||x.curso_id===c.value)&&(!t.value||x.id===t.value)&&(!a.value||apps.some(y=>y.turma_id===x.id))).map(x=>x.id))};const legacy=target.querySelector('#pedFilterClass');if(legacy){legacy.value=t.value;legacy.dispatchEvent(new Event('change'));}const legacyApp=target.querySelector('#pedFilterApplication');if(legacyApp){legacyApp.value=a.value;legacyApp.dispatchEvent(new Event('change'));}}const ids=new Set(apps.filter(x=>x.status!=='cancelada').map(x=>x.id)),notes=data.results.filter(r=>ids.has(r.aplicacao_id)&&valid(r));const rows=apps.map(x=>{const ns=notes.filter(r=>r.aplicacao_id===x.id);return [label(x),statusLabel(x.status),new Set(ns.map(r=>r.aluno_id)).size,ns.length,mean(ns)];});const studentMeans=[...new Set(notes.map(r=>r.aluno_id))].map(id=>mean(notes.filter(r=>r.aluno_id===id)));const summary=[['Indicador','Valor'],['Estudantes avaliados',new Set(notes.map(r=>r.aluno_id)).size],['Notas gerais',notes.length],['Média (%)',mean(notes)],['Aplicações no recorte',apps.length],['Aplicações com notas',rows.filter(r=>r[3]>0).length],['Aplicações canceladas',apps.filter(x=>x.status==='cancelada').length],['Meta interna (%)',75],['Estudantes abaixo da meta',studentMeans.filter(v=>v<75).length],['Estudantes na meta ou acima',studentMeans.filter(v=>v>=75).length],['Distância da meta (p.p.)',notes.length?mean(notes)-75:null]];sheets=[['Resumo',summary],['Aplicações',[['Avaliação','Status','Estudantes','Notas','Média (%)'],...rows]]];out.innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0">'+summary.slice(1).map(([k,v])=>'<div style="border:1px solid #aab5c0;border-radius:8px;padding:12px"><small>'+esc(k)+'</small><div style="font-size:1.5em;font-weight:bold">'+esc(k.includes('(%)')?fmt(v):k.includes('(p.p.)')?scoreFmt(v):v)+'</div></div>').join('')+'</div>'+table(sheets[1][1][0],rows.filter(r=>r[1]!=='Cancelada'))+(rows.some(r=>r[1]==='Cancelada')?'<details><summary>Aplicações canceladas</summary>'+table(sheets[1][1][0],rows.filter(r=>r[1]==='Cancelada'))+'</details>':'');if(management){const cr=courses.filter(([id])=>!c.value||id===c.value).map(([id,n])=>{const ns=notes.filter(r=>apps.some(x=>x.id===r.aplicacao_id&&data.turmas.some(y=>y.id===x.turma_id&&y.curso_id===id)));return [n,new Set(ns.map(r=>r.aluno_id)).size,ns.length,mean(ns)];});sheets.push(['Cursos',[['Curso','Estudantes','Notas','Média (%)'],...cr]]);const tr=data.turmas.filter(y=>apps.some(x=>x.turma_id===y.id)).map(y=>{const ns=notes.filter(r=>apps.some(x=>x.id===r.aplicacao_id&&x.turma_id===y.id));return [y.nome,new Set(ns.map(r=>r.aluno_id)).size,ns.length,mean(ns)];});sheets.push(['Turmas',[['Turma','Estudantes','Notas','Média (%)'],...tr]]);const priorityHeaders=['Grupo','Estudantes avaliados','Abaixo da meta','Na meta ou acima','Abaixo da meta (%)'];const priority=(groups,match)=>groups.map(([id,name])=>[name,...studentStats(notes.filter(r=>apps.some(x=>x.id===r.aplicacao_id&&match(x,id))))]).filter(r=>r[1]>0).sort((a,b)=>b[4]-a[4]||b[2]-a[2]);const pc=priority(courses,(x,id)=>data.turmas.some(y=>y.id===x.turma_id&&y.curso_id===id));const pt=priority(data.turmas.map(y=>[y.id,y.nome]),(x,id)=>x.turma_id===id);sheets.push(['Prioridades cursos',[priorityHeaders,...pc]],['Prioridades turmas',[priorityHeaders,...pt]]);out.innerHTML+='<h4>Distribuição dos estudantes por atingimento da meta</h4>'+distribution(notes)+'<p class="hint">Classificação pela média das notas válidas de cada estudante no recorte, antes do arredondamento.</p><h4>Acompanhamento por curso</h4>'+table(priorityHeaders,pc)+'<h4>Acompanhamento por turma</h4>'+table(priorityHeaders,pt);out.innerHTML+= '<h4>Comparativo por curso</h4>'+bars(cr,3)+table(sheets[2][1][0],cr)+'<h4>Comparativo por turma</h4>'+bars(tr,3)+table(sheets[3][1][0],tr)+'<p class="hint">Avaliações de matrizes distintas não são necessariamente equivalentes.</p>';}
 else if(a.value){out.innerHTML+='<p>Consultando relatório original...</p>';try{const {data:r,error}=await saepSession.client.from('relatorios_competencia_saep').select('matriz_id,desempenho_medio,cruzamentos,itens').eq('aplicacao_id',a.value).maybeSingle();if(error)throw error;if(token!==version||!host.isConnected||saepSession.profile!==profile)return;out.lastElementChild.remove();if(r){const groups=(r.cruzamentos||[]).slice().sort((x,y)=>Number(x.aproveitamento)-Number(y.aproveitamento)).map(x=>[x.subfuncao,x.codigos?.join(', ')||x.codigo||x.capacidade,x.conhecimento,x.aproveitamento]);const items=(r.itens||[]).slice().sort((x,y)=>Number(y.erros)-Number(x.erros)).map(x=>[x.identificador,difficulty(x.dificuldade),x.acertos,x.erros]);const caps=await saepSession.client.from('capacidades_matriz').select('id,codigo').eq('matriz_id',r.matriz_id);const knowledge=await saepSession.client.from('objetos_conhecimento_matriz').select('id').eq('matriz_id',r.matriz_id);if(token!==version||!host.isConnected||saepSession.profile!==profile)return;const groupedBelow=groups.filter(z=>numeric(z[3])&&Number(z[3])<75).length;const itemMap=new Map();for(const z of items){if(!z[0])continue;const prev=itemMap.get(z[0])||[];prev.push(z[3]);itemMap.set(z[0],prev);}const reliable=[...itemMap.entries()].filter(([id,v])=>v.every(numeric)&&v.every(n=>Number(n)===Number(v[0]))).map(([id,v])=>[id,Number(v[0])]).sort((a,b)=>b[1]-a[1]);const itemBelow=reliable.filter(v=>v[1]>50).length;const diag=[['Capacidades da matriz',caps.error?'Indisponível':(caps.data||[]).length],['Conhecimentos da matriz',knowledge.error?'Indisponível':(knowledge.data||[]).length],['Agrupamentos abaixo da meta',groupedBelow],['Questões distintas',itemMap.size],['Questões com mais de 50% de erros',itemBelow],['Questões sem percentual único confiável',itemMap.size-reliable.length]];sheets[0][1].push(...diag);sheets.push(['Agrupamentos' ,[['Subfunção','Capacidades associadas','Conhecimentos associados','Aproveitamento original (%)'],...groups]],['Itens originais',[['Identificador','Dificuldade','Acertos (%)','Erros (%)'],...items]]);out.innerHTML+=cards(diag)+'<p class="hint">Capacidades e conhecimentos são totais da matriz, não notas individuais. Questões com percentuais conflitantes são excluídas do indicador de erros.</p><h4>Diagnóstico por agrupamento</h4><p>Média original: '+esc(fmt(r.desempenho_medio))+' · Percentuais pertencem aos agrupamentos, não às capacidades isoladas.</p>'+table(sheets[2][1][0],groups)+'<h4>Questões com maior percentual de erros</h4>'+(reliable.length?bars(reliable.slice(0,7),1,true):'<p>Sem questões com percentual único confiável.</p>')+'<h4>Questões — registros originais</h4><p>Identificadores podem se repetir.</p>'+table(sheets[3][1][0],items);}else out.innerHTML+='<p>Nenhum relatório original importado.</p>';}catch(e){if(token!==version)return;out.textContent='Falha na consulta: '+e.message;return;}}
 else out.innerHTML+='<p>Selecione uma avaliação para visualizar os agrupamentos e questões originais.</p>';await unitReady;if(token===version&&host.isConnected&&saepSession.profile===profile){scope=contextRows(apps);xls.disabled=print.disabled=false;}}
 [c,t,a,from,to].forEach(e=>e.addEventListener('change',()=>{if(e===c){t.value='';a.value='';}if(e===t)a.value='';draw();}));xls.onclick=()=>{if(!window.XLSX)return toast('Biblioteca Excel indisponível.');const wb=XLSX.utils.book_new();[...sheets,['Recorte',scope]].forEach(([n,rows])=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((_,i)=>({wch:Math.min(65,Math.max(14,...rows.map(r=>String(r[i]??'').length+2)))}));if(n!=='Resumo')ws['!autofilter']={ref:ws['!ref']};rows.slice(1).forEach((r,j)=>r.forEach((v,i)=>{if(typeof v==='number'&&(String(rows[0][i]).includes('(%)')||(n==='Resumo'&&(/\(%\)|\(p\.p\.\)/.test(String(r[0]))))))ws[XLSX.utils.encode_cell({r:j+1,c:i})].z='0.00';}));XLSX.utils.book_append_sheet(wb,ws,n);});XLSX.writeFile(wb,management?'SAEP_Gerencial.xlsx':'SAEP_Pedagogico.xlsx');};print.onclick=()=>{const w=window.open('','_blank');if(!w)return toast('Permita a abertura de janelas para imprimir.');w.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>SAEP - Relatório</title><style>@page{size:A4;margin:12mm}body{font:10px Arial;margin:0;color:#18364d}h1{font-size:21px;margin:8px 0}h4{font-size:13px;break-after:avoid;margin:12px 0 5px}table{border-collapse:collapse;width:100%;margin-bottom:10px}td,th{border:1px solid #aab5c0;padding:4px;text-align:left;overflow-wrap:anywhere}th{background:#e8eef4}thead{display:table-header-group}tr{break-inside:avoid}svg{display:block}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style><p>SAEP Inteligente · Monitoramento institucional</p><h1>'+esc(management?'Relatório gerencial':'Relatório pedagógico global')+'</h1><p>'+scope.slice(1,7).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')+'</p>'+out.innerHTML.replace(/<details>/g,'<details open>')+'<p>Meta interna não oficial. Médias por registro de avaliação; classificação antes do arredondamento.</p></html>');w.document.close();w.focus();w.print();};draw();}
 mount(global,false);if(manager)mount(ger,true);nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{const isGer=b.dataset.tab==='ger';old.hidden=isGer;ger.hidden=!isGer;nav.querySelectorAll('button').forEach(x=>x.className=x===b?'primary':'secondary');});
}

function renderReportsContent(data){
  const target=document.getElementById('pedagogicalPanel'); if(!target)return;
  if(!data.turmas.length){target.innerHTML='<p class="muted">Não há turmas disponíveis para este perfil.</p>';return;}
  target.saepReportScope=null;
  const maps=pedMaps(data);
  const draw=()=>{
    const f=getPedFiltered(data), byStudent=new Map(), byComp=new Map();const scope=target.saepReportScope;if(scope){f.students=f.students.filter(x=>scope.turmas.has(x.turma_id));const ids=new Set(f.students.map(x=>x.id));f.results=f.results.filter(x=>scope.apps.has(x.aplicacao_id)&&ids.has(x.aluno_id));f.interventions=f.interventions.filter(x=>ids.has(x.aluno_id));}
    f.results.forEach(r=>{
      const s=byStudent.get(r.aluno_id)||{sum:0,count:0};if(r.pontuacao!==null&&r.pontuacao!==undefined){s.sum+=Number(r.pontuacao);s.count++;}byStudent.set(r.aluno_id,s);
      if(r.competencia_id===null)return;
      const c=byComp.get(r.competencia_id||'sem')||{sum:0,count:0};if(r.pontuacao!==null&&r.pontuacao!==undefined){c.sum+=Number(r.pontuacao);c.count++;}byComp.set(r.competencia_id||'sem',c);
    });
    const studentRows=f.students.map(s=>{const g=byStudent.get(s.id)||{sum:0,count:0};const interventions=f.interventions.filter(i=>i.aluno_id===s.id).length;return `<tr><td>${safeText(s.nome)}</td><td>${safeText(maps.turma.get(s.turma_id)||'—')}</td><td>${g.count}</td><td>${g.count?scoreFmt(g.sum/g.count):'—'}</td><td>${interventions}</td></tr>`;}).join('');
    const compRows=[...byComp.entries()].map(([id,g])=>{const c=maps.comp.get(id);return `<tr><td>${safeText(c?.codigo||'—')}</td><td>${safeText(c?.descricao||'Competência não identificada')}</td><td>${g.count}</td><td>${g.count?scoreFmt(g.sum/g.count):'—'}</td></tr>`;}).join('');
    const interventionRows=f.interventions.map(i=>{const s=maps.student.get(i.aluno_id),c=maps.comp.get(i.competencia_id);return `<tr><td>${safeText(s?.nome||'—')}</td><td>${safeText(c?.codigo||'—')}</td><td>${safeText(i.descricao||'—')}</td><td>${safeText(i.status||'—')}</td><td>${safeText(saepDataHora(i.criado_em))}</td></tr>`;}).join('');
    const box=target.querySelector('#pedReportTables');if(box)box.innerHTML=`<h3>Desempenho por estudante</h3>${studentRows?`<div class="table-wrap"><table><thead><tr><th>Estudante</th><th>Turma</th><th>Notas registradas</th><th>Média da pontuação</th><th>Intervenções</th></tr></thead><tbody>${studentRows}</tbody></table></div>`:'<p class="muted">Nenhum estudante encontrado.</p>'}<h3>Desempenho por competência</h3>${compRows?`<div class="table-wrap"><table><thead><tr><th>Código</th><th>Competência</th><th>Registros</th><th>Média da pontuação</th></tr></thead><tbody>${compRows}</tbody></table></div>`:'<p class="muted">Não há notas individuais por competência. Consulte os agrupamentos do relatório original quando disponíveis.</p>'}<h3>Intervenções pedagógicas</h3>${interventionRows?`<div class="table-wrap"><table><thead><tr><th>Estudante</th><th>Competência</th><th>Descrição</th><th>Status</th><th>Data</th></tr></thead><tbody>${interventionRows}</tbody></table></div>`:'<p class="muted">Nenhuma intervenção encontrada para os filtros selecionados.</p>'}<p class="hint">Relatório calculado com os registros disponíveis no Supabase. Médias exibem a pontuação original, sem presumir escala percentual.</p>`;
  };
target.innerHTML=`<div class="panel-heading"><div><h3>Relatórios pedagógicos</h3><p>Desempenho por estudante e competência, com acompanhamento das intervenções.</p></div></div>${resultImportMarkup()}${pedFiltersMarkup(data)}<div id="pedReportTables"></div>`;

wirePedFilters(data,draw);
wireResultImportPreview();
draw();
mountCompetencyReport(data,target);
mountGlobalReports(data,target);
}
async function renderPedagogicalView(name){
  const target=document.getElementById('pedagogicalPanel'); if(!target)return;
  target.innerHTML='<p class="muted">Consultando dados pedagógicos no Supabase...</p>';
  try{
    const data=await loadPedagogicalData();
    if(!document.getElementById('pedagogicalPanel'))return;
    pedagogicalData=data;
    if(name==='resultados')renderResultsContent(data);
    else if(name==='competencias')renderCompetenciesContent(data);
    else renderReportsContent(data);
  }catch(err){
    console.error('Falha ao carregar dados pedagógicos:',err);
    if(document.getElementById('pedagogicalPanel'))target.innerHTML=`<div class="panel-heading"><div><h3>Não foi possível carregar os dados pedagógicos</h3><p>Verifique as políticas RLS e a conexão com o Supabase.</p></div></div><p class="muted">${safeText(err.message||'Erro de consulta')}</p><button class="secondary" id="retryPedagogical">Tentar novamente</button>`;
    document.getElementById('retryPedagogical')?.addEventListener('click',()=>renderPedagogicalView(name));
  }
}

function showView(name){
 if(name==='matrizes'&&!(saepSession.profile?.ativo===true&&['administrador','coordenacao'].includes(saepSession.profile.papel)))return;
 currentView = name;
 const modePill=document.getElementById('dataModePill');
 if(modePill){
  modePill.textContent=['dashboard','turmas','resultados','competencias','relatorios','agenda','professores','comunicacao','matrizes'].includes(name)?'DADOS DO SUPABASE':'DADOS DEMONSTRATIVOS';
  modePill.title=['dashboard','turmas','resultados','competencias','relatorios','agenda','professores','comunicacao','matrizes'].includes(name)?'Esta tela consulta dados reais do Supabase conforme as permissões do perfil.':'Esta área ainda utiliza dados demonstrativos ou funcionalidades em validação.';
 }
 if(name==="dashboard"){
  $("#pageTitle").textContent="Visão geral";
  $("#content").innerHTML=dashboardMarkup;
  renderDashboard();
  loadDashboardTurmas();
 } else {
  const v=views[name]; if(!v)return;
  $("#pageTitle").textContent=v[0];
  $("#content").innerHTML=v[1];
 }
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
 if(name==="turmas")renderTurmasReais();
 if(name==='matrizes')renderMatrices();
 if(["resultados","competencias","relatorios"].includes(name))renderPedagogicalView(name);
 if(name==="agenda")initAgenda();
 if(name==="professores"){initProfessors();saepGestaoProfessores();}
 if(name==="comunicacao")initMail();
 const sidebar=$("#sidebar"); if(sidebar)sidebar.classList.remove("open");
}
$("#navigation").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)showView(b.dataset.view)});
document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)showView(b.dataset.go)});
$("#mobileMenu").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#fileInput").addEventListener("change",async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  let rows;
  if(f.name.toLowerCase().endsWith(".csv")){const txt=await f.text();rows=XLSX.utils.sheet_to_json(XLSX.read(txt,{type:"string"}).Sheets[XLSX.read(txt,{type:"string"}).SheetNames[0]],{defval:""});}
  else{const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:""});}
  importedRows=rows;
  const cols=rows.length?Object.keys(rows[0]):[];
  $("#importPreview").innerHTML=`<div class="preview"><b>Arquivo lido: ${f.name}</b><p>${rows.length} registros encontrados · ${cols.length} colunas identificadas.</p><div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.slice(0,8).map(r=>`<tr>${cols.map(c=>`<td>${String(r[c]??"")}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="hint">Pré-visualização local. Ainda não houve gravação no banco de dados.</p></div>`;
  toast("Planilha carregada para pré-visualização.");
 }catch(err){toast("Não foi possível ler a planilha. Verifique o formato.");}
 e.target.value="";
});
$("#today").textContent=new Date().toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo",weekday:"short",day:"2-digit",month:"short",year:"numeric"});
renderDashboard();

// Dados locais de demonstração: serão migrados para o Supabase na integração.
let professors = [], agendaRemote=[], agendaSims=[], mailRemote=null, agendaReady=false;
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = null;
const defaultMail = {
 subject:"Agendamento de aplicação do Simulado SAEP",
 body:"Prezado(a) professor(a),\n\nInformamos que foi agendada uma aplicação do Simulado SAEP para sua turma.\n\nRecomendações para a aplicação:\n• Verifique previamente o acesso dos estudantes ao ambiente do simulado.\n• Oriente a turma sobre os objetivos e o tempo disponível.\n• Garanta condições adequadas, tranquilidade e organização do ambiente.\n• Registre ausências, intercorrências e dificuldades técnicas.\n• Ao finalizar, confirme a realização da aplicação junto à coordenação.\n\nDados do agendamento:\n{TURMA}\n{CURSO}\n{DATA}\n{PROFESSOR}\n\nAtenciosamente,",
 signature:"Coordenação Pedagógica\nSENAI – {UNIDADE}"
};
function getMail(){return mailRemote||defaultMail;}
let agendaMatrices=[], agendaClasses=[], agendaUnits=[], agendaEditId=null, agendaShowAll=false, agendaRecoveryId=null;
function agendaKey(){return 'saep_agenda_v1_'+(saepSession.profile?.id||'');}
function localRead(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function agendaEvents(){return agendaRemote;}
function agendaContext(){const {client,profile}=saepSession;if(!client||!profile?.unidade_id)throw Error('Sessão ou unidade indisponível.');return {client,profile};}
async function checked(q){const r=await q;if(r.error)throw r.error;return r.data;}
const statusDB={'Agendado':'agendada','Pendente':'pendente','Aplicado':'aplicada','Concluído':'concluida','Cancelado':'cancelada'};
async function loadContacts(){const {client,profile}=agendaContext();professors=(await checked(client.from('agenda_professores').select('id,nome,email,ativo').eq('unidade_id',profile.unidade_id).order('nome'))||[]).map(p=>({...p,name:p.nome}));}
async function loadMail(){const {client,profile}=agendaContext();const r=await checked(client.from('agenda_configuracoes').select('email_assunto,email_corpo').eq('unidade_id',profile.unidade_id).maybeSingle());mailRemote=null;if(r){let m;try{m=JSON.parse(r.email_corpo)}catch{}mailRemote={subject:r.email_assunto,body:m?.body??r.email_corpo,signature:m?.signature??''};}}
async function loadAgenda(){const {client,profile}=agendaContext();agendaReady=false;agendaRemote=[];agendaClasses=(await getTurmasDoUsuario()).filter(t=>t.unidade_id===profile.unidade_id);agendaUnits=await checked(client.from('unidades').select('id,nome').eq('id',profile.unidade_id));agendaSims=await checked(client.from('simulados').select('id,nome,ativo,matriz_id').order('nome'));agendaMatrices=await checked(client.from('matrizes').select('id,curso_id,ano_matriz,itinerario_versao,versao_matriz,periodo_aplicacao,ativo'));if(agendaCanManage()){await loadContacts();await loadMail();}else{professors=[];mailRemote=null;}const ids=agendaClasses.map(t=>t.id);const rows=ids.length?await checked(client.from('aplicacoes').select('id,turma_id,simulado_id,agenda_professor_id,data_aplicacao,horario,status,observacoes').in('turma_id',ids)):[];agendaRemote=rows.map(r=>{const t=agendaClasses.find(t=>t.id===r.turma_id),p=professors.find(p=>p.id===r.agenda_professor_id);let m={};try{const v=JSON.parse(r.observacoes);if(v?.saep_agenda===1)m=v}catch{}return {...m,id:r.id,turma_id:r.turma_id,simulado_id:r.simulado_id,professor_id:r.agenda_professor_id,turma:t?.nome||'',curso:t?.curso_nome||'',data:r.data_aplicacao,horario:r.horario?.slice(0,5)||'',professor:p?.name||'—',email:p?.email||'',status:Object.keys(statusDB).find(k=>statusDB[k]===r.status)||r.status,editable:m.saep_agenda===1&&r.status!=='concluida',avaliacao:agendaSims.find(s=>s.id===r.simulado_id)?.nome||'Avaliação'};});agendaReady=true;}
function agendaCanManage(){return ['administrador','coordenacao'].includes(saepSession.profile?.papel)&&saepSession.profile?.ativo!==false;}
function renderCalendar(){
 const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth();
 $("#monthLabel").textContent=calendarMonth.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
 const first=new Date(y,m,1),offset=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate();
 const labels=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];
 let html=labels.map(d=>`<div class="calendar-weekday">${d}</div>`).join("");
 for(let i=0;i<offset;i++)html+=`<div class="calendar-day empty"></div>`;
 for(let d=1;d<=days;d++){
  const date=new Date(y,m,d),key=`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const events=agendaEvents().filter(a=>a.data===key);
  const today=new Date();const isToday=date.toDateString()===today.toDateString();
  html+=`<button class="calendar-day ${isToday?"today":""} ${selectedCalendarDate===key?"selected":""}" data-date="${key}"><span>${d}</span><div class="day-dots">${events.map(e=>`<i class="${e.status==="Concluído"?"done-dot":e.status==="Agendado"?"scheduled-dot":"pending-dot"}" ${e.status==="Cancelado"?'style="background:#b45353"':''}></i>`).join("")}</div>${events.length?`<small>${events.length} aplicação(ões)</small>`:""}</button>`;
 }
 $("#calendarGrid").innerHTML=html;
 $("#calendarGrid").querySelectorAll("[data-date]").forEach(b=>b.addEventListener("click",()=>{selectedCalendarDate=b.dataset.date;agendaShowAll=false;renderCalendar();if(!agendaEvents().some(a=>a.data===selectedCalendarDate)&&agendaCanManage())openAgendaForm(selectedCalendarDate);else $("#selectedDay").scrollIntoView({block:"nearest"})}));
 renderSelectedDay();
}
function renderSelectedDay(){
 const target=$("#selectedDay");if(!target)return;
 if(!selectedCalendarDate&&!agendaShowAll){target.innerHTML='<h3>Aplicações do dia</h3><p>Selecione uma data no calendário ou clique em Verificar agendamentos.</p>';return;}
 const events=agendaEvents().filter(a=>agendaShowAll||a.data===selectedCalendarDate).sort((a,b)=>(a.data+' '+(a.horario||'')).localeCompare(b.data+' '+(b.horario||'')));
 const manage=agendaCanManage();
 target.innerHTML=`<h3>${agendaShowAll?'Todos os agendamentos':fmtDate(selectedCalendarDate)+' · Aplicações'}</h3><p class="hint">${events.length} aplicação(ões) · ${events.filter(a=>a.status==='Concluído').length} concluída(s) · ${events.filter(a=>a.status==='Cancelado').length} cancelada(s)</p>`+(events.length?events.map(a=>`<div class="event-card" style="flex-wrap:wrap"><div><b>${safeText(a.turma)} · ${safeText(a.avaliacao)}</b><small>${safeText(fmtDate(a.data))} · ${safeText(saepHora(a.horario))} · ${safeText(a.curso)} · ${safeText(a.professor)}</small><small>${a.emailStatus==='aguardando_confirmacao'?'E-mail: aberto no Outlook; envio não verificado':'E-mail: envio não confirmado'}</small></div><span class="status ${a.status==='Concluído'?'done':a.status==='Agendado'?'scheduled':'pending'}" ${a.status==='Cancelado'?'style="background:#fbe5e5;color:#9b3030"':''}>${safeText(a.status)}</span>${manage&&a.editable?`<div class="form-actions" style="flex-wrap:wrap"><button class="secondary" data-agenda-edit="${safeText(a.id)}">Editar / reagendar</button>${!['Concluído','Cancelado','Aplicado'].includes(a.status)?`<button class="primary" data-agenda-done="${safeText(a.id)}">✓ Confirmar aplicação</button><button class="secondary" data-agenda-cancel="${safeText(a.id)}">Cancelar aplicação</button>`:''}<button class="secondary" data-agenda-send="${safeText(a.id)}">Reenviar e-mail</button><button class="secondary" data-agenda-delete="${safeText(a.id)}">Arquivar / cancelar</button></div>`:''}</div>`).join(''):'<p>Nenhuma aplicação cadastrada.</p>');
 const change=async(id,status)=>{if(!agendaCanManage()||!agendaEvents().some(a=>a.id===id&&a.editable))return;try{const {client}=agendaContext();await checked(client.from('aplicacoes').update({status:statusDB[status||'Cancelado']}).eq('id',id).neq('status','concluida').select('id').single());await loadAgenda();if($('#calendarGrid'))renderCalendar();toast('Situação atualizada no Supabase.');}catch(e){toast(e.message||'Falha ao atualizar.');}};
 target.querySelectorAll('[data-agenda-edit]').forEach(b=>b.onclick=()=>{const a=events.find(a=>a.id===b.dataset.agendaEdit);if(a)openAgendaForm(a.data,a);});
 target.querySelectorAll('[data-agenda-done]').forEach(b=>b.onclick=()=>{if(events.find(a=>a.id===b.dataset.agendaDone)?.data>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})){toast('Aplicação futura.');return;}if(confirm('Confirmar que esta aplicação foi realizada?'))change(b.dataset.agendaDone,'Aplicado');});
 target.querySelectorAll('[data-agenda-cancel]').forEach(b=>b.onclick=()=>{if(confirm('Cancelar esta aplicação mantendo o histórico? Nenhum e-mail será enviado automaticamente.'))change(b.dataset.agendaCancel,'Cancelado');});
 target.querySelectorAll('[data-agenda-delete]').forEach(b=>b.onclick=()=>{if(confirm('Cancelar o agendamento e preservar o histórico?'))change(b.dataset.agendaDelete,null);});
 target.querySelectorAll('[data-agenda-send]').forEach(b=>b.onclick=()=>{const a=events.find(a=>a.id===b.dataset.agendaSend);if(a)openAgendaForm(a.data,a);});
}
function agendaDetails(){const t=agendaClasses.find(t=>t.id===$('#appTurma').value),p=professors.find(p=>p.id===$('#appProfessor').value);return {t,p,unit:agendaUnits.find(u=>u.id===t?.unidade_id)?.nome||''};}
function fillAgendaMail(){const {t,p,unit}=agendaDetails(),m=getMail(),date=$('#appDate').value,time=$('#appTime').value;const fields={TURMA:t?.nome||'',CURSO:t?.curso_nome||'',DATA:date?fmtDate(date)+(time?' às '+time:''):'',PROFESSOR:p?.name||'',UNIDADE:unit};const fill=s=>String(s||'').replace(/\{([A-Z_]+)\}/g,(all,k)=>Object.hasOwn(fields,k)?fields[k]:all);$('#appEmail').value=p?.email||'';$('#appCurso').value=t?.curso_nome||'';$('#appSubject').value=fill(m.subject);$('#appMessage').value=fill(m.body)+'\n\n'+fill(m.signature);}
async function openAgendaForm(date,event=null){
 if(!agendaCanManage()||!agendaReady)return;const dlg=$('#applicationForm');if(!dlg||dlg.open)return;agendaEditId=event?.id||null;agendaRecoveryId=null;
 dlg.querySelector('h3').textContent=event?'Editar / reagendar aplicação SAEP':'Nova aplicação SAEP';$('#appDate').value=date;$('#appTime').value=event?.horario||'';$('#appStatus').value=event?.status||'Agendado';
 $('#appProfessor').innerHTML='<option value="">Selecione</option>'+professors.filter(p=>p.ativo||p.id===event?.professor_id).map(p=>`<option value="${safeText(p.id)}">${safeText(p.name)}</option>`).join('');$('#appProfessor').value=event?.professor_id||'';
 $('#appTurma').innerHTML='<option value="">Selecione</option>'+agendaClasses.map(t=>`<option value="${safeText(t.id)}">${safeText(t.nome)} · ${safeText(t.curso_nome)}</option>`).join('');$('#appTurma').value=event?.turma_id||'';
 const existing=agendaSims.find(s=>s.id===event?.simulado_id);$('#appSim').value=existing?.nome||'';$('#appSim').readOnly=!!agendaEditId;$('#appTurma').disabled=!!agendaEditId;refreshAgendaMatrices(existing?.matriz_id);fillAgendaMail();if(event?.subject)$('#appSubject').value=event.subject;if(event?.message)$('#appMessage').value=event.message;$('#saveApplication').disabled=false;refreshAgendaStatus();dlg.showModal();}
function refreshAgendaMatrices(preferred){const {t}=agendaDetails(),el=$('#appMatrix');const rows=agendaMatrices.filter(m=>m.curso_id===t?.curso_id&&(m.ativo||m.id===preferred));el.innerHTML='<option value="">'+(rows.length?'Selecione a matriz':'Nenhuma matriz ativa')+'</option>'+rows.map(m=>`<option value="${safeText(m.id)}">${safeText([m.ano_matriz||m.itinerario_versao,m.versao_matriz,m.periodo_aplicacao].filter(Boolean).join(' · '))}</option>`).join('');el.value=rows.some(m=>m.id===preferred)?preferred:rows.length===1?rows[0].id:'';el.disabled=!!agendaEditId||rows.length<=1;refreshAgendaNames();}
function refreshAgendaNames(){const id=$('#appMatrix').value;$('#agendaSimNames').innerHTML=agendaSims.filter(s=>s.ativo&&s.matriz_id===id).map(s=>`<option value="${safeText(s.nome)}"></option>`).join('');$('#agendaHint').textContent=id?'Digite o nome da avaliação ou escolha uma existente.':'Selecione uma turma com matriz ativa.';}
function refreshAgendaStatus(){const scheduled=$('#appStatus').value==='Agendado';$('#sendApplication').disabled=!scheduled;$('#saveApplication').textContent=scheduled?'Salvar agendamento':'Salvar aplicação';}
async function saveAgenda(send){if(!agendaCanManage()||!agendaReady)return;const {t,p}=agendaDetails(),data=$('#appDate').value,horario=$('#appTime').value,subject=$('#appSubject').value.trim(),message=$('#appMessage').value,nome=$('#appSim').value.trim(),matriz=$('#appMatrix').value,status=statusDB[$('#appStatus').value];if(!t||!data||!nome||!matriz||!status||(status==='agendada'&&(!p||!horario))||(send&&(!p||!subject||!message.trim()||status!=='agendada'))){toast('Confira turma, matriz, avaliação, data e dados do agendamento.');return;}if(['aplicada','concluida'].includes(status)&&data>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})){toast('Aplicação realizada não pode ter data futura.');return;}if(send&&!confirm('Salvar e abrir Outlook para '+p.email+'?'))return;const popup=send?window.open('about:blank','_blank'):null;if(popup)popup.opener=null;const btn=$('#saveApplication'),sendBtn=$('#sendApplication');btn.disabled=sendBtn.disabled=true;let saved=false;try{const {client}=agendaContext();const meta=JSON.stringify({saep_agenda:1,subject,message,emailStatus:send?'aguardando_confirmacao':'nao_enviado'});const payload={agenda_professor_id:p?.id||null,data_aplicacao:data,horario:horario||null,status,observacoes:meta};if(agendaEditId){await checked(client.from('aplicacoes').update(payload).eq('id',agendaEditId).neq('status','concluida').select('id').single());saved=true;}else{const result=await checked(client.rpc('saep_cadastrar_aplicacao',{p_turma_id:t.id,p_nome_avaliacao:nome,p_data_aplicacao:data,p_horario:horario||null,p_status:status,p_agenda_professor_id:p?.id||null,p_matriz_id:matriz}));if(!result?.sucesso||!result.aplicacao_id)throw Error('Resposta de cadastro inválida. Confira a agenda.');saved=true;await checked(client.from('aplicacoes').update({observacoes:meta}).eq('id',result.aplicacao_id).select('id').single());}$('#applicationForm')?.close();selectedCalendarDate=data;calendarMonth=new Date(data+'T12:00:00');calendarMonth.setDate(1);await loadAgenda();if($('#calendarGrid'))renderCalendar();toast('Aplicação salva no Supabase.');if(send){const url='https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(p.email)+'&subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);if(popup)popup.location.href=url;else toast('Aplicação salva. Permita pop-ups para abrir Outlook.');}}catch(e){if(popup)popup.close();if(saved){$('#applicationForm')?.close();toast('Aplicação salva; falha nos dados complementares ou atualização. Confira a agenda.');try{await loadAgenda();if($('#calendarGrid'))renderCalendar();}catch{}}else toast(e.message||'Falha; confira a agenda antes de repetir.');}finally{btn.disabled=false;if($('#appStatus'))refreshAgendaStatus();}}
async function initAgenda(){
 if(!$('#calendarGrid'))return;
 $('#prevMonth').onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1);renderCalendar()};
 $('#nextMonth').onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1);renderCalendar()};
 $('#todayMonth').onclick=()=>{calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);selectedCalendarDate=null;agendaShowAll=false;renderCalendar()};
 $('#verifyAgenda').onclick=()=>{agendaShowAll=true;renderSelectedDay();$('#selectedDay').scrollIntoView({block:'nearest'});};
 $('#newApplication').onclick=()=>openAgendaForm(selectedCalendarDate||new Date().toLocaleDateString('sv-SE'));
 $('#newApplication').disabled=!agendaCanManage();$('#cancelApplication').onclick=()=>$('#applicationForm').close();
 $('#saveApplication').onclick=()=>saveAgenda(false);$('#sendApplication').onclick=()=>saveAgenda(true);
 for(const id of ['appDate','appTime','appProfessor','appTurma'])$('#'+id).onchange=()=>{if(confirm('Atualizar a mensagem com o modelo padrão? Alterações manuais serão substituídas.'))fillAgendaMail();else{const {t,p}=agendaDetails();$('#appEmail').value=p?.email||'';$('#appCurso').value=t?.curso_nome||'';}};
 $('#appMatrix').onchange=refreshAgendaNames;$('#appStatus').onchange=refreshAgendaStatus;const oldTurmaChange=$('#appTurma').onchange;$('#appTurma').onchange=()=>{$('#appSim').value='';refreshAgendaMatrices();oldTurmaChange();};$('#reloadAppMail').onclick=()=>fillAgendaMail();$('#newApplication').disabled=true;try{await loadAgenda();if(!$('#calendarGrid'))return;$('#newApplication').disabled=!agendaCanManage();renderCalendar();const old=localRead(agendaKey(),[]);if(false&&agendaCanManage()&&old.length){const b=document.createElement('button');b.className='secondary';b.textContent='Recuperar agendamentos locais';b.onclick=()=>recoverLocalAgenda(old);$('#verifyAgenda').after(b);}}catch(e){if($('#selectedDay'))$('#selectedDay').textContent='Falha ao carregar agenda: '+e.message;}
}
async function recoverLocalAgenda(old){if(!agendaCanManage()||!agendaReady)return;const e=old.find(x=>!agendaRemote.some(r=>r.id===x.id));if(!e){toast('Registros locais já recuperados.');return;}const p=professors.find(p=>p.ativo&&p.email.toLowerCase()===String(e.email).toLowerCase());if(!p){toast('Recupere primeiro o professor na aba Professores.');return;}if(!agendaClasses.some(t=>t.id===e.turma_id)){toast('Turma local não pertence à unidade atual.');return;}if(!confirm('Recuperar agendamento de '+e.data+'? Selecione a avaliação e confira os dados.'))return;await openAgendaForm(e.data,{...e,id:null,professor_id:p.id});agendaEditId=null;agendaRecoveryId=e.id;}
// 09.2 — gerenciamento de vínculos de contas existentes, separado da agenda.
async function renderProfessorLinks(root){
 const {client,profile}=saepSession;
 const live=()=>root.isConnected&&saepSession.profile===profile&&agendaCanManage();
 if(!live()||!client)return;
 root.textContent='Consultando contas e turmas...';
 const read=async(table,fields,filter)=>{const out=[];for(let offset=0;;offset+=500){const rows=await checked(filter(client.from(table).select(fields)).order('id').range(offset,offset+499));out.push(...rows);if(rows.length<500)return out;}};
 try{
 const [people,classes,courses]=await Promise.all([
 read('perfis','id,nome,email,ativo',q=>q.eq('unidade_id',profile.unidade_id).eq('papel','professor')),
 read('turmas','id,nome,ativo,curso_id',q=>q.eq('unidade_id',profile.unidade_id)),
 read('cursos','id,nome',q=>q.eq('unidade_id',profile.unidade_id))]);
 if(!live())return;
 root.innerHTML='<h3>Gerenciar vínculos com turmas</h3><p class="hint">Contas de acesso existentes. O cadastro de comunicação acima não cria uma conta. Vínculos históricos são mantidos até uma desvinculação explícita.</p><label>Professor<select id="linkProfessor"><option value="">Selecione</option>'+people.map(p=>`<option value="${safeText(p.id)}" ${p.ativo?'':'disabled'}>${safeText(p.nome)} — ${safeText(p.email)}${p.ativo?'':' (inativo)'}</option>`).join('')+'</select></label><div id="linkDetails"></div>';
 const select=root.querySelector('#linkProfessor'),details=root.querySelector('#linkDetails');let generation=0,busy=false;
 const draw=async()=>{const token=++generation,id=select.value;details.textContent='';if(!id)return;details.textContent='Consultando vínculos...';try{
 const links=await read('professor_turmas','id,turma_id',q=>q.eq('professor_id',id));if(!live()||token!==generation)return;
 const linked=new Set(links.map(l=>l.turma_id));
 details.innerHTML='<p>Selecione novas turmas ativas. Vínculos existentes não serão removidos nesta operação.</p>'+classes.filter(t=>t.ativo||linked.has(t.id)).map(t=>`<label style="display:block;margin:8px 0"><input type="checkbox" style="width:auto" value="${safeText(t.id)}" ${linked.has(t.id)?'checked disabled':''}> ${safeText(t.nome)} — ${safeText(courses.find(c=>c.id===t.curso_id)?.nome||'Curso')} ${!t.ativo?'(encerrada · histórico)':linked.has(t.id)?'(vinculada)':''}</label>`).join('')+'<p class="hint">'+links.length+' vínculo(s) registrado(s) para esta conta.</p><button class="primary" type="button" id="addProfessorLinks">Salvar novos vínculos</button><p id="linkStatus" role="status"></p>';
 const save=details.querySelector('#addProfessorLinks'),status=details.querySelector('#linkStatus');
 const existing=links.filter(l=>classes.some(t=>t.id===l.turma_id));
 details.insertAdjacentHTML('beforeend','<h3>Vínculos existentes</h3><div class="table-wrap"><table><thead><tr><th>Turma</th><th>Situação</th><th>Ação</th></tr></thead><tbody>'+ (existing.map(l=>{const t=classes.find(t=>t.id===l.turma_id);return `<tr><td>${safeText(t.nome)}</td><td>${t.ativo?'Ativa':'Encerrada · histórico'}</td><td><button type="button" class="secondary" data-unlink="${safeText(l.id)}">Desvincular</button></td></tr>`;}).join('')||'<tr><td colspan="3">Nenhum vínculo nesta unidade.</td></tr>')+'</tbody></table></div>');
 const lock=flag=>{select.disabled=save.disabled=flag;details.querySelectorAll('button[data-unlink],input:not([checked])').forEach(el=>el.disabled=flag);};
 details.querySelectorAll('[data-unlink]').forEach(b=>b.onclick=async()=>{
 if(busy||!live()||select.value!==id||token!==generation)return;
 const link=existing.find(l=>l.id===b.dataset.unlink),t=classes.find(t=>t.id===link?.turma_id);if(!link||!t)return;
 if(!confirm('Desvincular o professor da turma '+t.nome+'? O acesso por este vínculo será removido. Alunos, notas e relatórios não serão excluídos.'+(!t.ativo?' ATENÇÃO: a turma está encerrada e não poderá receber novo vínculo enquanto permanecer inativa.':'')))return;
 busy=true;lock(true);try{
 const rows=await checked(client.from('professor_turmas').delete().eq('id',link.id).eq('professor_id',id).eq('turma_id',t.id).select('id'));
 if(rows.length!==1||rows[0].id!==link.id)throw Error('Desvinculação não confirmada. Confira as permissões e recarregue a tela.');
 if(live()){toast('Professor desvinculado da turma.');await draw();}
 }catch(e){if(live())status.textContent='Falha: '+e.message+' Confira os vínculos antes de repetir.';}finally{busy=false;lock(false);}
 });
 save.onclick=async()=>{if(busy||!live()||select.value!==id)return;const ids=[...details.querySelectorAll('input:checked:not(:disabled)')].map(x=>x.value);if(!ids.length){status.textContent='Selecione pelo menos uma nova turma.';return;}if(!ids.every(x=>classes.some(t=>t.id===x&&t.ativo&&!linked.has(x))))return;if(!confirm('Cadastrar '+ids.length+' novo(s) vínculo(s)?'))return;busy=true;select.disabled=save.disabled=true;try{const rows=await checked(client.from('professor_turmas').insert(ids.map(turma_id=>({professor_id:id,turma_id,criado_por:profile.id}))).select('id'));if(rows.length!==ids.length)throw Error('Quantidade não confirmada. Consulte novamente.');if(live()){toast('Vínculos cadastrados.');await draw();}}catch(e){if(live())status.textContent='Falha: '+e.message+' Confira os vínculos antes de repetir.';}finally{busy=false;select.disabled=save.disabled=false;}};
 }catch(e){if(live()&&token===generation)details.textContent=e.message;}};select.onchange=draw;
 }catch(e){if(live())root.textContent='Falha ao consultar contas: '+e.message;}
}

async function initProfessors(){const rows=$('#professorRows');if(!rows)return;const save=$('#saveProfessor'),cancel=$('#cancelProfessorEdit'),name=$('#profName'),email=$('#profEmail');let editing=null;save.disabled=true;const reset=()=>{editing=null;name.value=email.value='';save.textContent='Cadastrar professor';cancel.classList.add('hidden');};const draw=()=>{rows.innerHTML=professors.map(p=>`<tr><td>${safeText(p.name)}</td><td>${safeText(p.email)}</td><td>${p.ativo?'Cadastrado':'Inativo'}</td><td><button class="secondary" data-edit="${p.id}">Editar</button> <button class="secondary" data-toggle="${p.id}">${p.ativo?'Inativar':'Reativar'}</button></td></tr>`).join('')||'<tr><td colspan="4">Nenhum professor cadastrado.</td></tr>';rows.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=professors.find(p=>p.id===b.dataset.edit);editing=p.id;name.value=p.name;email.value=p.email;save.textContent='Salvar alterações';cancel.classList.remove('hidden');});rows.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{const p=professors.find(p=>p.id===b.dataset.toggle);if(!confirm('Alterar situação do professor?'))return;try{await checked(agendaContext().client.from('agenda_professores').update({ativo:!p.ativo}).eq('id',p.id).select('id').single());await loadContacts();draw();}catch(e){toast(e.message);}});};try{if(!agendaCanManage())throw Error('Acesso restrito à administração e coordenação.');await loadContacts();if(!rows.isConnected)return;draw();const host=rows.closest(".panel");let links=host.querySelector("#professorLinksPanel");if(!links){links=document.createElement("div");links.id="professorLinksPanel";links.className="inline-form";host.append(links);}renderProfessorLinks(links);save.disabled=false;cancel.onclick=reset;save.onclick=async()=>{const nome=name.value.trim(),mail=email.value.trim();if(!nome||!email.validity.valid||!mail){toast('Informe nome e e-mail válido.');return;}save.disabled=true;try{const {client,profile}=agendaContext();await checked((editing?client.from('agenda_professores').update({nome,email:mail}).eq('id',editing):client.from('agenda_professores').insert({nome,email:mail,unidade_id:profile.unidade_id})).select('id').single());await loadContacts();reset();draw();toast('Professor salvo no Supabase.');}catch(e){toast(e.message);}finally{save.disabled=false;}};const old=localRead('saep_professors',[]);if(old.length){const b=document.createElement('button');b.className='secondary';b.textContent='Recuperar professor local';b.onclick=()=>{const p=old.find(p=>!professors.some(r=>r.email.toLowerCase()===String(p.email).toLowerCase()));if(!p){toast('Nenhum contato local novo.');return;}reset();name.value=p.name;email.value=p.email;toast('Confira os dados e clique em Cadastrar professor.');};save.after(b);}}catch(e){rows.innerHTML=`<tr><td colspan="4">${safeText(e.message)}</td></tr>`;}}
async function initMail(){const save=$('#saveEmailTemplate');if(!save)return;save.disabled=true;try{if(!agendaCanManage())throw Error('Acesso restrito.');await loadMail();if(!save.isConnected)return;const t=getMail();$('#emailSubject').value=t.subject;$('#emailBody').value=t.body;$('#emailSignature').value=t.signature;save.disabled=false;save.onclick=async()=>{save.disabled=true;try{const {client,profile}=agendaContext();const payload={email_assunto:$('#emailSubject').value,email_corpo:JSON.stringify({body:$('#emailBody').value,signature:$('#emailSignature').value})};const existing=await checked(client.from('agenda_configuracoes').select('unidade_id').eq('unidade_id',profile.unidade_id).maybeSingle());await checked((existing?client.from('agenda_configuracoes').update(payload).eq('unidade_id',profile.unidade_id):client.from('agenda_configuracoes').insert({...payload,unidade_id:profile.unidade_id})).select('unidade_id').single());await loadMail();toast('Modelo salvo no Supabase.');}catch(e){toast(e.message);}finally{save.disabled=false;}};const old=localRead('saep_mail_template',null);if(old){const b=document.createElement('button');b.className='secondary';b.textContent='Recuperar modelo local';b.onclick=()=>{if(!confirm('Carregar modelo local para revisão?'))return;$('#emailSubject').value=old.subject||'';$('#emailBody').value=old.body||'';$('#emailSignature').value=old.signature||'';};save.after(b);}$('#previewEmail').onclick=()=>{$('#emailPreview').textContent=$('#emailSubject').value+'\n\n'+$('#emailBody').value+'\n\n'+$('#emailSignature').value;$('#emailPreview').classList.toggle('hidden');};}catch(e){toast(e.message);}}

// SAEP 08.0 — matrizes e simulados; autorização efetiva pelo RLS.
views.matrizes=['Matrizes de Referência','<div class="panel" id="matrixPanel">Consultando matrizes...</div>'];
const matrixSheets={Metadados:['campo','valor'],Funcoes:['ordem','descricao'],Subfuncoes:['funcao_ordem','ordem','descricao'],Capacidades:['codigo','descricao','ordem','categoria'],Conhecimentos:['codigo','descricao','ordem'],Cruzamentos:['funcao_ordem','elemento_ordem','capacidade_codigo','conhecimento_codigo']};
function matrixTemplate(){if(!window.XLSX)throw Error('Biblioteca XLSX indisponível.');const wb=XLSX.utils.book_new();for(const [name,headers] of Object.entries(matrixSheets)){const rows=name==='Metadados'?['itinerario_versao','versao_matriz','periodo_aplicacao','ano_matriz','descricao','competencia_geral','eixo_tecnologico','nivel_educacional','vigencia_inicio','vigencia_fim'].map(k=>[k,'']):[];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([headers,...rows]),name);}XLSX.writeFile(wb,'SAEP_Modelo_Matriz.xlsx');}
function parseMatrixWorkbook(wb){const read=name=>{const s=wb.Sheets[name];if(!s)throw Error('Aba ausente: '+name);const grid=XLSX.utils.sheet_to_json(s,{header:1,defval:'',raw:false});const h=grid[0]||[];if(matrixSheets[name].some(k=>!h.includes(k))||new Set(h).size!==h.length)throw Error('Cabeçalho inválido: '+name);return grid.slice(1).filter(r=>r.some(v=>String(v).trim())).map(r=>Object.fromEntries(matrixSheets[name].map(k=>[k,String(r[h.indexOf(k)]??'').trim()])));};const num=(v)=>{if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)<1)throw Error('Ordem ou número inválido: '+v);return Number(v);};const required=v=>{if(!v)throw Error('Campo obrigatório vazio.');return v;};const unique=(rows,key)=>{const keys=rows.map(key);if(new Set(keys).size!==keys.length)throw Error('Identificação duplicada: '+keys.find((k,i)=>keys.indexOf(k)!==i));};const meta=read('Metadados');unique(meta,r=>r.campo);const p_metadados={};for(const r of meta){if(!['itinerario_versao','versao_matriz','periodo_aplicacao','ano_matriz','descricao','competencia_geral','eixo_tecnologico','nivel_educacional','vigencia_inicio','vigencia_fim'].includes(r.campo))throw Error('Metadado desconhecido: '+r.campo);if(r.valor)p_metadados[r.campo]=['ano_matriz','periodo_aplicacao'].includes(r.campo)?num(r.valor):r.valor;}if(!['itinerario_versao','versao_matriz','periodo_aplicacao','ano_matriz'].some(k=>p_metadados[k]))throw Error('Informe a identificação da matriz.');const p_funcoes=read('Funcoes').map(r=>({ordem:num(r.ordem),descricao:required(r.descricao),elementos:[]}));unique(p_funcoes,r=>r.ordem);for(const r of read('Subfuncoes')){const f=p_funcoes.find(f=>f.ordem===num(r.funcao_ordem));if(!f)throw Error('Função inexistente.');f.elementos.push({ordem:num(r.ordem),descricao:required(r.descricao)});}for(const f of p_funcoes){unique(f.elementos,r=>r.ordem);if(!f.elementos.length)throw Error('Função sem subfunções.');}const p_capacidades=read('Capacidades').map(r=>{if(!['Básica','Técnica','Gestão'].includes(r.categoria))throw Error('Categoria inválida: '+r.categoria);return {...r,codigo:required(r.codigo),descricao:required(r.descricao),ordem:num(r.ordem)};});const p_conhecimentos=read('Conhecimentos').map(r=>({...r,codigo:required(r.codigo),descricao:required(r.descricao),ordem:num(r.ordem)}));unique(p_capacidades,r=>r.codigo);unique(p_conhecimentos,r=>r.codigo);const p_cruzamentos=read('Cruzamentos').map(r=>({...r,funcao_ordem:num(r.funcao_ordem),elemento_ordem:num(r.elemento_ordem)}));unique(p_cruzamentos,r=>JSON.stringify(Object.values(r)));for(const r of p_cruzamentos){if(!p_funcoes.find(f=>f.ordem===r.funcao_ordem)?.elementos.some(e=>e.ordem===r.elemento_ordem)||!p_capacidades.some(c=>c.codigo===r.capacidade_codigo)||!p_conhecimentos.some(c=>c.codigo===r.conhecimento_codigo))throw Error('Cruzamento com referência inexistente.');}if([p_funcoes,p_capacidades,p_conhecimentos,p_cruzamentos].some(a=>!a.length))throw Error('Matriz incompleta.');return {p_metadados,p_funcoes,p_capacidades,p_conhecimentos,p_cruzamentos};}
function parseOriginalMatrix(wb){
 const clean=v=>String(v??'').trim(), norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const candidates=[];for(const name of wb.SheetNames){const g=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:false});for(let i=1;i<g.length-1;i++){const r=g[i], cols=r.map((v,j)=>/^C\d+$/i.test(clean(v))?j:-1).filter(j=>j>=2);if(cols.length&&g[i-1].some(v=>['basicas','tecnicas','gestao'].includes(norm(v))))candidates.push({g,i,cols,objective:g.slice(Math.max(0,i-4),i).some(r=>r.some(v=>norm(v)==='provaobjetiva'))});}}
 const selected=candidates.filter(x=>x.objective);const list=selected.length?selected:candidates;if(list.length!==1)throw Error('Estrutura original desconhecida ou ambígua. Nenhum dado gravado.');const {g,i,cols}=list[0];
 const meta={}, before=g.slice(0,i).flat().map(clean).join('\n');const field=(re)=>before.match(re)?.[1]?.trim();const sourceCourse=field(/(?:Habilitação Profissional|CURSO)\s*:\s*([^\n]+)/i);if(!sourceCourse)throw Error('Curso original não identificado.');
 for(const [key,re] of Object.entries({ano_matriz:/Ano da matriz\s*:\s*(\d{4})/i,itinerario_versao:/Versão do itinerário\s*:\s*([^\n]+)/i,eixo_tecnologico:/Eixo Tecnológico\s*:\s*([^\n]+)/i,nivel_educacional:/Nível de Educação Profissional\s*:\s*([^\n]+)/i,competencia_geral:/COMPETÊNCIA GERAL\s*:\s*([^\n]+)/gi})){const matches=[...before.matchAll(new RegExp(re.source,'gi'))];if(matches.length)meta[key]=matches.at(-1)[1].trim();}
 let cat='', caps=[];for(const j of cols){const c=norm(g[i-1][j]);if(c)cat=({basicas:'Básica',tecnicas:'Técnica',gestao:'Gestão'})[c];if(!cat||!clean(g[i+1][j]))throw Error('Capacidade sem categoria ou descrição.');caps.push([clean(g[i][j]).toUpperCase(),clean(g[i+1][j]),caps.length+1,cat]);}
 const fun=[],sub=[],cross=[],knowledge=[];let f=0,k=i+2;for(;k<g.length;k++){const r=g[k],a=clean(r[0]),b=clean(r[1]);if(!b){if(a||cols.some(j=>clean(r[j])))throw Error('Linha de cruzamento sem subfunção.');break;}if(a){f++;fun.push([f,a.replace(/^\d+\s*-\s*/, '')]);}if(!f)throw Error('Subfunção sem função.');const e=sub.filter(r=>r[0]===f).length+1;sub.push([f,e,b.replace(/^\d+\.\d+\s*-\s*/, '')]);for(let n=0;n<cols.length;n++){const v=clean(r[cols[n]]);if(v)for(const token of v.split(',').map(clean)){if(!/^(?:\d+|[A-Z]+)$/i.test(token))throw Error('Código de conhecimento inválido: '+token);cross.push([f,e,caps[n][0],token.toUpperCase()]);}}}
 for(const r of g.slice(k))for(const v of r){const s=clean(v);if(!s||['objetosdeconhecimento','conhecimentos'].includes(norm(s)))continue;const m=s.match(/^(\d+|[A-Z]+)\s*-\s*(.+)$/i);if(!m)throw Error('Legenda desconhecida: '+s);knowledge.push([m[1].toUpperCase(),m[2],knowledge.length+1]);}
 if(!meta.ano_matriz&&!meta.itinerario_versao)throw Error('Matriz original sem ano ou versão do itinerário. Use o modelo padronizado com identificação conferida.');
 const rows={Metadados:Object.entries(meta),Funcoes:fun,Subfuncoes:sub,Capacidades:caps,Conhecimentos:knowledge,Cruzamentos:cross};const out={SheetNames:Object.keys(rows),Sheets:{}};for(const [name,r] of Object.entries(rows))out.Sheets[name]=XLSX.utils.aoa_to_sheet([matrixSheets[name],...r]);return {payload:parseMatrixWorkbook(out),sourceCourse};
}

async function renderMatrices(){const root=$('#matrixPanel');if(!root)return;const {client,profile}=saepSession;const manage=profile?.ativo===true&&['administrador','coordenacao'].includes(profile.papel);if(!client||!manage){root.textContent='Acesso administrativo restrito.';return;}const live=()=>root.isConnected&&saepSession.profile===profile;const read=async(table,fields,key,ids)=>{const out=[];for(let i=0;i<ids.length;i+=50){for(let offset=0;;offset+=500){const {data,error}=await client.from(table).select(fields).in(key,ids.slice(i,i+50)).order('id').range(offset,offset+499);if(error)throw error;out.push(...data);if(data.length<500)break;}}return out;};const table=(headers,rows)=>`<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${safeText(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${safeText(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;try{const courses=await checked(client.from('cursos').select('id,nome,ativo').eq('unidade_id',profile.unidade_id).order('nome'));const matrices=await read('matrizes','*','curso_id',courses.map(c=>c.id));if(!live())return;root.innerHTML=`<h3>Matrizes de Referência</h3><p class="hint">Importação transacional de matriz original SAEP ou modelo universal. Matrizes históricas são protegidas pelo banco.</p><button class="secondary" id="matrixTemplate">Modelo Excel</button><div class="inline-form"><label>Curso de destino<select id="matrixCourse"><option value="">Selecione</option>${courses.filter(c=>c.ativo).map(c=>`<option value="${safeText(c.id)}">${safeText(c.nome)}</option>`).join('')}</select></label><label>Arquivo original SAEP ou modelo universal<input type="file" id="matrixFile" accept=".xls,.xlsx"></label><div id="matrixPreview"></div><button class="primary" id="matrixSave" disabled>Confirmar importação</button></div><h3>Matrizes cadastradas</h3><div id="matrixList">${matrices.map(m=>`<div class="inline-form"><b>${safeText(courses.find(c=>c.id===m.curso_id)?.nome)}</b><p>${safeText([m.itinerario_versao,m.versao_matriz,m.periodo_aplicacao,m.ano_matriz].filter(v=>v!=null).join(' · '))} · ${m.bloqueada?'Protegida':'Editável'} · ${m.ativo?'Ativa':'Inativa'}</p><button class="secondary" data-matrix="${safeText(m.id)}">Visualizar matriz e simulados</button></div>`).join('')||'Nenhuma matriz.'}</div><div id="matrixDetail"></div>`;const q=s=>root.querySelector(s);let payload=null,sourceCourse=null,version=0,busy=false;const file=q('#matrixFile'),course=q('#matrixCourse'),save=q('#matrixSave'),preview=q('#matrixPreview');q('#matrixTemplate').onclick=()=>{try{matrixTemplate();}catch(e){toast(e.message);}};const courseMatches=()=>!!course.value&&(!sourceCourse||String(courses.find(c=>c.id===course.value)?.nome||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()===sourceCourse.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim());course.onchange=()=>save.disabled=busy||!payload||!courseMatches();file.onchange=async()=>{const token=++version;payload=null;sourceCourse=null;save.disabled=true;preview.textContent='';try{const f=file.files[0];if(!f)return;if(!window.XLSX||!/\.(xls|xlsx)$/i.test(f.name)||f.size>10485760)throw Error('Use Excel de até 10 MB com biblioteca XLSX carregada.');const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});const parsed=Object.keys(matrixSheets).every(n=>wb.Sheets[n])?{payload:parseMatrixWorkbook(wb),sourceCourse:null}:parseOriginalMatrix(wb);const p=parsed.payload;if(!live()||token!==version)return;p.p_metadados.arquivo_origem=f.name;sourceCourse=parsed.sourceCourse;payload=p;preview.innerHTML=`<p>${p.p_funcoes.length} funções · ${p.p_funcoes.reduce((n,f)=>n+f.elementos.length,0)} subfunções · ${p.p_capacidades.length} capacidades · ${p.p_conhecimentos.length} conhecimentos · ${p.p_cruzamentos.length} cruzamentos</p>`+table(['Metadado','Valor'],Object.entries(p.p_metadados))+table(['Função','Subfunção','Capacidade','Conhecimento'],p.p_cruzamentos.map(r=>{const f=p.p_funcoes.find(f=>f.ordem===r.funcao_ordem);return [f.descricao,f.elementos.find(e=>e.ordem===r.elemento_ordem).descricao,p.p_capacidades.find(c=>c.codigo===r.capacidade_codigo).descricao,p.p_conhecimentos.find(c=>c.codigo===r.conhecimento_codigo).descricao];}));save.disabled=!courseMatches();if(sourceCourse)preview.insertAdjacentHTML('afterbegin',`<p>Curso original: ${safeText(sourceCourse)}. Selecione o curso correspondente.</p>`);}catch(e){if(token===version)preview.textContent=e.message;}};save.onclick=async()=>{if(busy||!live()||!payload||!courseMatches()||!courses.some(c=>c.id===course.value&&c.ativo))return;if(!confirm('Importar a matriz para '+courses.find(c=>c.id===course.value).nome+'?'))return;busy=true;save.disabled=file.disabled=course.disabled=true;try{const result=await checked(client.rpc('saep_importar_matriz',{p_curso_id:course.value,...payload}));if(result?.sucesso!==true)throw Error('Retorno não confirmado. Confira a lista antes de repetir.');toast('Matriz importada.');if(live())await renderMatrices();}catch(e){preview.textContent=e.message; }finally{busy=false;file.disabled=course.disabled=false;save.disabled=!payload||!courseMatches();}};
root.querySelectorAll('[data-matrix]').forEach(b=>b.onclick=async()=>{const target=q('#matrixDetail'),id=b.dataset.matrix,token=Symbol();target.token=token;target.textContent='Consultando...';try{const [fs,cs,ks,sims]=await Promise.all([read('unidades_competencia_matriz','*','matriz_id',[id]),read('capacidades_matriz','*','matriz_id',[id]),read('objetos_conhecimento_matriz','*','matriz_id',[id]),read('simulados','id,nome,ativo,matriz_id','matriz_id',[id])]);const es=await read('elementos_competencia_matriz','*','unidade_competencia_id',fs.map(f=>f.id));const xs=await read('elemento_capacidade_objeto','*','elemento_id',es.map(e=>e.id));const links=await read('simulado_cruzamentos','*','simulado_id',sims.map(s=>s.id));if(!live()||target.token!==token)return;target.innerHTML='<h3>Estrutura da matriz</h3>'+table(['Função','Subfunção','Capacidade','Conhecimento'],xs.map(x=>{const e=es.find(e=>e.id===x.elemento_id);return [fs.find(f=>f.id===e?.unidade_competencia_id)?.descricao,e?.descricao,cs.find(c=>c.id===x.capacidade_id)?.codigo+' — '+cs.find(c=>c.id===x.capacidade_id)?.descricao,ks.find(k=>k.id===x.objeto_id)?.descricao];}))+'<h3>Simulados vinculados</h3>'+table(['Simulado','Cruzamentos selecionados'],sims.map(s=>[s.nome,links.filter(l=>l.simulado_id===s.id).length]));}catch(e){if(target.token===token)target.textContent=e.message;}});
}catch(e){if(live())root.textContent=e.message;}}
function matrixNav(){const b=$('#navigation [data-view="matrizes"]'),p=saepSession.profile;if(b)b.classList.toggle('hidden',!(p?.ativo===true&&['administrador','coordenacao'].includes(p.papel)));}
window.addEventListener('saep:profile-ready',()=>{matrixNav();if(currentView==='matrizes')renderMatrices();});matrixNav();

window.addEventListener("saep:signed-out",()=>{saepSession={client:null,profile:null};matrixNav();showView("dashboard");});

showView("dashboard");
// 09.4 — administração de contas, independente dos contatos da agenda.
async function saepGestaoProfessores(){
 const {client,profile}=saepSession;
 if(!client||profile?.papel!=='administrador'||profile.ativo!==true||currentView!=='professores')return;
 const content=$('#content'); if(content.querySelector('#saepGestao'))return;
 const root=document.createElement('section');root.id='saepGestao';root.className='panel saep-gestao';content.prepend(root);
 const live=()=>root.isConnected&&saepSession.profile===profile&&currentView==='professores';
 const read=async(table,fields,filter=q=>q)=>{const all=[];for(let i=0;;i+=500){const rows=await checked(filter(client.from(table).select(fields)).order(table==='professores_controle_acesso'?'professor_id':'id').range(i,i+499));all.push(...rows);if(rows.length<500)return all;}};
 let busy=false;
 root.innerHTML='<h3>Gerenciamento de contas de professores</h3><p class="hint">Contas de acesso independentes dos contatos de agendamento.</p><div class="form-actions"><button class="primary" data-create>Cadastrar professor</button><button class="secondary" data-refresh>Atualizar</button><button class="secondary" data-test>Validar permissões</button></div><p role="status" data-status></p><label>Pesquisar<input class="text-input" data-search placeholder="Nome ou e-mail"></label><div data-list></div><dialog class="saep-prof-dialog"><div data-detail></div><button class="secondary" data-close>Fechar</button></dialog>';
 const q=s=>root.querySelector(s),status=q('[data-status]'),dialog=q('dialog'),detail=q('[data-detail]');
 let people=[],units=[],classes=[],controls=[],links=[];
 const invoke=async(name,body)=>{const r=await client.functions.invoke(name,{body});if(r.error){let msg='Operação não confirmada. Confira o cadastro antes de repetir.';let code=r.response?.status||r.error.context?.status;try{const d=await r.error.context.clone().json();if(typeof d.mensagem==='string')msg=d.mensagem;}catch{}throw new Error((code?'HTTP '+code+' — ':'')+msg);}if(r.data?.sucesso!==true)throw Error('Operação não confirmada.');return r.data;};
 const run=async(fn)=>{if(busy||!live())return;busy=true;root.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Processando...';try{await fn();if(live())status.textContent='Operação concluída.';}catch(e){if(live())status.textContent=e.message||'Falha na operação.';}finally{busy=false;if(live()){root.querySelectorAll('button').forEach(b=>b.disabled=b.hasAttribute('data-pending'));}}};
 const draw=()=>{if(!live())return;const term=q('[data-search]').value.toLowerCase();q('[data-list]').innerHTML='<div class="table-wrap"><table><thead><tr><th>Professor</th><th>Unidade</th><th>Turmas</th><th>Acesso</th><th>Ação</th></tr></thead><tbody>'+people.filter(p=>(p.nome+' '+p.email).toLowerCase().includes(term)).map(p=>{const c=controls.find(c=>c.professor_id===p.id);return `<tr><td>${safeText(p.nome)}<br>${safeText(p.email)}</td><td>${safeText(units.find(u=>u.id===p.unidade_id)?.nome||'—')}</td><td>${links.filter(l=>l.professor_id===p.id).length}</td><td>${!p.ativo?'Inativo':!c?'Controle ausente':c.alteracao_senha_obrigatoria?'Senha pendente':'Sem pendência de senha'}</td><td><button class="secondary" data-person="${safeText(p.id)}">Gerenciar</button></td></tr>`;}).join('')+'</tbody></table></div>';q('[data-list]').querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>openPerson(people.find(p=>p.id===b.dataset.person)));};
 const load=async()=>{[people,units,classes,controls,links]=await Promise.all([read('perfis','id,nome,email,ativo,unidade_id',q=>q.eq('papel','professor')),read('unidades','id,nome,ativo'),read('turmas','id,nome,ativo,unidade_id'),read('professores_controle_acesso','professor_id,alteracao_senha_obrigatoria,senha_redefinida_em,alteracao_operacao_id,redefinicao_operacao_id,alteracao_etapa'),read('professor_turmas','id,professor_id,turma_id')]);draw();};
 const reveal=(d,names,reset)=>{if(!live())return;dialog.close();window.dispatchEvent(new CustomEvent('saep:senha-temporaria',{detail:{senha:d.senha_temporaria,nome:d.nome,turmas:names,redefinicao:reset}}));d.senha_temporaria='';};
 const openPerson=(p,initialTab='dados')=>{if(!p||busy||!live())return;detail.innerHTML=`<h2>${safeText(p.nome)}</h2><p>${safeText(p.email)}</p><div class="form-actions"><button class="secondary" data-tab="dados">Dados</button><button class="secondary" data-tab="turmas">Turmas</button><button class="secondary" data-tab="seguranca">Segurança</button><button class="secondary" data-tab="historico">Histórico</button></div><div data-pane></div>`;const pane=detail.querySelector('[data-pane]');const tab=async key=>{if(busy||!live())return;detail.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('selected-tab',b.dataset.tab===key);b.setAttribute('aria-pressed',String(b.dataset.tab===key));});if(key==='dados'){pane.innerHTML=`<p>Unidade: ${safeText(units.find(u=>u.id===p.unidade_id)?.nome||'—')}</p><p>Situação: ${p.ativo?'Ativo':'Inativo'}</p><button disabled data-pending>Editar dados — pendente</button>`;}if(key==='turmas'){pane.innerHTML='<div data-links></div>';await renderProfessorLinks(pane.querySelector('[data-links]'));const sel=pane.querySelector('#linkProfessor');if(sel&&[...sel.options].some(x=>x.value===p.id)){sel.value=p.id;sel.onchange();}else pane.textContent='Use o gerenciamento de vínculos da unidade correspondente.';}if(key==='seguranca'){const c=controls.find(c=>c.professor_id===p.id);const locked=!c||!!(c.alteracao_operacao_id||c.redefinicao_operacao_id||c.alteracao_etapa);pane.innerHTML=`<p>Situação da conta: ${p.ativo?'Ativa':'Bloqueada'}</p><p>Alteração obrigatória: ${c?c.alteracao_senha_obrigatoria?'Sim':'Não':'Controle ausente'}</p><p>Última redefinição: ${safeText(saepDataHora(c?.senha_redefinida_em))}</p><button class="primary" data-reset ${!p.ativo||locked?'disabled data-pending':''}>Redefinir senha temporária</button><div class="form-actions"><button class="secondary" data-account-status ${locked?'disabled data-pending':''}>${p.ativo?'Bloquear conta':'Liberar conta'}</button><button disabled data-pending>Revogar sessões — pendente</button><button disabled data-pending>Recuperar operação — pendente</button></div>`;pane.querySelector('[data-account-status]').onclick=async()=>{if(busy||locked||!live())return;const next=!p.ativo;if(!await saepConfirm((next?'Liberar':'Bloquear')+' a conta de '+p.nome+'? Os vínculos e a senha serão preservados. Um novo login será necessário após a liberação.'))return;if(busy||!live()||!dialog.open||!pane.isConnected)return;await run(async()=>{const {data,error}=await client.rpc('saep_alterar_status_professor',{p_professor_id:p.id,p_ativo:next});if(error||data?.sucesso!==true||data.ativo!==next){dialog.close();detail.replaceChildren();await load();throw Error(error?.message||'Operação não confirmada. Confira a situação antes de repetir.');}dialog.close();detail.replaceChildren();await load();});if(live()&&!dialog.open)openPerson(people.find(x=>x.id===p.id),'seguranca');};pane.querySelector('[data-reset]').onclick=async()=>{if(!await saepConfirm('Redefinir a senha de '+p.nome+'? O acesso pedagógico ficará bloqueado até a alteração obrigatória.'))return;if(busy||!live()||!dialog.open||!pane.isConnected)return;run(async()=>{const d=await invoke('saep-redefinir-senha-professor',{professor_id:p.id});reveal(d,[],true);await load();});};}if(key==='historico'){pane.textContent='Consultando auditoria...';try{const rows=await read('auditoria','id,acao,registro_id,detalhes,criado_em',q=>q.or('registro_id.eq.'+p.id+',detalhes->>professor_id.eq.'+p.id));if(live()&&pane.isConnected&&pane.textContent==='Consultando auditoria...')pane.innerHTML=rows.map(r=>`<p>${safeText(r.acao)} · ${safeText(saepDataHora(r.criado_em))}</p>`).join('')||'Nenhum registro encontrado.';}catch{pane.textContent='Consulta de auditoria indisponível.';}}};detail.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));tab(initialTab);dialog.showModal();};
 q('[data-create]').onclick=()=>{if(busy||!live())return;detail.innerHTML='<h2>Cadastrar conta de professor</h2><form data-form><div class="form-grid"><label>Nome<input name="nome" required maxlength="200"></label><label>E-mail<input name="email" type="email" required maxlength="254"></label><label>Unidade<select name="unidade_id" required><option value="">Selecione</option>'+units.filter(u=>u.ativo).map(u=>`<option value="${safeText(u.id)}">${safeText(u.nome)}</option>`).join('')+'</select></label></div><div data-classes></div><button class="primary" type="submit">Criar conta</button></form>';const f=detail.querySelector('form'),unit=f.elements.unidade_id;unit.onchange=()=>{detail.querySelector('[data-classes]').innerHTML=classes.filter(t=>t.ativo&&t.unidade_id===unit.value).map(t=>`<label class="saep-check"><input type="checkbox" name="turmas" value="${safeText(t.id)}">${safeText(t.nome)}</label>`).join('');};f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f),ids=fd.getAll('turmas');if(!ids.length){alert('Selecione ao menos uma turma.');return;}if(!confirm('Criar conta de acesso para '+fd.get('nome')+'?'))return;run(async()=>{const d=await invoke('saep-cadastrar-professor',{nome:fd.get('nome'),email:fd.get('email'),unidade_id:unit.value,turmas:ids});reveal(d,classes.filter(t=>ids.includes(t.id)).map(t=>t.nome),false);await load();});};dialog.showModal();};
 q('[data-close]').onclick=()=>{if(!busy){dialog.close();detail.replaceChildren();load().catch(()=>{});}};dialog.oncancel=e=>{if(busy)e.preventDefault();};q('[data-search]').oninput=draw;q('[data-refresh]').onclick=()=>run(load);q('[data-test]').onclick=()=>run(async()=>{try{await invoke('saep-redefinir-senha-professor',{});throw Error('Resposta inesperada.');}catch(e){if(!e.message.startsWith('HTTP 400'))throw e;alert('Validação administrativa: '+e.message);}});await run(load);
}
