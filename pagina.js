// Momento TV: script comum a index.html e pais.html. Uma fonte só para todas as páginas deste modelo: o que muda de uma
// página para outra vem dos data-* do <body>, nunca de uma cópia alterada deste arquivo.
// Cada página diz no <body> o que é dela: data-plano (arquivo do plano), data-titulo (texto antes do dia),
// data-meta (minutos por dia, se o plano não disser), data-sem-meta (rodapé sem "meta N min por dia", para o plano de
// um vídeo por dia) e data-rodape (texto do rodapé; sem ele, vale a faixa do plano).
// Votos de um toque (desde 12/2026): só com data-votos (endereço do serviço de votos, liberado também no connect-src da
// CSP) e com a chave guardada neste aparelho, que chega uma vez pelo link #chave=... Sem os dois, nada aparece.
(function(){
  const $ = s => document.querySelector(s);
  const cfg = document.body.dataset;
  const lerLS = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const CHAVE = /^[A-Za-z0-9_-]{32,64}$/;
  {
    const m = location.hash.match(/^#chave=([A-Za-z0-9_-]{32,64})$/);
    if(m){ gravarLS('mt-chave', m[1]); history.replaceState(null, '', location.pathname + location.search); }
  }
  const VOTOS = /^https:\/\/votos\.horadatv\.com$|^https:\/\/votos-linhares\.horadatv\.com$|^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$|^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(cfg.votos || '') ? cfg.votos : '';
  const chaveFam = () => { const c = lerLS('mt-chave'); return c && CHAVE.test(c) ? c : ''; };
  const podeVotar = () => !!(VOTOS && chaveFam());
  const meusVotos = () => { try { const o = JSON.parse(lerLS('mt-votos') || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const chave = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const nome = iso => { const p = iso.split('-').map(Number); return new Date(p[0], p[1]-1, p[2]).toLocaleDateString('pt-BR', {weekday:'long'}); };
  const dm = iso => iso.slice(8) + '/' + iso.slice(5,7);
  // Links e números saem do id validado e de Number(), nunca direto do plano: mesmo um plano.json alterado não muda
  // o destino dos links nem injeta marcação (revisão de 26/11/2026).
  const ID = /^[A-Za-z0-9_-]{11}$/;
  const idOk = v => ID.test(String(v.id));
  const yt = v => idOk(v) ? 'https://www.youtube.com/watch?v=' + v.id : '#';
  const num = x => Number.isFinite(Number(x)) ? Number(x) : 0;
  const pacote = d => 'https://www.youtube.com/watch_videos?video_ids=' + d.videos.filter(idOk).map(v => v.id).join(',');
  const titulo = t => String(t);
  const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
  const qtd = n => n + (n === 1 ? ' vídeo' : ' vídeos');
  // Papel do vídeo no dia (campo "papel" do plano): o encerramento fecha todo dia; a âncora repete na semana de propósito
  const PAPEL = {encerramento:'Tchau', ancora:'Da semana'};
  // "novo": tchau que acabou de substituir o anterior; a marca some quando ele é aprovado ou depois de 2 semanas
  const papel = v => PAPEL[v.papel] ? ` <span class="tag">${PAPEL[v.papel]}${v.papel === 'encerramento' && v.novo === true ? ' (novo)' : ''}</span>` : '';
  // Cores dos cartões com texto por cima: o tom escuro de cada cor (contraste AA com o branco); o amarelo leva texto escuro
  const CORES_TEXTO = ['var(--red-ink)','var(--blue-ink)','var(--green-ink)','var(--yellow)'];
  const CORES = ['var(--red)','var(--blue)','var(--green)','var(--yellow)'];

  // Cartão de primeira visita (só na página das crianças): some para sempre depois do "Entendi"
  const sobre = $('#sobre');
  if(sobre && lerLS('mt-visto') !== '1'){
    sobre.hidden = false;
    $('#entendi').addEventListener('click', () => { gravarLS('mt-visto', '1'); sobre.hidden = true; $('#tocar').focus(); });
  }

  // Brinquedo (só na página das crianças): gira, troca de forma e de cor a cada toque
  const brinq = $('#brinq');
  if(brinq){
    const FORMAS = ['polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)','circle(50%)','inset(0 round 30px)','polygon(50% 0,100% 100%,0 100%)'];
    let brinqIdx = 0;
    brinq.addEventListener('click', () => {
      if(brinq.classList.contains('gira')) return;
      brinq.classList.add('gira');
      setTimeout(() => { brinqIdx++; brinq.style.clipPath = FORMAS[brinqIdx % 4]; brinq.style.background = CORES[(brinqIdx + 3) % 4]; }, 320);
      setTimeout(() => brinq.classList.remove('gira'), 700);
    });
  }

  // Carrossel 3D dos vídeos do dia: só gira quando alguém toca (sem giro automático, WCAG 2.2.2). Os cartões de costas
  // ficam inertes: nem o Tab nem o leitor de tela chegam neles.
  const minutos = s => String(s).split(':').reverse().reduce((t, x, k) => t + Number(x) * Math.pow(60, k), 0) / 60;
  let rodaIdx = 0, rodaN = 0, rodaR = 0;
  function rodaMostra(i, vids){
    rodaIdx = (i + rodaN) % rodaN;
    $('#ring').style.transform = `translateZ(${-rodaR}px) rotateY(${-rodaIdx * 360 / rodaN}deg)`;
    $('#cur-index').textContent = rodaIdx + 1;
    $('#cur-title').textContent = titulo(vids[rodaIdx].title);
    document.querySelectorAll('#ring .vcard').forEach((c, k) => { c.inert = k !== rodaIdx; });
    document.querySelectorAll('#steps button').forEach((b, k) => { b.classList.toggle('active', k === rodaIdx); b.setAttribute('aria-current', k === rodaIdx ? 'true' : 'false'); });
  }
  function montaRoda(vids){
    rodaN = vids.length;
    const roda = $('#roda');
    roda.hidden = false;
    const larg = $('#ring').offsetWidth || 220;
    rodaR = Math.max(110, (larg / 2) / Math.tan(Math.PI / rodaN)) + 36;
    $('#cur-total').textContent = rodaN;
    $('#ring').innerHTML = vids.map((v, k) => {
      const amarelo = k % 4 === 3;
      return `<a class="vcard${amarelo ? ' y' : ''}" href="${esc(yt(v))}" target="_blank" rel="noopener" style="--c:${CORES_TEXTO[k % 4]};--a:${k * 360 / rodaN}deg;--r:${rodaR}px"><span class="go" aria-hidden="true">▶</span><span class="n" aria-hidden="true">${k + 1}</span><span><h3>${esc(titulo(v.title))}</h3><span class="d">${esc(v.duracao)}${v.tema ? ' · ' + esc(v.tema) : ''}${papel(v)}</span></span></a>`;
    }).join('');
    $('#steps').innerHTML = vids.map((v, k) => `<button type="button" style="--c:${CORES[k % 4]};--w:${minutos(v.duracao).toFixed(2)}" aria-label="Vídeo ${k + 1}: ${esc(titulo(v.title))}"><i></i>${esc(v.duracao)}</button>`).join('');
    document.querySelectorAll('#steps button').forEach((b, k) => b.addEventListener('click', () => rodaMostra(k, vids)));
    $('#prev').onclick = () => rodaMostra(rodaIdx - 1, vids);
    $('#next').onclick = () => rodaMostra(rodaIdx + 1, vids);
    rodaMostra(0, vids);
  }

  // Estados que não são "dia de TV": sem botão de tocar, com o motivo no lugar
  function semPacote(tituloHtml, sub, aviso){
    document.body.classList.add('sem-pacote');
    $('#titulo').innerHTML = tituloHtml;
    $('#sub').textContent = sub;
    $('#tocar').hidden = true;
    $('#lista').hidden = true;
    if($('#dica')) $('#dica').hidden = true;
    $('#roda').hidden = true;
    if(aviso){ $('#aviso').textContent = aviso; $('#aviso').hidden = false; }
  }
  function erro(){
    semPacote('Ops, o plano <em>não veio</em>', 'Não consegui carregar o plano. Confira a internet e tente de novo.');
    $('#hoje-h').textContent = 'Sem conexão';
    const t = $('#tentar');
    t.hidden = false;
    t.onclick = () => location.reload();
  }

  // Dia sem tela: marcado no plano e sem nenhum vídeo; a página mostra a ideia do dia no lugar do pacote.
  const folga = d => d.semTela === true && Array.isArray(d.videos) && d.videos.length === 0;
  const ideia = d => String(d.ideia || '');
  fetch((cfg.plano || 'plano.json') + '?v=' + Date.now(), {cache:'no-store'}).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(p => {
    const dias = (p.dias || []).filter(d => d && (folga(d) || (Array.isArray(d.videos) && d.videos.length)));
    $('#rodape').textContent = 'Plano gerado em ' + String(p.geradoEm || '').replace('T', ' ').slice(0, 16) + (cfg.semMeta ? '' : ' · meta ' + num(p.metaMin || Number(cfg.meta) || 60) + ' min por dia') + ' · ' + (cfg.rodape || p.faixa || 'catálogo escolhido à mão');
    if(!dias.length){ semPacote('O plano está <em>vazio</em>', 'Ainda não há vídeos para mostrar.', 'O plano é renovado toda semana. Volte mais tarde.'); $('#hoje').hidden = true; return; }
    const hoje = chave(new Date());
    const futuros = dias.filter(d => d.data >= hoje);
    if(!futuros.length){
      const ultimo = dias[dias.length-1].data;
      semPacote('O plano <em>acabou</em>', 'O último pacote foi o de ' + nome(ultimo) + ', ' + dm(ultimo) + '.', 'O plano é renovado toda semana e ainda não chegou o desta. Volte mais tarde.');
      $('#hoje').hidden = true;
      return;
    }
    const d0 = futuros[0];
    const ehHoje = d0.data === hoje;
    const resto = futuros.slice(1);
    const info = v => { const t = [v.tema, v.canal].filter(Boolean).map(esc).join(' · '); return t ? `<span class="meta">${t}</span>` : ''; };
    const votado = meusVotos();
    const botoes = v => podeVotar() && idOk(v) ? `<span class="voto" role="group" aria-label="Como foi este vídeo">${[['gostou', '👍', 'Gostaram'], ['nao', '👎', 'Não funcionou']].map(([x, e, l]) => `<button type="button" class="vb${votado[v.id] === x ? ' on' : ''}" data-voto="${x}" aria-label="${l}" aria-pressed="${votado[v.id] === x}">${e}</button>`).join('')}</span>` : '';
    function mostraProximos(){
      if(!resto.length) return;
      $('#dias').innerHTML = resto.map(d => folga(d)
        ? `<div class="dia"><span class="p folga">${esc(maiuscula(nome(d.data)))} (${esc(dm(d.data))}) · sem tela</span>${ideia(d) ? `<p class="meta">${esc(ideia(d))}</p>` : ''}</div>`
        : `<div class="dia"><a class="p" href="${esc(pacote(d))}" target="_blank" rel="noopener">▶ ${d.videos.length === 1 ? 'Vídeo' : 'Pacote'} de ${esc(nome(d.data))} (${esc(dm(d.data))}) · ${num(d.total_min)} min</a><p class="meta">${d.videos.map(v => esc(titulo(v.title))).join(' · ')}</p></div>`).join('');
      $('#proximos').hidden = false;
    }
    function mostraFolga(){
      document.body.classList.add('sem-tela');
      const rot = $('#rotulo');
      if(rot && rot.dataset.folga) rot.textContent = rot.dataset.folga;
      semPacote((ehHoje ? 'Hoje' : esc(maiuscula(nome(d0.data)))) + ' é dia <em>sem tela</em>', maiuscula(nome(d0.data)) + ', ' + dm(d0.data) + ' · TV desligada');
      $('#hoje-h').textContent = ehHoje ? 'Ideia de hoje' : 'Ideia do dia';
      $('#data-pill').textContent = dm(d0.data) + ' · SEM TELA';
      $('#data-pill').hidden = false;
      $('#notas').textContent = ideia(d0) || 'Brincar, ler e passear, longe da TV.';
      $('#notas').hidden = false;
      $('#notas').classList.add('ideia');
      mostraProximos();
    }
    let primeira = true;
    function mostraHoje(){
      if(folga(d0)) return mostraFolga();
      $('#titulo').innerHTML = esc(cfg.titulo || 'Momento TV de ') + '<em>' + (ehHoje ? 'hoje' : esc(nome(d0.data))) + '</em>';
      $('#sub').textContent = maiuscula(nome(d0.data)) + ', ' + dm(d0.data) + (ehHoje ? '' : ' · o pacote de hoje já passou');
      $('#data-pill').textContent = dm(d0.data) + ' · ' + num(d0.total_min) + ' MIN';
      $('#data-pill').hidden = false;
      const tocar = $('#tocar');
      tocar.href = pacote(d0);
      tocar.classList.remove('espera');
      tocar.removeAttribute('aria-disabled');
      $('#tocar-txt').textContent = (d0.videos.length === 1 ? 'Ver o vídeo de ' : 'Tocar o pacote de ') + (ehHoje ? 'hoje' : nome(d0.data));
      $('#tocar-sub').textContent = qtd(d0.videos.length) + ' · ' + num(d0.total_min) + ' min';
      const lista = $('#lista');
      lista.innerHTML = d0.videos.map((v, i) => `<li style="--i:${i}" data-i="${i}"><span class="li-txt"><span><a href="${esc(yt(v))}" target="_blank" rel="noopener">${esc(titulo(v.title))}</a>${papel(v)}</span>${info(v)}${botoes(v)}</span><span class="dur">${esc(v.duracao)}</span></li>`).join('');
      if(primeira){ lista.classList.add('entra'); primeira = false; } else lista.classList.remove('entra');
      const notas = [];
      if(d0.videos.some(v => v.papel === 'ancora')) notas.push('O vídeo "da semana" volta em alguns dias de propósito: rever o mesmo vídeo ajuda a criança a aprender as palavras.');
      if(d0.videos.some(v => v.papel === 'encerramento' && v.novo === true)) notas.push(podeVotar() ? 'Tchau novo: o último vídeo é o sinal de que a TV acabou. Se ele não funcionar, toque em 👎.' : 'Tchau novo nesta semana: o último vídeo é o sinal de que a TV acabou. Se ele não funcionar, avise.');
      else if(d0.videos.some(v => v.papel === 'encerramento')) notas.push('O último vídeo é sempre o mesmo: é o sinal de que a TV acabou.');
      $('#notas').textContent = notas.join(' ');
      $('#notas').hidden = !notas.length;
      montaRoda(d0.videos);
      mostraProximos();
    }
    // Tchau com 👎: troca já, nesta página, pelo próximo da fila do plano (tchauFila); a curadoria confirma na próxima
    // geração do plano. Só campos conhecidos da fila entram, com o id validado.
    const fila = (Array.isArray(p.tchauFila) ? p.tchauFila : []).filter(v => v && idOk(v))
      .map(v => ({id: v.id, title: titulo(v.title || ''), duracao: String(v.duracao || ''), canal: String(v.canal || '')}));
    function trocaTchau(nao){
      let mudou = false;
      for(const d of [d0, ...resto]){
        const k = d.videos.findIndex(v => v.papel === 'encerramento');
        if(k < 0 || !nao.has(d.videos[k].id)) continue;
        const prox = fila.find(v => !nao.has(v.id) && !d.videos.some(x => x.id === v.id));
        const antes = minutos(d.videos[k].duracao || '0');
        if(prox){ d.videos[k] = {...prox, papel:'encerramento', novo:true}; d.total_min = Math.round(num(d.total_min) - antes + minutos(prox.duracao || '0')); }
        else { d.videos.splice(k, 1); d.total_min = Math.round(num(d.total_min) - antes); }
        mudou = true;
      }
      return mudou;
    }
    // 👎 no tchau já confirmado neste aparelho vale antes de desenhar: recarregar a página não traz o tchau de volta,
    // mesmo se o serviço de votos não responder (revisão do Codex).
    const naoTchau = new Set(podeVotar() ? Object.keys(votado).filter(i => votado[i] === 'nao' && ID.test(i)) : []);
    if(naoTchau.size) trocaTchau(naoTchau);
    mostraHoje();
    if(podeVotar() && !folga(d0)){
      const msg = document.createElement('p');
      msg.className = 'meta'; msg.id = 'voto-msg'; msg.setAttribute('aria-live', 'polite'); msg.hidden = true;
      $('#lista').after(msg);
      const diz = t => { msg.textContent = t; msg.hidden = !t; };
      $('#lista').addEventListener('click', e => {
        const b = e.target.closest('button[data-voto]');
        const li = b && b.closest('li[data-i]');
        const v = li && d0.videos[Number(li.dataset.i)];
        if(!v || !idOk(v)) return;
        const voto = b.dataset.voto === 'nao' ? 'nao' : 'gostou';
        b.disabled = true;
        fetch(VOTOS + '/voto', {method:'POST', headers:{'Content-Type':'text/plain', 'X-Chave': chaveFam()}, body: JSON.stringify({id: v.id, voto})})
          .then(r => {
            if(r.status === 204){
              const mv = meusVotos(); mv[v.id] = voto; gravarLS('mt-votos', JSON.stringify(mv)); votado[v.id] = voto;
              diz(voto === 'nao' ? 'Anotado: não funcionou.' : 'Anotado: gostaram.');
              if(v.papel === 'encerramento' && voto === 'nao'){ naoTchau.add(v.id); trocaTchau(naoTchau); diz('Anotado. O tchau de hoje foi trocado.'); }
              mostraHoje();
            } else if(r.status === 401) diz('Este aparelho não está liberado para votar. Abra de novo o link que você recebeu.');
            else if(r.status === 429) diz('Muitos toques seguidos. Espere um minuto.');
            else if(r.status === 503) diz('O serviço de votos está ocupado. Toque de novo em instantes.');
            else diz('Não deu para votar agora. Tente de novo mais tarde.');
          })
          .catch(() => diz('Sem internet: o voto não foi enviado.'))
          .finally(() => { b.disabled = false; });
      });
      // Outro aparelho pode ter dado 👎 no tchau: a página pergunta ao abrir e troca também.
      fetch(VOTOS + '/tchau', {headers:{'X-Chave': chaveFam()}}).then(r => r.ok ? r.json() : null).then(o => {
        const ids = o && Array.isArray(o.nao) ? o.nao.filter(i => ID.test(String(i))) : [];
        ids.forEach(i => naoTchau.add(i));
        if(ids.length && trocaTchau(naoTchau)) mostraHoje();
      }).catch(() => {});
    }
  }).catch(erro);
})();
