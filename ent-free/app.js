const D = window.ENT_DATA;
const NTC = D.ntc;
const SUBJ = NTC.subjects;
const PAIRS = NTC.pairs;
const PAIR = Object.fromEntries(PAIRS.map(p => [p.id, p]));
const OFFICIAL = Object.fromEntries(NTC.official_rows.map(r => [r.num, r]));
const QUESTIONS = D.questions;
const MAX_Q = 10;
const PROG_KEY = 'nexora_edu_progress_v2';

let prog;
try { prog = JSON.parse(localStorage.getItem(PROG_KEY)) || {}; } catch (_) { prog = {}; }
prog.studied = prog.studied || {};
prog.scores = prog.scores || {};
const save = () => { try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch (_) {} };

const state = { scope: { type: 'all' }, list: [], idx: 0, chosen: null, answers: [], done: false, active: false };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const pad = n => String(n).padStart(2, '0');
const qSlug = q => q.subject.slug || q.subject;

function match(q, s) {
  const slug = qSlug(q);
  if (s.type === 'all') return true;
  if (s.type === 'required') return NTC.required.includes(slug);
  if (s.type === 'pair') { const p = PAIR[s.id]; return p && (slug === p.subject1 || slug === p.subject2); }
  if (s.type === 'subject') return slug === s.slug;
  if (s.type === 'section') {
    if (slug !== s.slug) return false;
    const sec = SUBJ[s.slug]?.sections.find(x => x.num === s.num);
    const slugs = new Set((sec?.senim_topics || []).map(t => t.slug));
    return slugs.has(q.topic.slug || q.topic);
  }
  return false;
}
function count(s) { return QUESTIONS.filter(q => match(q, s)).length; }
function scopeKey(s) {
  if (s.type === 'all') return 'all';
  if (s.type === 'required') return 'required';
  if (s.type === 'pair') return 'pair:' + s.id;
  if (s.type === 'subject') return 'subject:' + s.slug;
  if (s.type === 'section') return `section:${s.slug}:${s.num}`;
  return 'all';
}
function scopeName(s) {
  if (s.type === 'all') return 'Весь банк вопросов';
  if (s.type === 'required') return 'Обязательный блок НЦТ';
  if (s.type === 'pair') return PAIR[s.id]?.label_ru || s.id;
  if (s.type === 'subject') return SUBJ[s.slug]?.name || s.slug;
  if (s.type === 'section') return `${SUBJ[s.slug]?.name || s.slug} · раздел ${pad(s.num)}`;
  return '';
}
function route() {
  const raw = location.hash.slice(1) || 'pairs';
  const [path, arg = ''] = raw.split('?');
  const [page, id] = path.split('/');
  return { path: page, id, query: new URLSearchParams(arg) };
}
function setNav(path) {
  const active = path === 'test' ? 'test' : 'pairs';
  document.querySelectorAll('.nav-links [data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === active));
}
function startTest(scope) {
  state.scope = scope;
  state.list = shuffle(QUESTIONS.filter(q => match(q, scope))).slice(0, MAX_Q);
  state.idx = 0; state.chosen = null; state.answers = []; state.done = false; state.active = true;
  state.pending = location.hash !== '#test';
  if (state.pending) location.hash = '#test';
  render();
}
function studied(slug) { return new Set(prog.studied[slug] || []); }
function subjectProgress(slug) {
  const s = SUBJ[slug];
  if (!s || !s.topic_count) return { done: 0, total: 0, pct: 0 };
  const done = [...studied(slug)].filter(c => s.sections.some(sec => sec.topics.some(t => t.code === c))).length;
  return { done, total: s.topic_count, pct: Math.round(done / s.topic_count * 100) };
}
function pairProgress(p) {
  const slugs = [...NTC.required, p.subject1, p.subject2];
  const parts = slugs.map(slug => subjectProgress(slug));
  const total = parts.reduce((a, x) => a + x.total, 0);
  const done = parts.reduce((a, x) => a + x.done, 0);
  return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
}
function materialPanel(t, s, panelId) {
  const m = t.material || {};
  const links = [];
  if (s.educon_book) links.push(`<a class="mat-link primary" href="${esc(s.educon_book.url)}" target="_blank" rel="noopener noreferrer">Книга EduCon · ${esc(s.name)} ↗</a>`);
  if (m.theory_url && m.theory_source) links.push(`<a class="mat-link" href="${esc(m.theory_url)}" target="_blank" rel="noopener noreferrer">Источник конспекта · ${esc(m.theory_source)} ↗</a>`);
  if (m.lesson_url) links.push(`<a class="mat-link" href="${esc(m.lesson_url)}" target="_blank" rel="noopener noreferrer">Полный урок · ${esc(m.lesson_source || 'конспект')} ↗</a>`);
  if (m.extra_link?.url) links.push(`<a class="mat-link" href="${esc(m.extra_link.url)}" target="_blank" rel="noopener noreferrer">${esc(m.extra_link.label)} ↗</a>`);
  if (m.spec_url) links.push(`<a class="mat-link" href="${esc(m.spec_url)}" target="_blank" rel="noopener noreferrer">Спецификация НЦТ 2026 (PDF) ↗</a>`);
  (s.source_links || []).forEach(l => links.push(`<a class="mat-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`));
  const seen = new Set();
  const uniq = links.filter(a => { const u = a.match(/href="([^"]+)"/)?.[1]; if (seen.has(u)) return false; seen.add(u); return true; });
  return `<div class="material-panel" id="${panelId}" hidden>
    <div class="mat-label">ЧТО БУДЕТ НА ЕНТ · ПРОГРАММА ТЕМЫ НЦТ 2026</div>
    <p class="mat-spec">${esc(t.name)}</p>
    ${m.summary ? `<div class="mat-label">СУТЬ ТЕМЫ</div><p class="mat-text">${esc(m.summary)}</p>` : ''}
    ${m.formulas?.length ? `<div class="mat-label">ГЛАВНЫЕ ФОРМУЛЫ</div><ul class="mat-list">${m.formulas.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
    ${m.memo ? `<div class="mat-label">ЗАПОМНИТЬ</div><p class="mat-memo">${esc(m.memo)}</p>` : ''}
    ${m.theory_html ? `<div class="mat-label">ПОДРОБНЫЙ МАТЕРИАЛ · ${esc(m.theory_source || 'ТЕОРИЯ')}</div><div class="mat-conspect">${m.theory_html}</div>` : ''}
    <div class="mat-links">${uniq.join('')}</div>
  </div>`;
}
function progressBar(pct, label) {
  return `<div class="progress"><div class="progress-head"><span>${esc(label)}</span><strong>${pct}%</strong></div>
    <div class="progress-track"><span style="width:${pct}%"></span></div></div>`;
}

function subjectCard(s, i, from) {
  const p = subjectProgress(s.slug);
  const href = '#subject/' + esc(s.slug) + (from ? '?from=' + encodeURIComponent(from) : '');
  return `<a class="card subject-card" href="${href}">
    <div class="card-top"><span class="card-num">${pad(i + 1)} / ${s.required ? 'ОБЯЗАТЕЛЬНЫЙ' : 'ПРОФИЛЬНЫЙ'}</span>
      <span class="card-tag">${s.tasks} заданий</span></div>
    <h3>${esc(s.name)}</h3>
    <div class="card-kz">${esc(s.name_kz)}</div>
    <div class="card-foot"><span>${s.section_count} разделов · ${s.topic_count} тем · ${count({ type: 'subject', slug: s.slug })} вопросов</span><span class="card-arrow">→</span></div>
    ${progressBar(p.pct, `Изучено ${p.done} из ${p.total}`)}
  </a>`;
}
function pairCard(p) {
  const pr = pairProgress(p);
  return `<a class="card" href="#pair/${esc(p.id)}">
    <div class="card-top"><span class="card-num">СВЯЗКА №${pad(p.official_num)} / НЦТ</span>
      <span class="card-tag">${p.subject1 === 'english' || p.subject2 === 'english' ? 'Иностранный язык' : 'Официальная'}</span></div>
    <h3>${esc(p.label_ru)}</h3>
    <div class="card-kz">${esc(p.label_kz)}</div>
    <div class="card-foot"><span>${count({ type: 'pair', id: p.id })} вопросов в банке</span><span class="card-arrow">→</span></div>
    ${progressBar(pr.pct, `Готовность связки`)}
  </a>`;
}

function renderHome() {
  const n = NTC.counts;
  const rows = NTC.official_rows.map(r => {
    const variants = PAIRS.filter(p => p.official_num === r.num);
    const main = variants[0];
    return `<div class="card official-card">
      <div class="card-top"><span class="card-num">СВЯЗКА №${pad(r.num)} / НЦТ 2026</span>
        <span class="card-tag">${variants.length > 1 ? variants.length + ' варианта' : '1 вариант'}</span></div>
      <a href="#pair/${esc(main.id)}"><h3>${esc(r.subject1)} + ${esc(r.subject2)}</h3></a>
      <div class="card-kz">${esc(main.label_kz)}</div>
      <div class="variant-row">${variants.map(v => `<a class="chip" href="#pair/${esc(v.id)}">${esc(
        [v.subject1, v.subject2].map(s => SUBJ[s].name).join(' + ')
      )} <span>→</span></a>`).join('')}</div>
    </div>`;
  }).join('');

  $('app').innerHTML = `
    <section class="hero">
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div>
          <p class="eyebrow">NEXORA EDU / ПЛАН ПОДГОТОВКИ К ЕНТ · НЦТ 2026</p>
          <h1>Сайт для <span class="muted">бесплатной подготовки к ЕНТ</span></h1>
          <p class="hero-lead">Официальные ${n.official_combinations} связок и ${n.topics} тем по спецификациям НЦТ 2026. Пошаговый план: обязательный блок → два профильных предмета → контроль знаний.</p>
          <div class="hero-quotes">
            <p>Знания — единственная инвестиция, которая не обесценивается.</p>
            <p>Каждый вопрос сегодня — уверенность на экзамене завтра.</p>
            <p>Твой результат начинается с первого шага.</p>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#pairs-list">Выбрать связку ↓</a>
            <button class="btn" data-test-all>Начать тест</button>
          </div>
        </div>
        <aside class="hero-panel">
          <div class="hero-panel-top"><span>nexora.edu / ntc 2026</span><b>0 ₸ · ВСЕГДА</b></div>
          <div class="hero-panel-row"><span>Официальных связок</span><strong>${n.official_combinations}</strong></div>
          <div class="hero-panel-row"><span>Конкретных вариантов</span><strong>${n.concrete_pairs}</strong></div>
          <div class="hero-panel-row"><span>Обязательных предметов</span><strong>${n.required_subjects}</strong></div>
          <div class="hero-panel-row"><span>Разделов / тем НЦТ</span><strong>${n.sections} / ${n.topics}</strong></div>
          <div class="hero-panel-row"><span>Вопросов в банке</span><strong>${n.questions}</strong></div>
          <div class="hero-panel-row"><span>Тем с конспектом / уроком</span><strong>${NTC.materials.covered_topics}</strong></div>
          <div class="hero-panel-quote"><span>ИДЕЯ / 01</span>Не жди идеального момента. Начни с одной темы — остальное сложится само.</div>
        </aside>
      </div>
    </section>

    <section class="section section-alt" id="pairs-list">
      <div class="container">
        <div class="section-head"><p class="eyebrow">01 / ${n.official_combinations} ОФИЦИАЛЬНЫХ СВЯЗОК НЦТ</p>
          <h2>Выбери <span class="muted">свою связку</span></h2>
          <p>Для связок с иностранным языком и языком/литературой доступны все официальные варианты. Внутри — отдельная страница каждого предмета и темы НЦТ.</p>
        </div>
        <div class="pair-grid">${rows}</div>
      </div>
    </section>`;
}

function renderPair(id) {
  const p = PAIR[id];
  if (!p) return renderHome();
  const items = [SUBJ[p.subject1], SUBJ[p.subject2]];
  const requiredItems = NTC.required.map(slug => SUBJ[slug]);
  const pr = pairProgress(p);
  const variants = PAIRS.filter(v => v.official_num === p.official_num);
  const steps = [
    { title: 'Обязательные предметы', href: '#subject/' + esc(NTC.required[0]) + '?from=' + esc(p.id), sub: `${NTC.required.length} предмета для каждого` },
    { title: items[0].name, href: '#subject/' + esc(items[0].slug) + '?from=' + esc(p.id), sub: `${items[0].topic_count} тем НЦТ` },
    { title: items[1].name, href: '#subject/' + esc(items[1].slug) + '?from=' + esc(p.id), sub: `${items[1].topic_count} тем НЦТ` },
    { title: 'Итоговый контроль', href: '#test', sub: `${count({ type: 'pair', id: p.id })} вопросов` },
  ];
  $('app').innerHTML = `<section class="section">
    <div class="container">
      <a class="back" href="#pairs-list">← Все связки НЦТ</a>
      <div class="page-head"><p class="eyebrow">СВЯЗКА №${pad(p.official_num)} / НЦТ 2026</p>
        <h1>${esc(p.label_ru)}</h1>
        <div class="sub">${esc(p.official_label_ru)} · ${esc(p.label_kz)}</div>
        <div class="meta"><span>3 обязательных предмета</span><span>2 профильных предмета</span><span>${requiredItems.reduce((a, s) => a + s.topic_count, 0) + items[0].topic_count + items[1].topic_count} тем НЦТ</span><span>${count({ type: 'pair', id: p.id })} вопросов в банке</span></div>
        ${progressBar(pr.pct, `Готовность по плану: ${pr.done} из ${pr.total} тем`)}
        <button class="btn btn-primary" ${count({ type: 'pair', id: p.id }) ? '' : 'disabled'} data-test-pair="${esc(p.id)}">Тест по связке</button>
      </div>
      <p class="mini-label">МАРШРУТ ОБУЧЕНИЯ</p>
      <div class="stage-grid">${steps.map((st, i) => `<a class="stage-card stage-link" href="${st.href}">
        <div class="stage-num">ШАГ ${pad(i + 1)}</div><h3>${esc(st.title)}</h3><p>${esc(st.sub)}</p>
      </a>`).join('')}</div>
      <p class="mini-label">ОБЯЗАТЕЛЬНЫЕ ПРЕДМЕТЫ · ДЛЯ КАЖДОЙ СВЯЗКИ</p>
      <div class="subject-grid cols-3">${requiredItems.map((s, i) => subjectCard(s, i, p.id)).join('')}</div>
      <p class="mini-label">ПРОФИЛЬНЫЕ ПРЕДМЕТЫ СВЯЗКИ</p>
      <div class="subject-grid">${items.map((s, i) => subjectCard(s, i, p.id)).join('')}</div>
      ${variants.length > 1 ? `<p class="mini-label">ДРУГИЕ ВАРИАНТЫ СВЯЗКИ №${pad(p.official_num)}</p>
        <div class="variant-row">${variants.map(v => `<a class="chip ${v.id === p.id ? 'is-active' : ''}" href="#pair/${esc(v.id)}">${esc(
          [SUBJ[v.subject1].name, SUBJ[v.subject2].name].join(' + ')
        )}</a>`).join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderSubject(slug, query) {
  const s = SUBJ[slug];
  if (!s) return renderHome();
  const from = query.get('from');
  const backHref = from && PAIR[from] ? '#pair/' + esc(from) : '#pairs-list';
  const backText = from && PAIR[from] ? `← ${esc(PAIR[from].label_ru)}` : '← К связкам НЦТ';
  const pr = subjectProgress(slug);
  const related = PAIRS.filter(p => p.subject1 === slug || p.subject2 === slug);
  const studiedSet = studied(slug);

  const sectionsHtml = s.sections.map(sec => {
    const qn = count({ type: 'section', slug, num: sec.num });
    return `<div class="ntc-section">
      <div class="ntc-section-head">
        <div><span class="ntc-sec-num">РАЗДЕЛ ${pad(sec.num)}</span><h3>${esc(sec.name)}</h3></div>
        <div class="ntc-sec-actions">
          <span class="ntc-sec-q">${sec.topics.length} тем${qn ? ` · ${qn} вопросов` : ''}</span>
          ${qn ? `<button class="topic-btn" data-test-section="${sec.num}" data-subject="${esc(slug)}">Тест по разделу</button>` : ''}
        </div>
      </div>
      <div class="topic-list">${sec.topics.map(t => {
        const ok = studiedSet.has(t.code);
        const panelId = 'mat-' + slug + '-' + t.code.replace(/\./g, '_');
        return `<div class="topic-block">
          <div class="topic-row ${ok ? 'is-studied' : ''}">
            <span class="topic-num">${esc(t.code)}</span>
            <div class="topic-body"><div class="topic-name">${esc(t.name)}</div></div>
            <div class="topic-actions">
              <button class="topic-btn" data-material="${esc(t.code)}" data-subject="${esc(slug)}" data-panel="${panelId}">Конспект</button>
              <button class="topic-btn ${ok ? 'is-done' : ''}" data-study="${esc(t.code)}" data-subject="${esc(slug)}">${ok ? 'Изучено ✓' : 'Отметить'}</button>
            </div>
          </div>
          ${materialPanel(t, s, panelId)}
        </div>`;
      }).join('')}</div>
    </div>`;
  }).join('');

  $('app').innerHTML = `<section class="section">
    <div class="container">
      <a class="back" href="${backHref}">${backText}</a>
      <div class="page-head"><p class="eyebrow">ПРЕДМЕТ / ОТДЕЛЬНАЯ СТРАНИЦА · НЦТ 2026</p>
        <h1>${esc(s.name)}</h1>
        <div class="sub">${esc(s.name_kz)}</div>
        <div class="meta"><span>${s.required ? 'Обязательный' : 'Профильный'} предмет</span><span>${s.tasks} заданий на ЕНТ</span><span>Порог: ${s.threshold} баллов</span><span>${s.section_count} разделов</span><span>${s.topic_count} тем</span><span>${s.question_count} вопросов в банке</span></div>
        ${progressBar(pr.pct, `Изучено ${pr.done} из ${pr.total} тем НЦТ`)}
        <button class="btn btn-primary" ${s.question_count ? '' : 'disabled'} data-test-subject="${esc(slug)}">Тест по предмету</button>
      </div>
      <p class="mini-label">ИСТОЧНИКИ И УЧЕБНИКИ ПО ПРЕДМЕТУ</p>
      <div class="source-row">${(s.source_links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join('')}</div>
      <p class="mini-label">РАЗДЕЛЫ И ТЕМЫ ПО СПЕЦИФИКАЦИИ НЦТ 2026 · МАТЕРИАЛ К КАЖДОЙ ТЕМЕ</p>
      ${sectionsHtml}
      ${related.length ? `<p class="mini-label">ВХОДИТ В СВЯЗКИ НЦТ</p><div class="pair-grid">${related.map(pairCard).join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderTest() {
  if (!state.active) {
    state.scope = { type: 'all' };
    state.list = shuffle(QUESTIONS).slice(0, MAX_Q);
    state.active = true;
  }
  if (state.list.length === 0) {
    $('app').innerHTML = `<section class="section"><div class="container">
      <a class="back" href="#pairs-list">← К плану обучения</a>
      <div class="quiz-box">
        <p class="eyebrow">ТЕСТ · ${esc(scopeName(state.scope))}</p>
        <h2 style="font-size:26px;line-height:1.3">По этому блоку пока нет вопросов в банке</h2>
        <p class="hero-lead" style="margin-top:14px">Темы и программа предмета доступны полностью по спецификации НЦТ 2026. Тесты работают по предметам и связкам с подключённым банком вопросов.</p>
        <div class="hero-actions"><a class="btn btn-primary" href="#pairs-list">Выбрать связку</a><button class="btn" data-test-all>Тест по всему банку</button></div>
      </div>
    </div></section>`;
    return;
  }
  if (state.done) {
    const total = state.list.length;
    const correct = state.answers.filter(Boolean).length;
    const pct = Math.round(correct / total * 100);
    const key = scopeKey(state.scope);
    const prev = prog.scores[key];
    if (!prev || pct > prev.pct) prog.scores[key] = { correct, total, pct };
    save();
    const wrong = state.list.map((q, i) => ({ q, ok: state.answers[i] })).filter(x => !x.ok);
    $('app').innerHTML = `<section class="section"><div class="container">
      <a class="back" href="#pairs-list">← К плану обучения</a>
      <div class="quiz-box">
        <p class="eyebrow">РЕЗУЛЬТАТ · ${esc(scopeName(state.scope))}</p>
        <div class="result-value">${pct}%</div>
        <p class="hero-lead" style="margin-top:0">Верно ${correct} из ${total}. ${pct >= 80 ? 'Отличная работа — так держать.' : 'Ошибки — это карта твоих следующих шагов.'}</p>
        <div class="hero-actions"><button class="btn btn-primary" id="again">Пройти ещё раз</button><a class="btn" href="#pairs-list">К плану обучения</a></div>
        ${wrong.length ? `<div class="result-list"><p class="mini-label" style="margin:0 0 6px">РАЗБОР ОШИБОК</p>
          ${wrong.map(w => `<div class="result-item">${esc(w.q.question)}<br><strong>${w.q.correct_answer}. ${esc(w.q.correct_option_text)}</strong></div>`).join('')}
        </div>` : ''}
      </div>
    </div></section>`;
    $('again').onclick = () => startTest(state.scope);
    return;
  }
  const q = state.list[state.idx];
  const answered = state.chosen !== null;
  $('app').innerHTML = `<section class="section"><div class="container">
    <a class="back" href="#pairs-list">← К плану обучения</a>
    <div class="quiz-box">
      <div class="quiz-top"><span>${esc(scopeName(state.scope))}</span><span>ВОПРОС ${state.idx + 1} / ${state.list.length}</span></div>
      <div class="quiz-line"><span style="width:${((state.idx + (answered ? 1 : 0)) / state.list.length * 100).toFixed(1)}%"></span></div>
      <div class="quiz-tags"><span class="quiz-tag">${esc(q.subject.name || q.subject)}</span><span class="quiz-tag">${esc(q.topic.name || q.topic)}</span></div>
      <div class="quiz-question">${esc(q.question)}</div>
      <div class="quiz-options">${['A','B','C','D'].map(k => {
        let cls = 'quiz-opt';
        if (answered) { if (k === q.correct_answer) cls += ' is-correct'; else if (k === state.chosen) cls += ' is-wrong'; }
        return `<button class="${cls}" ${answered ? 'disabled' : ''} data-opt="${k}"><span class="opt-key">${k}</span><span>${esc(q.options[k])}</span></button>`;
      }).join('')}</div>
      ${answered ? `<div class="quiz-feedback"><strong>${state.chosen === q.correct_answer ? 'Верно' : 'Неверно'}</strong> · ${q.correct_answer}. ${esc(q.correct_option_text)}</div>
        <div class="quiz-next"><button class="btn btn-primary" id="next">${state.idx + 1 === state.list.length ? 'Результат' : 'Далее'}</button></div>` : ''}
    </div>
  </div></section>`;
  if (!answered) document.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => choose(b.dataset.opt));
  else $('next').onclick = next;
}
function choose(k) {
  const q = state.list[state.idx];
  state.chosen = k; state.answers.push(k === q.correct_answer);
  renderTest();
}
function next() {
  if (state.idx + 1 === state.list.length) state.done = true;
  else { state.idx++; state.chosen = null; }
  renderTest();
}
document.addEventListener('keydown', e => {
  if (route().path !== 'test' || state.list.length === 0) return;
  if (state.done && e.key === 'Enter') { startTest(state.scope); return; }
  if (state.chosen !== null) return;
  const k = e.key.toUpperCase();
  if (['A','B','C','D'].includes(k)) choose(k);
});

let lastPath = '';
function render() {
  const r = route();
  if (r.path === 'test' && lastPath !== 'test' && !state.pending) state.active = false;
  state.pending = false;
  lastPath = r.path;
  setNav(r.path);
  if (r.path === 'pairs' || r.path === 'plan') renderHome();
  else if (r.path === 'pair') renderPair(r.id);
  else if (r.path === 'subject') renderSubject(r.id, r.query);
  else if (r.path === 'test') renderTest();
  else renderHome();

  document.querySelectorAll('[data-material]').forEach(b => b.onclick = () => {
    const panel = document.getElementById(b.dataset.panel);
    if (!panel) return;
    const show = panel.hasAttribute('hidden');
    panel.toggleAttribute('hidden', !show);
    b.classList.toggle('is-done', show);
    b.textContent = show ? 'Скрыть' : 'Материал';
  });
  document.querySelectorAll('[data-study]').forEach(b => b.onclick = () => {
    const slug = b.dataset.subject, code = b.dataset.study;
    const set = studied(slug);
    if (set.has(code)) set.delete(code); else set.add(code);
    prog.studied[slug] = [...set];
    save();
    render();
  });
  document.querySelectorAll('[data-test-section]').forEach(b => b.onclick = () =>
    startTest({ type: 'section', slug: b.dataset.subject, num: Number(b.dataset.testSection) }));
  document.querySelectorAll('[data-test-subject]').forEach(b => b.onclick = () =>
    startTest({ type: 'subject', slug: b.dataset.testSubject }));
  document.querySelectorAll('[data-test-pair]').forEach(b => b.onclick = () =>
    startTest({ type: 'pair', id: b.dataset.testPair }));
  document.querySelectorAll('[data-test-all]').forEach(b => b.onclick = () =>
    startTest({ type: 'all' }));
}
document.querySelector('.nav-links [data-nav="test"]').onclick = e => {
  e.preventDefault();
  startTest({ type: 'all' });
};
window.addEventListener('hashchange', render);
render();
