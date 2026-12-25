const D = window.ENT_DATA;
const NTC = D.ntc;
const SUBJ = NTC.subjects;
const PAIRS = NTC.pairs;
const PAIR = Object.fromEntries(PAIRS.map(p => [p.id, p]));
const OFFICIAL = Object.fromEntries(NTC.official_rows.map(r => [r.num, r]));
const QUESTIONS = D.questions;
const MAX_Q = 10;
const PROG_KEY = 'nexora_edu_progress_v2';
const NX = window.NX_I18N;
const T = (k, v) => NX.t(k, v);
const SUBJ_BY_NAME = Object.fromEntries(Object.values(SUBJ).map(s => [s.name, s]));

let prog;
try { prog = JSON.parse(localStorage.getItem(PROG_KEY)) || {}; } catch (_) { prog = {}; }
prog.studied = prog.studied || {};
prog.scores = prog.scores || {};
const save = () => { try { localStorage.setItem(PROG_KEY, JSON.stringify(prog)); } catch (_) {} };

const state = { scope: { type: 'all' }, list: [], idx: 0, chosen: null, answers: [], done: false, active: false, langFallback: false };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const pad = n => String(n).padStart(2, '0');
const qSlug = q => q.subject.slug || q.subject;
const isKz = () => NX.lang === 'kz';
const locSubject = slug => isKz() ? (SUBJ[slug]?.name_kz || SUBJ[slug]?.name || slug) : (SUBJ[slug]?.name || slug);
const locPair = p => isKz() ? (p.label_kz || p.label_ru) : p.label_ru;
const locOfficialName = name => isKz() ? (NX.OFFICIAL_KZ[name] || SUBJ_BY_NAME[name]?.name_kz || name) : name;
const locQSubject = q => isKz() ? (q.subject.name_kz || q.subject.name) : (q.subject.name || q.subject);
const locQTopic = q => isKz() ? (q.topic.name_kz || q.topic.name) : (q.topic.name || q.topic);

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
  if (s.type === 'all') return T('scope_all');
  if (s.type === 'required') return T('scope_required');
  if (s.type === 'pair') return locPair(PAIR[s.id] || { label_ru: s.id, label_kz: s.id });
  if (s.type === 'subject') return locSubject(s.slug);
  if (s.type === 'section') return T('scope_section', { subject: locSubject(s.slug), num: pad(s.num) });
  return '';
}
function route() {
  const raw = location.hash.slice(1) || 'pairs';
  const [path, arg = ''] = raw.split('?');
  const [page, id] = path.split('/');
  return { path: page, id, query: new URLSearchParams(arg) };
}
function setNav(path) {
  const active = path === 'test' ? 'test' : path.startsWith('ielts') ? 'ielts' : 'pairs';
  document.querySelectorAll('.nav-links [data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === active));
}
function questionPool(scope) {
  const pool = isKz() ? QUESTIONS.filter(q => q.lang === 'kz') : QUESTIONS;
  let matched = pool.filter(q => match(q, scope));
  let fallback = false;
  if (isKz() && matched.length === 0) {
    matched = QUESTIONS.filter(q => match(q, scope));
    fallback = true;
  }
  return { list: shuffle(matched).slice(0, MAX_Q), fallback };
}
function startTest(scope) {
  state.scope = scope;
  const { list, fallback } = questionPool(scope);
  state.list = list; state.langFallback = fallback;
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
  if (s.educon_book) links.push(`<a class="mat-link primary" href="${esc(s.educon_book.url)}" target="_blank" rel="noopener noreferrer">${esc(T('mat_book', { name: s.name_kz || s.name }))} ↗</a>`);
  if (m.theory_url && m.theory_source) links.push(`<a class="mat-link" href="${esc(m.theory_url)}" target="_blank" rel="noopener noreferrer">${esc(T('mat_theory', { source: m.theory_source }))} ↗</a>`);
  if (m.lesson_url) links.push(`<a class="mat-link" href="${esc(m.lesson_url)}" target="_blank" rel="noopener noreferrer">${esc(T('mat_lesson', { source: m.lesson_source || 'конспект' }))} ↗</a>`);
  if (m.extra_link?.url) links.push(`<a class="mat-link" href="${esc(m.extra_link.url)}" target="_blank" rel="noopener noreferrer">${esc(m.extra_link.label)} ↗</a>`);
  if (m.spec_url) links.push(`<a class="mat-link" href="${esc(m.spec_url)}" target="_blank" rel="noopener noreferrer">${esc(T('mat_spec'))} ↗</a>`);
  (s.source_links || []).forEach(l => links.push(`<a class="mat-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`));
  const seen = new Set();
  const uniq = links.filter(a => { const u = a.match(/href="([^"]+)"/)?.[1]; if (seen.has(u)) return false; seen.add(u); return true; });
  return `<div class="material-panel" id="${panelId}" hidden>
    ${isKz() ? `<p class="mat-note">${esc(T('material_lang_note'))}</p>` : ''}
    <div class="mat-label">${esc(T('mat_exam'))}</div>
    <p class="mat-spec">${esc(t.name)}</p>
    ${m.summary ? `<div class="mat-label">${esc(T('mat_essence'))}</div><p class="mat-text">${esc(m.summary)}</p>` : ''}
    ${m.formulas?.length ? `<div class="mat-label">${esc(T('mat_formulas'))}</div><ul class="mat-list">${m.formulas.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
    ${m.memo ? `<div class="mat-label">${esc(T('mat_memo'))}</div><p class="mat-memo">${esc(m.memo)}</p>` : ''}
    ${m.theory_html ? `<div class="mat-label">${esc(T('mat_detailed', { source: m.theory_source || 'ТЕОРИЯ' }))}</div><div class="mat-conspect">${m.theory_html}</div>` : ''}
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
    <div class="card-top"><span class="card-num">${pad(i + 1)} / ${esc(T(s.required ? 'subject_required' : 'subject_profile'))}</span>
      <span class="card-tag">${esc(T('subject_tasks', { n: s.tasks }))}</span></div>
    <h3>${esc(locSubject(s.slug))}</h3>
    <div class="card-kz">${esc(isKz() ? s.name : s.name_kz)}</div>
    <div class="card-foot"><span>${esc(T('subject_foot', { sections: s.section_count, topics: s.topic_count, questions: count({ type: 'subject', slug: s.slug }) }))}</span><span class="card-arrow">→</span></div>
    ${progressBar(p.pct, T('studied', { done: p.done, total: p.total }))}
  </a>`;
}
function pairCard(p) {
  const pr = pairProgress(p);
  const foreign = p.subject1 === 'english' || p.subject2 === 'english' || p.subject1 === 'german' || p.subject2 === 'german' || p.subject1 === 'french' || p.subject2 === 'french';
  return `<a class="card" href="#pair/${esc(p.id)}">
    <div class="card-top"><span class="card-num">${esc(T('card_pair_num', { num: pad(p.official_num) }))}</span>
      <span class="card-tag">${esc(T(foreign ? 'tag_foreign' : 'tag_official'))}</span></div>
    <h3>${esc(locPair(p))}</h3>
    <div class="card-kz">${esc(isKz() ? p.label_ru : p.label_kz)}</div>
    <div class="card-foot"><span>${esc(T('card_questions', { n: count({ type: 'pair', id: p.id }) }))}</span><span class="card-arrow">→</span></div>
    ${progressBar(pr.pct, T('pair_readiness'))}
  </a>`;
}

function renderHome() {
  const n = NTC.counts;
  const rows = NTC.official_rows.map(r => {
    const variants = PAIRS.filter(p => p.official_num === r.num);
    const main = variants[0];
    return `<div class="card official-card">
      <div class="card-top"><span class="card-num">${esc(T('card_pair_num', { num: pad(r.num) }))}</span>
        <span class="card-tag">${esc(T(variants.length > 1 ? 'variants_many' : 'variants_one', { n: variants.length }))}</span></div>
      <a href="#pair/${esc(main.id)}"><h3>${esc(locOfficialName(r.subject1))} + ${esc(locOfficialName(r.subject2))}</h3></a>
      <div class="card-kz">${esc(isKz() ? `${r.subject1} + ${r.subject2}` : main.label_kz)}</div>
      <div class="variant-row">${variants.map(v => `<a class="chip" href="#pair/${esc(v.id)}">${esc(
        [locSubject(v.subject1), locSubject(v.subject2)].join(' + ')
      )} <span>→</span></a>`).join('')}</div>
    </div>`;
  }).join('');

  $('app').innerHTML = `
    <section class="hero">
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div>
          <p class="eyebrow">${esc(T('eyebrow_home'))}</p>
          <h1>${esc(T('hero_title_a'))}<span class="muted">${esc(T('hero_title_b'))}</span></h1>
          <p class="hero-lead">${esc(T('hero_lead', { official: n.official_combinations, topics: n.topics }))}</p>
          <div class="hero-quotes">
            <p>${esc(T('quote_1'))}</p>
            <p>${esc(T('quote_2'))}</p>
            <p>${esc(T('quote_3'))}</p>
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#pairs-list">${esc(T('btn_choose_pair'))}</a>
            <button class="btn" data-test-all>${esc(T('btn_start_test'))}</button>
          </div>
        </div>
        <aside class="hero-panel">
          <div class="hero-panel-top"><span>${esc(T('panel_top'))}</span><b>${esc(T('panel_free'))}</b></div>
          <div class="hero-panel-row"><span>${esc(T('panel_combinations'))}</span><strong>${n.official_combinations}</strong></div>
          <div class="hero-panel-row"><span>${esc(T('panel_variants'))}</span><strong>${n.concrete_pairs}</strong></div>
          <div class="hero-panel-row"><span>${esc(T('panel_required'))}</span><strong>${n.required_subjects}</strong></div>
          <div class="hero-panel-row"><span>${esc(T('panel_sections'))}</span><strong>${n.sections} / ${n.topics}</strong></div>
          <div class="hero-panel-row"><span>${esc(T('panel_questions'))}</span><strong>${n.questions}</strong></div>
          <div class="hero-panel-row"><span>${esc(T('panel_materials'))}</span><strong>${NTC.materials.covered_topics}</strong></div>
          <div class="hero-panel-quote"><span>${esc(T('panel_idea'))}</span>${esc(T('panel_quote'))}</div>
        </aside>
      </div>
    </section>

    <section class="section section-alt" id="pairs-list">
      <div class="container">
        <div class="section-head"><p class="eyebrow">${esc(T('home_eyebrow', { official: n.official_combinations }))}</p>
          <h2>${esc(T('home_title_a'))}<span class="muted">${esc(T('home_title_b'))}</span></h2>
          <p>${esc(T('home_desc'))}</p>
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
    { title: T('step_required'), href: '#subject/' + esc(NTC.required[0]) + '?from=' + esc(p.id), sub: T('step_required_sub', { n: NTC.required.length }) },
    { title: locSubject(items[0].slug), href: '#subject/' + esc(items[0].slug) + '?from=' + esc(p.id), sub: T('step_topics_sub', { n: items[0].topic_count }) },
    { title: locSubject(items[1].slug), href: '#subject/' + esc(items[1].slug) + '?from=' + esc(p.id), sub: T('step_topics_sub', { n: items[1].topic_count }) },
    { title: T('step_control'), href: '#test', sub: T('step_control_sub', { n: count({ type: 'pair', id: p.id }) }) },
  ];
  $('app').innerHTML = `<section class="section">
    <div class="container">
      <a class="back" href="#pairs-list">${esc(T('back_pairs'))}</a>
      <div class="page-head"><p class="eyebrow">${esc(T('card_pair_num', { num: pad(p.official_num) }))}</p>
        <h1>${esc(locPair(p))}</h1>
        <div class="sub">${esc(isKz() ? p.label_ru : p.label_kz)}</div>
        <div class="meta"><span>${esc(T('meta_required'))}</span><span>${esc(T('meta_profile'))}</span><span>${esc(T('meta_topics', { n: requiredItems.reduce((a, s) => a + s.topic_count, 0) + items[0].topic_count + items[1].topic_count }))}</span><span>${esc(T('meta_questions', { n: count({ type: 'pair', id: p.id }) }))}</span></div>
        ${progressBar(pr.pct, T('pair_progress', { done: pr.done, total: pr.total }))}
        <button class="btn btn-primary" ${count({ type: 'pair', id: p.id }) ? '' : 'disabled'} data-test-pair="${esc(p.id)}">${esc(T('btn_pair_test'))}</button>
      </div>
      <p class="mini-label">${esc(T('label_route'))}</p>
      <div class="stage-grid">${steps.map((st, i) => `<a class="stage-card stage-link" href="${st.href}">
        <div class="stage-num">${esc(T('step_num', { n: pad(i + 1) }))}</div><h3>${esc(st.title)}</h3><p>${esc(st.sub)}</p>
      </a>`).join('')}</div>
      <p class="mini-label">${esc(T('label_required'))}</p>
      <div class="subject-grid cols-3">${requiredItems.map((s, i) => subjectCard(s, i, p.id)).join('')}</div>
      <p class="mini-label">${esc(T('label_profile'))}</p>
      <div class="subject-grid">${items.map((s, i) => subjectCard(s, i, p.id)).join('')}</div>
      ${variants.length > 1 ? `<p class="mini-label">${esc(T('label_variants', { num: pad(p.official_num) }))}</p>
        <div class="variant-row">${variants.map(v => `<a class="chip ${v.id === p.id ? 'is-active' : ''}" href="#pair/${esc(v.id)}">${esc(
          [locSubject(v.subject1), locSubject(v.subject2)].join(' + ')
        )}</a>`).join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderSubject(slug, query) {
  const s = SUBJ[slug];
  if (!s) return renderHome();
  const from = query.get('from');
  const backHref = from && PAIR[from] ? '#pair/' + esc(from) : '#pairs-list';
  const backText = from && PAIR[from] ? `← ${esc(locPair(PAIR[from]))}` : esc(T('back_to_pairs'));
  const pr = subjectProgress(slug);
  const related = PAIRS.filter(p => p.subject1 === slug || p.subject2 === slug);
  const studiedSet = studied(slug);

  const sectionsHtml = s.sections.map(sec => {
    const qn = count({ type: 'section', slug, num: sec.num });
    return `<div class="ntc-section">
      <div class="ntc-section-head">
        <div><span class="ntc-sec-num">${esc(T('sec_num', { n: pad(sec.num) }))}</span><h3>${esc(sec.name)}</h3></div>
        <div class="ntc-sec-actions">
          <span class="ntc-sec-q">${esc(T('sec_q', { topics: sec.topics.length, questions: qn ? T('sec_q_part', { n: qn }) : '' }))}</span>
          ${qn ? `<button class="topic-btn" data-test-section="${sec.num}" data-subject="${esc(slug)}">${esc(T('btn_section_test'))}</button>` : ''}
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
              <button class="topic-btn" data-material="${esc(t.code)}" data-subject="${esc(slug)}" data-panel="${panelId}">${esc(T('btn_material'))}</button>
              <button class="topic-btn ${ok ? 'is-done' : ''}" data-study="${esc(t.code)}" data-subject="${esc(slug)}">${esc(ok ? T('btn_studied') : T('btn_mark'))}</button>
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
      <div class="page-head"><p class="eyebrow">${esc(T('subject_eyebrow'))}</p>
        <h1>${esc(locSubject(slug))}</h1>
        <div class="sub">${esc(isKz() ? s.name : s.name_kz)}</div>
        <div class="meta"><span>${esc(T(s.required ? 'meta_subject_req' : 'meta_subject_prof'))}</span><span>${esc(T('meta_tasks', { n: s.tasks }))}</span><span>${esc(T('meta_threshold', { n: s.threshold }))}</span><span>${esc(T('meta_sections', { n: s.section_count }))}</span><span>${esc(T('meta_topics_only', { n: s.topic_count }))}</span><span>${esc(T('meta_questions', { n: s.question_count }))}</span></div>
        ${progressBar(pr.pct, T('subject_progress', { done: pr.done, total: pr.total }))}
        <button class="btn btn-primary" ${s.question_count ? '' : 'disabled'} data-test-subject="${esc(slug)}">${esc(T('btn_subject_test'))}</button>
      </div>
      <p class="mini-label">${esc(T('label_sources'))}</p>
      <div class="source-row">${(s.source_links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join('')}</div>
      ${isKz() ? `<p class="spec-note">${esc(T('spec_note'))}</p>` : ''}
      <p class="mini-label">${esc(T('label_sections'))}</p>
      ${sectionsHtml}
      ${related.length ? `<p class="mini-label">${esc(T('label_related'))}</p><div class="pair-grid">${related.map(pairCard).join('')}</div>` : ''}
    </div>
  </section>`;
}

function renderTest() {
  if (!state.active) {
    state.scope = { type: 'all' };
    const { list, fallback } = questionPool({ type: 'all' });
    state.list = list; state.langFallback = fallback;
    state.active = true;
  }
  if (state.list.length === 0) {
    $('app').innerHTML = `<section class="section"><div class="container">
      <a class="back" href="#pairs-list">${esc(T('back_plan'))}</a>
      <div class="quiz-box">
        <p class="eyebrow">${esc(T('quiz_eyebrow', { scope: scopeName(state.scope) }))}</p>
        <h2 style="font-size:26px;line-height:1.3">${esc(T('empty_head'))}</h2>
        <p class="hero-lead" style="margin-top:14px">${esc(T('empty_desc'))}</p>
        <div class="hero-actions"><a class="btn btn-primary" href="#pairs-list">${esc(T('btn_choose_pair'))}</a><button class="btn" data-test-all>${esc(T('btn_all_test'))}</button></div>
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
      <a class="back" href="#pairs-list">${esc(T('back_plan'))}</a>
      <div class="quiz-box">
        <p class="eyebrow">${esc(T('result_eyebrow', { scope: scopeName(state.scope) }))}</p>
        <div class="result-value">${pct}%</div>
        <p class="hero-lead" style="margin-top:0">${esc(T('result_text', { correct, total, note: T(pct >= 80 ? 'result_good' : 'result_try') }))}</p>
        <div class="hero-actions"><button class="btn btn-primary" id="again">${esc(T('btn_again'))}</button><a class="btn" href="#pairs-list">${esc(T('back_plan'))}</a></div>
        ${wrong.length ? `<div class="result-list"><p class="mini-label" style="margin:0 0 6px">${esc(T('label_mistakes'))}</p>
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
    <a class="back" href="#pairs-list">${esc(T('back_plan'))}</a>
    <div class="quiz-box">
      <div class="quiz-top"><span>${esc(scopeName(state.scope))}</span><span>${esc(T('quiz_count', { idx: state.idx + 1, total: state.list.length }))}</span></div>
      <div class="quiz-line"><span style="width:${((state.idx + (answered ? 1 : 0)) / state.list.length * 100).toFixed(1)}%"></span></div>
      ${state.langFallback ? `<p class="quiz-lang-note">${esc(T('ru_questions_note'))}</p>` : ''}
      <div class="quiz-tags"><span class="quiz-tag">${esc(locQSubject(q))}</span><span class="quiz-tag">${esc(locQTopic(q))}</span></div>
      <div class="quiz-question">${esc(q.question)}</div>
      <div class="quiz-options">${['A','B','C','D'].map(k => {
        let cls = 'quiz-opt';
        if (answered) { if (k === q.correct_answer) cls += ' is-correct'; else if (k === state.chosen) cls += ' is-wrong'; }
        return `<button class="${cls}" ${answered ? 'disabled' : ''} data-opt="${k}"><span class="opt-key">${k}</span><span>${esc(q.options[k])}</span></button>`;
      }).join('')}</div>
      ${answered ? `<div class="quiz-feedback"><strong>${esc(T(state.chosen === q.correct_answer ? 'feedback_ok' : 'feedback_no'))}</strong> · ${q.correct_answer}. ${esc(q.correct_option_text)}</div>
        <div class="quiz-next"><button class="btn btn-primary" id="next">${esc(T(state.idx + 1 === state.list.length ? 'btn_result' : 'btn_next'))}</button></div>` : ''}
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
  else if (r.path.startsWith('ielts')) window.NX_IELTS.render($('app'));
  else renderHome();

  document.querySelectorAll('[data-material]').forEach(b => b.onclick = () => {
    const panel = document.getElementById(b.dataset.panel);
    if (!panel) return;
    const show = panel.hasAttribute('hidden');
    panel.toggleAttribute('hidden', !show);
    b.classList.toggle('is-done', show);
    b.textContent = T(show ? 'btn_hide' : 'btn_material');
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
window.NX_RENDER = () => {
  if (route().path === 'test') state.active = false;
  render();
};
document.querySelector('.nav-links [data-nav="test"]').onclick = e => {
  e.preventDefault();
  startTest({ type: 'all' });
};
window.addEventListener('hashchange', () => {
  render();
  if (location.hash === '#pairs-list' || location.hash === '#ielts-course') {
    const el = $(location.hash.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (location.hash === '#pairs' || location.hash === '#ielts' || !location.hash) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

const toTop = $('toTop');
const onScroll = () => { if (toTop) toTop.hidden = window.scrollY < 520; };
window.addEventListener('scroll', onScroll, { passive: true });
if (toTop) toTop.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

NX.init();
render();
onScroll();
