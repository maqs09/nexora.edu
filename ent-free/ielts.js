(function () {
  const KEY = 'nexora_edu_ielts_v1';
  const DAYS = [
    { n:1, week:1, topic:'Family & Routine', topic_kz:'Отбасы және күнделікті өмір', skill:'Speaking Part 1: формула ответа', skill_kz:'Speaking Part 1: жауап формуласы', grammar:'Articles', grammar_kz:'Артикльдер', train:'', train_kz:'', translate:false, test:'Speaking Part 1', test_kz:'Speaking Part 1', file:'ielts/ielts_day01_family_routine.pdf', kind:'lesson' },
    { n:2, week:1, topic:'Family & Routine', topic_kz:'Отбасы және күнделікті өмір', skill:'Writing Task 2: структура, перефраз', skill_kz:'Writing Task 2: құрылым, парафраз', grammar:'—', grammar_kz:'—', train:'', train_kz:'', translate:false, test:'Task 2 · advantages / disadvantages', test_kz:'Task 2 · артықшылық / кемшілік', file:'ielts/ielts_day02_family_routine.pdf', kind:'lesson' },
    { n:3, week:1, topic:'Education', topic_kz:'Білім беру', skill:'Speaking Part 2: рассказ на 2 минуты', skill_kz:'Speaking Part 2: 2 минуттық әңгіме', grammar:'Past Simple / Present Perfect', grammar_kz:'Past Simple / Present Perfect', train:'', train_kz:'', translate:false, test:'Speaking Part 2', test_kz:'Speaking Part 2', file:'ielts/ielts_day03_education.pdf', kind:'lesson' },
    { n:4, week:1, topic:'Education', topic_kz:'Білім беру', skill:'Task 2: развитие идей', skill_kz:'Task 2: ойды дамыту', grammar:'Сложные предложения, запятые', grammar_kz:'Күрделі сөйлемдер, тыныс белгілері', train:'', train_kz:'', translate:false, test:'Task 2 · positive / negative', test_kz:'Task 2 · оң / теріс', file:'ielts/ielts_day04_education.pdf', kind:'lesson' },
    { n:5, week:1, topic:'Work', topic_kz:'Жұмыс', skill:'Speaking Part 3: абстрактный ответ', skill_kz:'Speaking Part 3: жалпылама жауап', grammar:'Countable / uncountable', grammar_kz:'Саналтын / саналмайтын зат есімдер', train:'Перефраз · Dictogloss ♪', train_kz:'Парафраз · Dictogloss ♪', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day05_work.pdf', kind:'lesson' },
    { n:6, week:1, topic:'Work', topic_kz:'Жұмыс', skill:'Task 1: bar chart, язык сравнения, связки', skill_kz:'Task 1: bar chart, салыстыру тілі, байланыстырғыштар', grammar:'Linking words', grammar_kz:'Байланыстырғыш сөздер', train:'Склеивание', train_kz:'Біріктіру', translate:true, test:'Task 1 · bar chart', test_kz:'Task 1 · bar chart', file:'ielts/ielts_day06_work.pdf', kind:'lesson' },
    { n:7, week:1, topic:'Повторение 1', topic_kz:'1-қайталау', skill:'Сбор ошибок, самооценка', skill_kz:'Қателер жинау, өзін-өзі бағалау', grammar:'Микс', grammar_kz:'Аралас', train:'Перефраз · Склеивание', train_kz:'Парафраз · Біріктіру', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day07_povtorenie1.pdf', kind:'review' },
    { n:8, week:2, topic:'Health', topic_kz:'Денсаулық', skill:'Speaking: беглость и произношение', skill_kz:'Speaking: еркін сөйлеу мен айтылу', grammar:'Conditionals', grammar_kz:'Шартты сөйлемдер', train:'Shadowing ▶', train_kz:'Shadowing ▶', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day08_health.pdf', kind:'lesson' },
    { n:9, week:2, topic:'Health', topic_kz:'Денсаулық', skill:'Task 1: line graph, ошибки, подходы к overview', skill_kz:'Task 1: line graph, қателер, overview тәсілдері', grammar:'Тренды, by / to / from', grammar_kz:'Трендтер, by / to / from', train:'Перефраз · Склеивание', train_kz:'Парафраз · Біріктіру', translate:true, test:'Task 1 · line graph', test_kz:'Task 1 · line graph', file:'ielts/ielts_day09_health.pdf', kind:'lesson' },
    { n:10, week:2, topic:'Environment', topic_kz:'Қоршаған орта', skill:'Task 1: process', skill_kz:'Task 1: процесс', grammar:'Passive voice', grammar_kz:'Passive voice', train:'Склеивание · Dictation ♪', train_kz:'Біріктіру · Dictation ♪', translate:true, test:'Task 1 · process', test_kz:'Task 1 · процесс', file:'ielts/ielts_day10_environment.pdf', kind:'lesson' },
    { n:11, week:2, topic:'Environment', topic_kz:'Қоршаған орта', skill:'Speaking: словарь, коллокации, перефраз', skill_kz:'Speaking: сөздік, коллокациялар, парафраз', grammar:'Collocations', grammar_kz:'Коллокациялар', train:'Перефраз · Shadowing ▶', train_kz:'Парафраз · Shadowing ▶', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day11_environment.pdf', kind:'lesson' },
    { n:12, week:2, topic:'Government', topic_kz:'Мемлекет және билік', skill:'Task 2: agree / disagree, контраргумент', skill_kz:'Task 2: келісу / келіспеу, қарсы дәлел', grammar:'Relative clauses', grammar_kz:'Relative clauses', train:'Перефраз', train_kz:'Парафраз', translate:true, test:'Task 2 · agree / disagree', test_kz:'Task 2 · келісу / келіспеу', file:'ielts/ielts_day12_government.pdf', kind:'lesson' },
    { n:13, week:2, topic:'Government', topic_kz:'Мемлекет және билік', skill:'Speaking Part 3: уровень band 7', skill_kz:'Speaking Part 3: band 7 деңгейі', grammar:'Hedging', grammar_kz:'Hedging (жұмсарту)', train:'Dictogloss ♪', train_kz:'Dictogloss ♪', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day13_government.pdf', kind:'lesson' },
    { n:14, week:2, topic:'Повторение 2', topic_kz:'2-қайталау', skill:'Task 2: discuss both views, введение, заключение, формальный стиль', skill_kz:'Task 2: екі көзқарас, кіріспе, қорытынды, ресми стиль', grammar:'Микс (conditionals, passive, relative clauses, запятые, сравнения)', grammar_kz:'Аралас (conditionals, passive, relative clauses, тыныс белгілері, салыстыру)', train:'Перефраз · Склеивание', train_kz:'Парафраз · Біріктіру', translate:false, test:'Mock: Task 1 + Task 2 (60 мин)', test_kz:'Mock: Task 1 + Task 2 (60 мин)', file:'ielts/ielts_day14_povtorenie2.pdf', kind:'review' },
    { n:15, week:3, topic:'Technology', topic_kz:'Технологиялар', skill:'Task 2: problem / solution и two-part', skill_kz:'Task 2: проблема / шешім және екі бөлікті сұрақ', grammar:'Gerund / infinitive', grammar_kz:'Gerund / infinitive', train:'Склеивание · Dictogloss ♪', train_kz:'Біріктіру · Dictogloss ♪', translate:true, test:'Task 2 · problem / solution', test_kz:'Task 2 · проблема / шешім', file:'ielts/ielts_day15_technology.pdf', kind:'lesson' },
    { n:16, week:3, topic:'Technology', topic_kz:'Технологиялар', skill:'Speaking Part 2: рассказ band 7', skill_kz:'Speaking Part 2: band 7 әңгімесі', grammar:'Phrasal verbs, связки рассказа', grammar_kz:'Phrasal verbs, әңгіме байланыстырғыштары', train:'Shadowing ▶', train_kz:'Shadowing ▶', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day16_technology.pdf', kind:'lesson' },
    { n:17, week:3, topic:'Travel & Cities', topic_kz:'Саяхат және қалалар', skill:'Task 1: maps', skill_kz:'Task 1: карталар', grammar:'Prepositions', grammar_kz:'Предлогтар', train:'Склеивание · Перефраз', train_kz:'Біріктіру · Парафраз', translate:true, test:'Task 1 · map', test_kz:'Task 1 · карта', file:'ielts/ielts_day17_travel_cities.pdf', kind:'lesson' },
    { n:18, week:3, topic:'Travel & Cities', topic_kz:'Саяхат және қалалар', skill:'Speaking: сравнение, прогноз, самоисправление', skill_kz:'Speaking: салыстыру, болжау, өзін түзету', grammar:'Comparing, speculating', grammar_kz:'Comparing, speculating', train:'Dictogloss ♪', train_kz:'Dictogloss ♪', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day18_travel_cities.pdf', kind:'lesson' },
    { n:19, week:3, topic:'Media & Consumer', topic_kz:'БАҚ және тұтыну', skill:'Task 1: bar chart / table / pie + GT letter', skill_kz:'Task 1: bar chart / table / pie + GT letter', grammar:'Comparisons', grammar_kz:'Салыстыру', train:'Перефраз · Склеивание', train_kz:'Парафраз · Біріктіру', translate:true, test:'Task 1 · bar chart', test_kz:'Task 1 · bar chart', file:'ielts/ielts_day19_media_consumer.pdf', kind:'lesson' },
    { n:20, week:3, topic:'Media & Consumer', topic_kz:'БАҚ және тұтыну', skill:'Speaking: незнакомые темы, тактика экзамена', skill_kz:'Speaking: таныс емес тақырыптар, емтихан тактикасы', grammar:'Фразы «выиграть время»', grammar_kz:'«Уақыт ұту» фразалары', train:'Shadowing ▶', train_kz:'Shadowing ▶', translate:true, test:'Полный Speaking', test_kz:'Толық Speaking', file:'ielts/ielts_day20_media_consumer.pdf', kind:'lesson' },
    { n:21, week:3, topic:'Финал', topic_kz:'Финал', skill:'Mock + план после курса; перевод по словам всех дней', skill_kz:'Mock + курстан кейінгі жоспар; барлық күндердің сөздерін аудару', grammar:'Чек-лист 9 ошибок, микс повторения', grammar_kz:'9 қате тізімі, аралас қайталау', train:'Набор на 10 минут', train_kz:'10 минуттық жиынтық', translate:true, test:'Mock Writing (Task 1 + Task 2, 60 мин) и Mock Speaking (14 мин) отдельно', test_kz:'Mock Writing (Task 1 + Task 2, 60 мин) және Mock Speaking (14 мин) бөлек', file:'ielts/ielts_day21_final.pdf', kind:'final' }
  ];
  const MAP = 'ielts/ielts_karta_kursa.pdf';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = n => String(n).padStart(2, '0');
  let done;
  try { done = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (_) { done = new Set(); }
  let week = 'all';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch (_) {} };
  const T = (k, v) => window.NX_I18N.t(k, v);
  const isKz = () => window.NX_I18N.lang === 'kz';

  function card(d) {
    const on = done.has(d.n);
    return `<article class="card ielts-card ielts-${d.kind}" data-day="${d.n}" style="--day-accent:${d.kind === 'final' ? '#ff6b6b' : d.kind === 'review' ? '#f5c451' : d.week === 1 ? '#5aa9ff' : d.week === 2 ? '#4fd1c5' : '#a78bfa'}">
      <div class="card-top"><span class="card-num">${esc(T('ielts_day_label', { n: pad(d.n), week: d.week }))}</span>
        <span class="card-tag">${esc(T(d.kind === 'review' ? 'ielts_tag_review' : d.kind === 'final' ? 'ielts_tag_final' : 'ielts_tag_lesson'))}</span></div>
      <h3>${esc(d.topic)}</h3>
      <div class="card-kz">${esc(d.topic_kz)}</div>
      <dl class="ielts-meta">
        <div><dt>${esc(T('ielts_skill'))}</dt><dd>${esc(isKz() ? d.skill_kz : d.skill)}</dd></div>
        <div><dt>${esc(T('ielts_grammar'))}</dt><dd>${esc(isKz() ? d.grammar_kz : d.grammar)}</dd></div>
        ${(isKz() ? d.train_kz : d.train) ? `<div><dt>${esc(T('ielts_train'))}</dt><dd>${esc(isKz() ? d.train_kz : d.train)}</dd></div>` : ''}
        <div><dt>${esc(T('ielts_test'))}</dt><dd>${esc(isKz() ? d.test_kz : d.test)}</dd></div>
        <div><dt>${esc(T('ielts_translation'))}</dt><dd>${esc(T(d.translate ? 'ielts_yes' : 'ielts_no'))}</dd></div>
      </dl>
      <div class="ielts-card-actions">
        <a class="btn btn-primary btn-small" href="${d.file}" target="_blank" rel="noopener noreferrer">${esc(T('ielts_open'))} ↗</a>
        <a class="btn btn-small" href="${d.file}" download>${esc(T('ielts_download'))} ↓</a>
        <button class="topic-btn ielts-done-btn ${on ? 'is-done' : ''}" data-ielts-done="${d.n}">${esc(T(on ? 'ielts_done' : 'ielts_mark_done'))}</button>
      </div>
    </article>`;
  }

  function render(root) {
    const pct = Math.round(done.size / DAYS.length * 100);
    const filtered = week === 'all' ? DAYS : DAYS.filter(d => d.week === Number(week));
    const filterLabels = [
      ['all', T('ielts_week_all')],
      ['1', T('ielts_week_1')],
      ['2', T('ielts_week_2')],
      ['3', T('ielts_week_3')]
    ];
    root.innerHTML = `<section class="section ielts-hero">
      <div class="container hero-inner">
        <div>
          <p class="eyebrow">${esc(T('ielts_eyebrow'))}</p>
          <h1>${esc(T('ielts_title_a'))}<span class="muted">${esc(T('ielts_title_b'))}</span></h1>
          <p class="hero-lead">${esc(T('ielts_lead'))}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#ielts-course">${esc(T('ielts_btn_days'))}</a>
            <a class="btn" href="${MAP}" target="_blank" rel="noopener noreferrer">${esc(T('ielts_btn_map'))} ↗</a>
          </div>
        </div>
        <aside class="hero-panel">
          <div class="hero-panel-top"><span>${esc(T('ielts_panel_top'))}</span><b>${esc(T('panel_free'))}</b></div>
          <div class="hero-panel-row"><span>${esc(T('ielts_panel_days'))}</span><strong>21</strong></div>
          <div class="hero-panel-row"><span>${esc(T('ielts_panel_weeks'))}</span><strong>3</strong></div>
          <div class="hero-panel-row"><span>${esc(T('ielts_panel_parts'))}</span><strong>Writing · Speaking</strong></div>
          <div class="hero-panel-row"><span>${esc(T('ielts_panel_level'))}</span><strong>B1–B2 → 6.5+</strong></div>
          <div class="hero-panel-row"><span>${esc(T('ielts_panel_done'))}</span><strong>${done.size} / ${DAYS.length}</strong></div>
          <div class="progress"><div class="progress-head"><span>${esc(T('ielts_progress'))}</span><strong>${pct}%</strong></div>
            <div class="progress-track"><span style="width:${pct}%"></span></div></div>
          <div class="hero-panel-quote"><span>0 ₸ · NEXORA EDU</span>${esc(T('ielts_quote'))}</div>
        </aside>
      </div>
    </section>

    <section class="section section-alt" id="ielts-course">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">${esc(T('ielts_map_eyebrow'))}</p>
          <h2>${esc(T('ielts_map_title_a'))}<span class="muted">${esc(T('ielts_map_title_b'))}</span></h2>
          <p>${esc(T('ielts_map_desc'))}</p>
          <div class="hero-actions" style="margin-top:20px">
            <a class="btn btn-primary btn-small" href="${MAP}" target="_blank" rel="noopener noreferrer">${esc(T('ielts_open_map'))} ↗</a>
            <a class="btn btn-small" href="${MAP}" download>${esc(T('ielts_download'))} ↓</a>
          </div>
        </div>
        ${isKz() ? `<p class="spec-note">${esc(T('ielts_lang_note'))}</p>` : ''}
        <div class="ielts-filters" role="group" aria-label="${esc(T('ielts_filters'))}">
          ${filterLabels.map(([k, label]) => `<button type="button" class="ielts-filter ${week === k ? 'is-active' : ''}" data-ielts-week="${k}">${esc(label)}</button>`).join('')}
        </div>
        <div class="ielts-grid">${filtered.map(card).join('')}</div>
      </div>
    </section>`;

    root.querySelectorAll('[data-ielts-week]').forEach(b => b.onclick = () => {
      week = b.dataset.ieltsWeek;
      render(root);
    });
    root.querySelectorAll('[data-ielts-done]').forEach(b => b.onclick = () => {
      const n = Number(b.dataset.ieltsDone);
      if (done.has(n)) done.delete(n); else done.add(n);
      save();
      render(root);
    });
  }

  window.NX_IELTS = { render };
})();
