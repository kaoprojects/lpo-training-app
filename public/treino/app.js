/**
 * WODLITH Web App — app.js
 * Toda a lógica do aplicativo de treino funcionando no browser.
 * Persistência via localStorage (substituto do AsyncStorage do app mobile).
 */

/* ══════════════════════════════════════════════════
   STORAGE
══════════════════════════════════════════════════ */
const Store = {
    get(key, fallback = null) {
        try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
        catch { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); }
        catch { console.warn('localStorage full'); }
    },
    keys: {
        workouts:    'wl_workouts',
        routines:    'wl_routines',
        active:      'wl_active_workout',
        records:     'wl_personal_records',
        lpoSessions: 'wl_lpo_sessions',
        wodHistory:  'wl_wod_history',
        unit:        'wl_unit',
        activeWod:   'wl_active_wod',
    }
};

/* ══════════════════════════════════════════════════
   1RM UTILS  (Epley)
══════════════════════════════════════════════════ */
function epley(w, r) { return r === 1 ? w : w * (1 + r / 30); }
function percentageOf(orm, pct) { return Math.round((orm * pct / 100) / 2.5) * 2.5; }
function trainingPercentages(orm) {
    return [50,55,60,65,70,75,80,85,90,95,100].map(p => ({ pct: p, weight: percentageOf(orm, p) }));
}
function formatTime(s) {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
function today() { return new Date().toISOString(); }
function relDate(iso) {
    const d = new Date(iso), now = new Date();
    const diff = Math.floor((now - d) / 86400000);
    if (diff === 0) return 'Hoje';
    if (diff === 1) return 'Ontem';
    if (diff < 7)  return `${diff} dias atrás`;
    return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'short' });
}

/* ══════════════════════════════════════════════════
   APP STATE
══════════════════════════════════════════════════ */
const State = {
    unit: Store.get(Store.keys.unit, 'kg'),
    activeWorkout: Store.get(Store.keys.active, null),
    routines: Store.get(Store.keys.routines, []),
    activeWod: Store.get(Store.keys.activeWod, null),
    lpoSession: [],           // tentativas da sessão LPO atual
    routineBeingCreated: null, // exercícios sendo adicionados à nova rotina
    _elapsedInterval: null,
    _wodInterval: null,
    _exercisePickerContext: null, // 'workout' | 'routine'
};

/* ══════════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════════ */
const App = {

    /* ── Boot ────────────────────────────────────── */
    init() {
        this.renderNav();
        this.renderHome();
        this.renderTrainScreen();
        this.renderLpo();
        this.renderRecords();
        this.renderWodHistory();

        // Retomar sessão ativa se existir
        if (State.activeWorkout) {
            document.getElementById('trainIdle').style.display = 'none';
            document.getElementById('trainActive').style.display = 'block';
            this.renderActiveExercises();
            this.startElapsedTimer();
        }

        // Unidade
        document.getElementById('unitToggle').textContent = State.unit;
    },

    /* ── Navigation ──────────────────────────────── */
    renderNav() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const screen = btn.dataset.screen;
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
                document.getElementById('screen-' + screen).classList.add('active');
            });
        });
    },

    goToWod() {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-screen="wod"]').classList.add('active');
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-wod').classList.add('active');
    },
    goToLpo() {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-screen="lpo"]').classList.add('active');
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-lpo').classList.add('active');
    },

    /* ── Unit toggle ─────────────────────────────── */
    toggleUnit() {
        State.unit = State.unit === 'kg' ? 'lb' : 'kg';
        Store.set(Store.keys.unit, State.unit);
        document.getElementById('unitToggle').textContent = State.unit;
        this.toast(`Unidade: ${State.unit}`);
    },

    /* ══════════════════════════════════════════════
       HOME
    ══════════════════════════════════════════════ */
    renderHome() {
        const workouts   = Store.get(Store.keys.workouts, []);
        const records    = Store.get(Store.keys.records, {});
        const lpoSessions= Store.get(Store.keys.lpoSessions, []);
        const wodHistory = Store.get(Store.keys.wodHistory, []);

        const totalW = workouts.length + lpoSessions.length + wodHistory.length;
        document.getElementById('statTotalWorkouts').textContent = totalW;

        // Esta semana
        const weekAgo = Date.now() - 7 * 86400000;
        const weekW = [...workouts, ...lpoSessions, ...wodHistory]
            .filter(w => new Date(w.date || w.startedAt || w.completedAt).getTime() > weekAgo).length;
        document.getElementById('statWeekWorkouts').textContent = weekW;

        // PRs totais
        let prCount = 0;
        for (const k in records) prCount += (records[k]?.history?.length || 0);
        document.getElementById('statTotalPRs').textContent = prCount;

        // Streak
        document.getElementById('homeStreak').textContent = this.calcStreak();

        // Histórico recente (últimos 5)
        const all = [
            ...workouts.map(w => ({ ...w, type: 'bb' })),
            ...lpoSessions.map(w => ({ ...w, type: 'lpo', date: w.date })),
            ...wodHistory.map(w => ({ ...w, type: 'wod', date: w.completedAt })),
        ].sort((a, b) => new Date(b.date || b.startedAt) - new Date(a.date || a.startedAt))
         .slice(0, 5);

        const el = document.getElementById('homeHistory');
        if (!all.length) {
            el.innerHTML = '<p class="empty-state">Nenhum treino registrado ainda.<br>Comece pelo botão acima! 💪</p>';
            return;
        }
        el.innerHTML = all.map(w => this.historyCardHTML(w)).join('');
    },

    historyCardHTML(w) {
        const badge = w.type === 'bb' ? 'badge-bb' : w.type === 'lpo' ? 'badge-lpo' : 'badge-cf';
        const icon  = w.type === 'bb' ? '🏋' : w.type === 'lpo' ? '🏅' : '🔥';
        const name  = w.name || (w.type === 'lpo' ? 'Sessão LPO' : 'WOD');
        const date  = relDate(w.date || w.startedAt || w.completedAt);
        let meta = '';
        if (w.type === 'bb') {
            const vol = w.exercises?.reduce((acc, ex) =>
                acc + ex.sets.filter(s => s.completed).reduce((a, s) => a + (Number(s.weight_kg)||0) * (Number(s.reps)||0), 0)
            , 0) || 0;
            meta = `${w.exercises?.length || 0} exercícios · ${Math.round(vol)} kg volume`;
        } else if (w.type === 'lpo') {
            meta = `${w.attempts?.length || 0} tentativas`;
        } else {
            meta = `${w.wodType?.toUpperCase()} · ${w.level?.toUpperCase()}`;
        }
        return `<div class="history-card">
            <div class="hist-header">
                <div>
                    <span class="hist-discipline-badge ${badge}">${icon} ${w.type === 'bb' ? 'Musculação' : w.type === 'lpo' ? 'LPO' : 'CrossFit'}</span>
                    <div class="hist-name">${name}</div>
                </div>
                <div class="hist-date">${date}</div>
            </div>
            <div class="hist-stats"><span class="hist-stat">${meta}</span></div>
        </div>`;
    },

    calcStreak() {
        const workouts = Store.get(Store.keys.workouts, []);
        const lpo = Store.get(Store.keys.lpoSessions, []);
        const wod = Store.get(Store.keys.wodHistory, []);
        const all = [...workouts, ...lpo, ...wod];
        if (!all.length) return 0;
        const days = new Set(all.map(w => {
            const d = new Date(w.date || w.startedAt || w.completedAt);
            return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        }));
        let streak = 0, d = new Date();
        while (true) {
            const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
            if (days.has(key)) { streak++; d.setDate(d.getDate() - 1); }
            else break;
        }
        return streak;
    },

    /* ── 1RM Calculator (home) ───────────────────── */
    calc1RM() {
        const w = parseFloat(document.getElementById('calc1rmWeight').value);
        const r = parseInt(document.getElementById('calc1rmReps').value);
        if (!w || !r || r < 1) { this.toast('Preencha peso e reps'); return; }
        const orm = epley(w, r);
        const pcts = trainingPercentages(orm);
        const grid = document.getElementById('calc1rmResult');
        grid.style.display = 'grid';
        grid.innerHTML = `
            <div class="pct-item" style="grid-column:span 4;background:var(--lime-bg);border:1px solid rgba(198,241,53,0.2)">
                <span class="pct-pct">1RM Estimado (Epley)</span>
                <span class="pct-val" style="font-size:1.5rem;color:var(--lime)">${Math.round(orm * 2)/2} ${State.unit}</span>
            </div>
            ${pcts.map(p => `<div class="pct-item">
                <span class="pct-pct">${p.pct}%</span>
                <span class="pct-val">${p.weight}</span>
            </div>`).join('')}`;
    },

    /* ══════════════════════════════════════════════
       TREINO — MUSCULAÇÃO
    ══════════════════════════════════════════════ */
    renderTrainScreen() {
        this.renderRoutineList();
    },

    renderRoutineList() {
        const el = document.getElementById('routineList');
        if (!State.routines.length) {
            el.innerHTML = '<p class="empty-state">Nenhuma rotina criada.<br>Crie uma rotina ou inicie um treino livre.</p>';
            return;
        }
        el.innerHTML = State.routines.map(r => `
            <div class="routine-card">
                <div>
                    <div class="routine-name">${r.name}</div>
                    <div class="routine-meta">${r.exercises.length} exercícios</div>
                </div>
                <div class="routine-actions">
                    <button class="btn-secondary btn-sm" onclick="App.startWorkoutFromRoutine('${r.id}')">Iniciar</button>
                    <button class="icon-btn danger" onclick="App.deleteRoutine('${r.id}')">🗑</button>
                </div>
            </div>`).join('');
    },

    startQuickWorkout(discipline) {
        const name = discipline === 'bodybuilding' ? 'Treino Livre' : discipline;
        this.createWorkoutSession({ name, discipline, routineId: null });
        // navegar para a aba treino
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-screen="train"]').classList.add('active');
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-train').classList.add('active');
    },

    startWorkoutFromRoutine(routineId) {
        const routine = State.routines.find(r => r.id === routineId);
        if (!routine) return;
        this.createWorkoutSession({ name: routine.name, discipline: 'bodybuilding', routineId });
        // pré-popular exercícios
        routine.exercises.forEach(ex => {
            const exercise = EXERCISES.find(e => e.id === ex.exerciseId) || ex;
            const localEx = {
                localId: uid(),
                exercise,
                sets: Array.from({ length: ex.sets || 3 }, (_, i) => ({
                    localId: uid(), set_number: i + 1, set_type: 'normal',
                    reps: '', weight_kg: '', completed: false,
                }))
            };
            State.activeWorkout.exercises.push(localEx);
        });
        Store.set(Store.keys.active, State.activeWorkout);
        this.renderActiveExercises();
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('[data-screen="train"]').classList.add('active');
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('screen-train').classList.add('active');
    },

    createWorkoutSession({ name, discipline, routineId }) {
        State.activeWorkout = {
            id: uid(), name, discipline,
            routineId: routineId || null,
            startedAt: today(),
            exercises: [], notes: '',
        };
        Store.set(Store.keys.active, State.activeWorkout);
        document.getElementById('trainIdle').style.display = 'none';
        document.getElementById('trainActive').style.display = 'block';
        document.getElementById('activeSessionName').textContent = name;
        this.renderActiveExercises();
        this.startElapsedTimer();
    },

    /* ── Active workout ───────────────────────────── */
    renderActiveExercises() {
        const el = document.getElementById('activeExercises');
        if (!State.activeWorkout?.exercises.length) {
            el.innerHTML = '<p class="empty-state" style="padding:16px 0">Adicione exercícios ao treino.</p>';
            return;
        }
        el.innerHTML = State.activeWorkout.exercises.map(ex => this.exerciseBlockHTML(ex)).join('');
        // Bind inputs
        el.querySelectorAll('.set-input').forEach(input => {
            input.addEventListener('input', e => {
                const { exid, setid, field } = e.target.dataset;
                this.updateSet(exid, setid, { [field]: e.target.value });
            });
        });
    },

    exerciseBlockHTML(ex) {
        const records = Store.get(Store.keys.records, {});
        const exRecord = records[ex.exercise.id];

        const rows = ex.sets.map((s, i) => {
            const prevBest = exRecord?.best ? `${exRecord.best.weight} × ${exRecord.best.reps}` : '—';
            const isPR = s.completed && exRecord?.best &&
                Number(s.weight_kg) > exRecord.best.weight;
            return `<tr class="set-row">
                <td><div class="set-num ${s.completed ? 'done' : ''} ${isPR ? 'pr' : ''}">${s.set_number}</div></td>
                <td style="font-size:0.6875rem;color:var(--txt2);text-align:left;padding-left:8px">${prevBest}</td>
                <td><input class="set-input" type="number" inputmode="decimal"
                    data-exid="${ex.localId}" data-setid="${s.localId}" data-field="weight_kg"
                    value="${s.weight_kg}" placeholder="kg"></td>
                <td><input class="set-input" type="number" inputmode="numeric"
                    data-exid="${ex.localId}" data-setid="${s.localId}" data-field="reps"
                    value="${s.reps}" placeholder="reps"></td>
                <td><button class="set-check-btn ${s.completed ? 'done' : ''}"
                    onclick="App.completeSet('${ex.localId}','${s.localId}')">✓</button></td>
                <td><button class="set-del-btn" onclick="App.removeSet('${ex.localId}','${s.localId}')">×</button></td>
            </tr>`;
        }).join('');

        return `<div class="exercise-block">
            <div class="exercise-block-header">
                <span class="exercise-block-name">${ex.exercise.icon || '💪'} ${ex.exercise.name}</span>
                <div class="exercise-block-actions">
                    <button class="icon-btn danger" onclick="App.removeExercise('${ex.localId}')">🗑</button>
                </div>
            </div>
            <table class="set-table">
                <thead><tr>
                    <th>#</th><th style="text-align:left;padding-left:8px">Anterior</th>
                    <th>${State.unit}</th><th>Reps</th><th>✓</th><th></th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table>
            <div class="add-set-row">
                <button class="btn-secondary btn-sm" onclick="App.addSet('${ex.localId}')">+ Série</button>
                <button class="btn-secondary btn-sm" onclick="App.addSet('${ex.localId}','warmup')">+ Aquec.</button>
                <button class="btn-secondary btn-sm" onclick="App.addSet('${ex.localId}','dropset')">+ Drop</button>
            </div>
        </div>`;
    },

    addSet(exLocalId, type = 'normal') {
        const ex = State.activeWorkout.exercises.find(e => e.localId === exLocalId);
        if (!ex) return;
        const last = ex.sets[ex.sets.length - 1];
        ex.sets.push({
            localId: uid(),
            set_number: ex.sets.length + 1,
            set_type: type,
            reps: last?.reps || '',
            weight_kg: last?.weight_kg || '',
            completed: false,
        });
        Store.set(Store.keys.active, State.activeWorkout);
        this.renderActiveExercises();
    },

    updateSet(exLocalId, setLocalId, patch) {
        const ex = State.activeWorkout?.exercises.find(e => e.localId === exLocalId);
        if (!ex) return;
        const set = ex.sets.find(s => s.localId === setLocalId);
        if (set) Object.assign(set, patch);
        Store.set(Store.keys.active, State.activeWorkout);
    },

    completeSet(exLocalId, setLocalId) {
        const ex = State.activeWorkout?.exercises.find(e => e.localId === exLocalId);
        if (!ex) return;
        const set = ex.sets.find(s => s.localId === setLocalId);
        if (!set) return;
        set.completed = !set.completed;
        Store.set(Store.keys.active, State.activeWorkout);
        this.renderActiveExercises();
    },

    removeSet(exLocalId, setLocalId) {
        const ex = State.activeWorkout?.exercises.find(e => e.localId === exLocalId);
        if (!ex) return;
        ex.sets = ex.sets.filter(s => s.localId !== setLocalId)
            .map((s, i) => ({ ...s, set_number: i + 1 }));
        Store.set(Store.keys.active, State.activeWorkout);
        this.renderActiveExercises();
    },

    removeExercise(exLocalId) {
        if (!State.activeWorkout) return;
        State.activeWorkout.exercises = State.activeWorkout.exercises
            .filter(e => e.localId !== exLocalId);
        Store.set(Store.keys.active, State.activeWorkout);
        this.renderActiveExercises();
    },

    /* ── Finish / Discard ─────────────────────────── */
    finishWorkout() {
        if (!State.activeWorkout) return;
        const workout = { ...State.activeWorkout, date: today() };

        // Detectar PRs
        const records = Store.get(Store.keys.records, {});
        const newPRs = [];
        workout.exercises.forEach(ex => {
            ex.sets.filter(s => s.completed && s.weight_kg && s.reps).forEach(s => {
                const w = Number(s.weight_kg), r = Number(s.reps);
                const e1rm = epley(w, r);
                if (!records[ex.exercise.id]) records[ex.exercise.id] = { best: null, history: [] };
                const rec = records[ex.exercise.id];
                if (!rec.best || w > rec.best.weight) {
                    if (rec.best) newPRs.push({ name: ex.exercise.name, weight: w, prev: rec.best.weight });
                    rec.best = { weight: w, reps: r, e1rm, date: today() };
                }
                rec.history.push({ weight: w, reps: r, e1rm, date: today() });
            });
        });
        Store.set(Store.keys.records, records);

        // Salvar workout
        const workouts = Store.get(Store.keys.workouts, []);
        workouts.unshift(workout);
        Store.set(Store.keys.workouts, workouts);

        // Limpar sessão ativa
        clearInterval(State._elapsedInterval);
        State.activeWorkout = null;
        Store.set(Store.keys.active, null);

        // Mostrar sumário
        this.showSummary(workout, newPRs);

        // Reset UI
        document.getElementById('trainIdle').style.display = 'block';
        document.getElementById('trainActive').style.display = 'none';
        this.renderHome();
        this.renderRecords();
    },

    discardWorkout() {
        if (!confirm('Descartar este treino?')) return;
        clearInterval(State._elapsedInterval);
        State.activeWorkout = null;
        Store.set(Store.keys.active, null);
        document.getElementById('trainIdle').style.display = 'block';
        document.getElementById('trainActive').style.display = 'none';
        this.toast('Treino descartado');
    },

    showSummary(workout, newPRs) {
        const totalSets = workout.exercises.reduce((a, ex) => a + ex.sets.filter(s => s.completed).length, 0);
        const volume = workout.exercises.reduce((acc, ex) =>
            acc + ex.sets.filter(s => s.completed).reduce((a, s) => a + (Number(s.weight_kg)||0) * (Number(s.reps)||0), 0)
        , 0);
        const dur = Math.round((new Date() - new Date(workout.startedAt)) / 60000);

        const prHTML = newPRs.length ? `
            <div class="summary-pr-list">
                <div style="font-size:0.75rem;font-weight:700;color:var(--lime);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.1em">🏆 Novos Records!</div>
                ${newPRs.map(p => `<div class="summary-pr-item">🏆 <strong>${p.name}</strong> — ${p.weight} ${State.unit} (antes: ${p.prev} ${State.unit})</div>`).join('')}
            </div>` : '';

        document.getElementById('summaryContent').innerHTML = `
            <div class="summary-stat"><span class="summary-label">Duração</span><span class="summary-val">${dur} min</span></div>
            <div class="summary-stat"><span class="summary-label">Exercícios</span><span class="summary-val">${workout.exercises.length}</span></div>
            <div class="summary-stat"><span class="summary-label">Séries completadas</span><span class="summary-val">${totalSets}</span></div>
            <div class="summary-stat"><span class="summary-label">Volume total</span><span class="summary-val">${Math.round(volume)} kg</span></div>
            ${prHTML}`;
        document.getElementById('modalSummary').style.display = 'flex';
    },

    /* ── Elapsed timer ────────────────────────────── */
    startElapsedTimer() {
        const start = State.activeWorkout?.startedAt ? new Date(State.activeWorkout.startedAt) : new Date();
        clearInterval(State._elapsedInterval);
        State._elapsedInterval = setInterval(() => {
            const s = Math.floor((Date.now() - start) / 1000);
            document.getElementById('sessionElapsed').textContent = formatTime(s);
        }, 1000);
    },

    /* ── Exercise picker ──────────────────────────── */
    showExercisePicker() {
        State._exercisePickerContext = 'workout';
        this.openExercisePicker();
    },
    addExerciseToRoutine() {
        State._exercisePickerContext = 'routine';
        this.openExercisePicker();
    },
    openExercisePicker() {
        document.getElementById('exerciseSearch').value = '';
        document.getElementById('exerciseDisciplineFilter').querySelectorAll('.pill')
            .forEach((p, i) => p.classList.toggle('active', i === 0));
        this.filterExercises('');
        document.getElementById('modalExercise').style.display = 'flex';
    },
    filterExercises(query) {
        const activePill = document.querySelector('#exerciseDisciplineFilter .pill.active');
        const disc = activePill?.dataset.val || 'all';
        const q = query.toLowerCase();
        const filtered = EXERCISES.filter(e =>
            (disc === 'all' || e.discipline === disc) &&
            (!q || e.name.toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q))
        );
        document.getElementById('exerciseList').innerHTML = filtered.length
            ? filtered.map(e => `<div class="exercise-item" onclick="App.selectExercise('${e.id}')">
                <span class="ex-icon">${e.icon}</span>
                <div class="ex-info">
                    <div class="ex-name">${e.name}</div>
                    <div class="ex-meta">${e.category} · <span class="ex-muscle">${e.muscle}</span></div>
                </div>
              </div>`).join('')
            : '<p class="empty-state">Nenhum exercício encontrado.</p>';

        // Discipline filter pills
        document.getElementById('exerciseDisciplineFilter').querySelectorAll('.pill').forEach(pill => {
            pill.onclick = () => {
                document.getElementById('exerciseDisciplineFilter').querySelectorAll('.pill')
                    .forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                this.filterExercises(document.getElementById('exerciseSearch').value);
            };
        });
    },
    selectExercise(id) {
        const exercise = EXERCISES.find(e => e.id === id);
        if (!exercise) return;
        this.closeModal('modalExercise');

        if (State._exercisePickerContext === 'workout') {
            const localEx = {
                localId: uid(), exercise,
                sets: [{ localId: uid(), set_number: 1, set_type: 'normal', reps: '', weight_kg: '', completed: false }]
            };
            State.activeWorkout.exercises.push(localEx);
            Store.set(Store.keys.active, State.activeWorkout);
            this.renderActiveExercises();
        } else {
            // adding to routine being created
            if (!State.routineBeingCreated) State.routineBeingCreated = [];
            const existing = State.routineBeingCreated.find(e => e.exerciseId === id);
            if (!existing) State.routineBeingCreated.push({ exerciseId: id, name: exercise.name, sets: 3 });
            this.renderRoutineExerciseList();
        }
    },

    /* ── Routines ─────────────────────────────────── */
    showCreateRoutine() {
        State.routineBeingCreated = [];
        document.getElementById('routineName').value = '';
        document.getElementById('routineExerciseList').innerHTML =
            '<p class="empty-state" style="font-size:0.8rem">Adicione exercícios à rotina.</p>';
        document.getElementById('modalRoutine').style.display = 'flex';
    },
    renderRoutineExerciseList() {
        const el = document.getElementById('routineExerciseList');
        if (!State.routineBeingCreated?.length) {
            el.innerHTML = '<p class="empty-state" style="font-size:0.8rem">Adicione exercícios à rotina.</p>';
            return;
        }
        el.innerHTML = State.routineBeingCreated.map((ex, i) => `
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                <span style="flex:1;font-size:0.875rem">${ex.name}</span>
                <input type="number" value="${ex.sets}" min="1" max="10"
                    style="width:52px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;color:var(--txt);padding:5px;text-align:center;font-family:'JetBrains Mono',monospace;font-size:0.875rem"
                    onchange="State.routineBeingCreated[${i}].sets=Number(this.value)">
                <span style="font-size:0.6875rem;color:var(--txt2)">séries</span>
                <button class="set-del-btn" onclick="App.removeFromRoutineCreation(${i})">×</button>
            </div>`).join('');
    },
    removeFromRoutineCreation(i) {
        State.routineBeingCreated.splice(i, 1);
        this.renderRoutineExerciseList();
    },
    saveRoutine() {
        const name = document.getElementById('routineName').value.trim();
        if (!name) { this.toast('Digite um nome para a rotina'); return; }
        if (!State.routineBeingCreated?.length) { this.toast('Adicione ao menos um exercício'); return; }
        const routine = { id: uid(), name, exercises: State.routineBeingCreated, createdAt: today() };
        State.routines.push(routine);
        Store.set(Store.keys.routines, State.routines);
        this.closeModal('modalRoutine');
        this.renderRoutineList();
        this.toast(`Rotina "${name}" salva!`);
    },
    deleteRoutine(id) {
        if (!confirm('Excluir esta rotina?')) return;
        State.routines = State.routines.filter(r => r.id !== id);
        Store.set(Store.keys.routines, State.routines);
        this.renderRoutineList();
    },

    /* ══════════════════════════════════════════════
       WOD / CROSSFIT
    ══════════════════════════════════════════════ */
    _wodType: 'amrap',
    _wodLevel: 'rx',
    _wodMovements: [],
    _wodTimerSecs: 0,
    _wodTimerRunning: false,
    _wodTimerStart: null,
    _wodTimerRemaining: 0,

    showWodBuilder() {
        document.getElementById('wodBuilder').style.display = 'block';
        document.getElementById('wodExecution').style.display = 'none';
        document.getElementById('wodResult').style.display = 'none';
    },

    addWodMovement() {
        document.getElementById('wodMovName').value = '';
        document.getElementById('wodMovReps').value = '';
        document.getElementById('wodMovWeight').value = '';
        document.getElementById('modalWodMovement').style.display = 'flex';
    },

    confirmWodMovement() {
        const name   = document.getElementById('wodMovName').value.trim();
        const reps   = parseInt(document.getElementById('wodMovReps').value) || null;
        const weight = parseFloat(document.getElementById('wodMovWeight').value) || null;
        if (!name) { this.toast('Digite o nome do movimento'); return; }
        this._wodMovements.push({ id: uid(), name, reps, weight });
        this.closeModal('modalWodMovement');
        this.renderWodMovements();
    },

    renderWodMovements() {
        const el = document.getElementById('wodMovements');
        const empty = document.getElementById('wodMovementsEmpty');
        if (!this._wodMovements.length) {
            if (empty) empty.style.display = 'block';
            el.innerHTML = '<p class="empty-state" id="wodMovementsEmpty">Adicione os movimentos do WOD.</p>';
            return;
        }
        if (empty) empty.style.display = 'none';
        el.innerHTML = this._wodMovements.map((m, i) => `
            <div class="wod-movement-row">
                <span style="font-size:0.875rem;color:var(--txt2);min-width:16px">${i + 1}</span>
                <div style="flex:1">
                    <span class="wod-mov-name">${m.name}</span>
                    ${m.reps ? `<span class="wod-mov-spec"> × ${m.reps} reps</span>` : ''}
                    ${m.weight ? `<span class="wod-mov-spec"> @ ${m.weight}kg</span>` : ''}
                </div>
                <button class="wod-mov-del" onclick="App.removeWodMovement(${i})">×</button>
            </div>`).join('');
    },

    removeWodMovement(i) {
        this._wodMovements.splice(i, 1);
        this.renderWodMovements();
    },

    startWod() {
        if (!this._wodMovements.length) { this.toast('Adicione movimentos ao WOD'); return; }
        const type    = document.querySelector('#wodTypeSelector .pill.active')?.dataset.val || 'amrap';
        const level   = document.querySelector('#wodLevelSelector .pill.active')?.dataset.val || 'rx';
        const timeCap = parseInt(document.getElementById('wodTimeCap').value) || 20;
        const rounds  = parseInt(document.getElementById('wodRounds').value) || null;
        const name    = document.getElementById('wodName').value.trim() || type.toUpperCase();

        this._wodType = type;
        this._wodLevel = level;
        this._wodTimerRemaining = timeCap * 60;
        this._wodTimerSecs = timeCap * 60;

        document.getElementById('wodBuilder').style.display = 'none';
        document.getElementById('wodExecution').style.display = 'block';
        document.getElementById('wodResult').style.display = 'none';
        document.getElementById('wodExecName').textContent = name;
        document.getElementById('wodExecType').textContent = type.toUpperCase().replace('_',' ');
        document.getElementById('wodTimerNum').textContent = formatTime(this._wodTimerRemaining);
        document.getElementById('wodTimerToggle').textContent = '▶ Iniciar';

        // Exec movements
        document.getElementById('wodExecMovements').innerHTML =
            this._wodMovements.map((m, i) => `
                <div class="wod-movement-row">
                    <div class="wod-mov-check" id="wcheck_${i}" onclick="App.toggleWodMovCheck(${i}, this)"></div>
                    <div style="flex:1">
                        <span class="wod-mov-name">${m.name}</span>
                        ${m.reps ? `<span class="wod-mov-spec"> × ${m.reps}</span>` : ''}
                        ${m.weight ? `<span class="wod-mov-spec"> @ ${m.weight}kg</span>` : ''}
                    </div>
                </div>`).join('');

        // Salvar estado do WOD
        Store.set(Store.keys.activeWod, { type, level, name, timeCap, rounds, movements: this._wodMovements, startedAt: today() });
    },

    toggleWodMovCheck(i, el) {
        el.classList.toggle('done');
        if (el.classList.contains('done')) el.textContent = '✓';
        else el.textContent = '';
    },

    toggleWodTimer() {
        const btn = document.getElementById('wodTimerToggle');
        if (!this._wodTimerRunning) {
            this._wodTimerRunning = true;
            this._wodTimerStart = Date.now() - ((this._wodTimerSecs - this._wodTimerRemaining) * 1000);
            btn.textContent = '⏸ Pausar';
            clearInterval(State._wodInterval);
            State._wodInterval = setInterval(() => {
                const elapsed = Math.floor((Date.now() - this._wodTimerStart) / 1000);
                this._wodTimerRemaining = Math.max(0, this._wodTimerSecs - elapsed);
                document.getElementById('wodTimerNum').textContent = formatTime(this._wodTimerRemaining);
                if (this._wodTimerRemaining === 0) {
                    clearInterval(State._wodInterval);
                    this._wodTimerRunning = false;
                    btn.textContent = 'Tempo!';
                    this.toast('⏰ Tempo esgotado!');
                }
            }, 250);
        } else {
            this._wodTimerRunning = false;
            clearInterval(State._wodInterval);
            btn.textContent = '▶ Continuar';
        }
    },

    resetWodTimer() {
        clearInterval(State._wodInterval);
        this._wodTimerRunning = false;
        this._wodTimerRemaining = this._wodTimerSecs;
        document.getElementById('wodTimerNum').textContent = formatTime(this._wodTimerSecs);
        document.getElementById('wodTimerToggle').textContent = '▶ Iniciar';
    },

    finishWod() {
        clearInterval(State._wodInterval);
        this._wodTimerRunning = false;
        document.getElementById('wodExecution').style.display = 'none';
        document.getElementById('wodResult').style.display = 'block';

        const type = this._wodType;
        let fieldsHTML = '';
        if (type === 'amrap') {
            fieldsHTML = `
                <div class="form-row">
                    <div class="form-group"><label>Rounds completos</label><input type="number" id="wrRounds" inputmode="numeric"></div>
                    <div class="form-group"><label>Reps adicionais</label><input type="number" id="wrReps" inputmode="numeric"></div>
                </div>`;
        } else if (type === 'for_time' || type === 'emom') {
            const elapsed = this._wodTimerSecs - this._wodTimerRemaining;
            fieldsHTML = `
                <div class="form-group"><label>Tempo de conclusão</label>
                    <input type="text" id="wrTime" value="${formatTime(elapsed)}" placeholder="MM:SS"></div>`;
        } else {
            fieldsHTML = `<div class="form-group"><label>Score / Resultado</label><input type="text" id="wrScore" placeholder="Ex: 5 rounds completos"></div>`;
        }
        document.getElementById('wodResultFields').innerHTML = fieldsHTML;
    },

    saveWodResult() {
        const activeWod = Store.get(Store.keys.activeWod, {});
        const notes = document.getElementById('wodResultNotes').value.trim();
        const type = this._wodType;

        let result = { notes, rx: this._wodLevel === 'rx' };
        if (type === 'amrap') {
            result.completedRounds = parseInt(document.getElementById('wrRounds')?.value) || 0;
            result.additionalReps  = parseInt(document.getElementById('wrReps')?.value) || 0;
            result.score = `${result.completedRounds}+${result.additionalReps}`;
        } else if (type === 'for_time' || type === 'emom') {
            const timeStr = document.getElementById('wrTime')?.value || '00:00';
            const [m, s] = timeStr.split(':').map(Number);
            result.completionTime = (m || 0) * 60 + (s || 0);
            result.score = timeStr;
        } else {
            result.score = document.getElementById('wrScore')?.value || '';
        }

        const entry = {
            id: uid(), name: activeWod.name || type.toUpperCase(),
            wodType: type, level: this._wodLevel,
            movements: this._wodMovements, result,
            completedAt: today(),
        };
        const history = Store.get(Store.keys.wodHistory, []);
        history.unshift(entry);
        Store.set(Store.keys.wodHistory, history);
        Store.set(Store.keys.activeWod, null);

        this._wodMovements = [];
        document.getElementById('wodResult').style.display = 'none';
        document.getElementById('wodBuilder').style.display = 'block';
        document.getElementById('wodMovements').innerHTML = '<p class="empty-state" id="wodMovementsEmpty">Adicione os movimentos do WOD.</p>';
        document.getElementById('wodName').value = '';

        this.renderWodHistory();
        this.renderHome();
        this.toast('WOD salvo! 🔥');
    },

    renderWodHistory() {
        const el = document.getElementById('wodHistory');
        const history = Store.get(Store.keys.wodHistory, []);
        if (!history.length) {
            el.innerHTML = '<p class="empty-state">Nenhum WOD registrado ainda.</p>';
            return;
        }
        el.innerHTML = history.slice(0, 10).map(w => `
            <div class="wod-history-card">
                <div class="wod-hist-header">
                    <div>
                        <div class="wod-hist-name">${w.name}</div>
                        <div class="wod-hist-meta">${w.movements?.length || 0} movimentos · ${w.level?.toUpperCase()}</div>
                    </div>
                    <div style="text-align:right">
                        <div class="wod-hist-score">${w.result?.score || '—'}</div>
                        <div class="wod-hist-date">${relDate(w.completedAt)}</div>
                    </div>
                </div>
            </div>`).join('');
    },

    /* ══════════════════════════════════════════════
       LPO
    ══════════════════════════════════════════════ */
    renderLpo() {
        this.renderLpoPRs();
        this.renderLpoAttempts();
        this.renderLpoHistory();
    },

    renderLpoPRs() {
        const records = Store.get(Store.keys.records, {});
        const movements = [
            { key: 'lpo_01', name: 'Arranco' },
            { key: 'lpo_14', name: 'C&J' },
            { key: 'lpo_06', name: 'Clean' },
            { key: 'lpo_11', name: 'Jerk' },
        ];
        document.getElementById('lpoPrGrid').innerHTML = movements.map(m => {
            const rec = records[m.key];
            return `<div class="lpo-pr-card ${rec ? 'has-pr' : ''}">
                <div class="lpo-pr-move">${m.name}</div>
                ${rec
                    ? `<div class="lpo-pr-weight">${rec.best.weight}<span class="lpo-pr-unit"> kg</span></div>
                       <div style="font-size:0.6875rem;color:var(--txt2)">${relDate(rec.best.date)}</div>`
                    : `<div class="lpo-pr-empty">— sem PR</div>`}
            </div>`;
        }).join('');
    },

    addLpoAttempt() {
        document.getElementById('lpoSessionCard').scrollIntoView({ behavior: 'smooth' });
    },

    logLpoAttempt(success) {
        const movement = document.getElementById('lpoMovementSelect').value;
        const weight   = parseFloat(document.getElementById('lpoWeight').value);
        const rpe      = parseInt(document.getElementById('lpoRpe').value) || null;
        const notes    = document.getElementById('lpoNotes').value.trim();

        if (!weight || weight <= 0) { this.toast('Digite o peso'); return; }

        const attempt = {
            id: uid(), movement,
            movementName: LPO_MOVEMENT_NAMES[movement] || movement,
            weight, success, rpe, notes,
            recordedAt: today(),
        };
        State.lpoSession.push(attempt);

        // PR detection
        const records = Store.get(Store.keys.records, {});
        const exId = 'lpo_' + (movement === 'snatch' ? '01' :
                                movement === 'clean_and_jerk' ? '14' :
                                movement === 'clean' ? '06' : '11');
        if (success) {
            if (!records[exId]) records[exId] = { best: null, history: [] };
            if (!records[exId].best || weight > records[exId].best.weight) {
                if (records[exId].best) this.toast(`🏆 Novo PR! ${attempt.movementName}: ${weight}kg`);
                records[exId].best = { weight, reps: 1, e1rm: weight, date: today() };
            }
            records[exId].history.push({ weight, reps: 1, e1rm: weight, date: today() });
            Store.set(Store.keys.records, records);
            this.renderLpoPRs();
            this.renderRecords();
        }

        // Limpar inputs
        document.getElementById('lpoWeight').value = '';
        document.getElementById('lpoRpe').value = '';
        document.getElementById('lpoNotes').value = '';

        document.getElementById('saveLpoSessionBtn').style.display = 'inline-flex';
        this.renderLpoAttempts();
        this.toast(success ? `✓ ${weight}kg — Sucesso!` : `✗ ${weight}kg — Falha registrada`);
    },

    renderLpoAttempts() {
        const el = document.getElementById('lpoSessionAttempts');
        if (!State.lpoSession.length) {
            el.innerHTML = '<p class="empty-state">Nenhuma tentativa ainda. Registre acima.</p>';
            return;
        }
        el.innerHTML = State.lpoSession.map((a, i) => `
            <div class="attempt-row">
                <div class="attempt-num">${i + 1}</div>
                <div class="attempt-move">
                    <strong>${a.movementName}</strong>
                    <small>${a.rpe ? `RPE ${a.rpe}` : ''}${a.notes ? ' · ' + a.notes : ''}</small>
                </div>
                <div class="attempt-weight">${a.weight}<span>${State.unit}</span></div>
                <div class="attempt-status ${a.success ? 'attempt-ok' : 'attempt-fail'}">${a.success ? '✓' : '✗'}</div>
                <button class="attempt-del" onclick="App.removeLpoAttempt(${i})">×</button>
            </div>`).join('');
    },

    removeLpoAttempt(i) {
        State.lpoSession.splice(i, 1);
        this.renderLpoAttempts();
        if (!State.lpoSession.length)
            document.getElementById('saveLpoSessionBtn').style.display = 'none';
    },

    saveLpoSession() {
        if (!State.lpoSession.length) return;
        const session = {
            id: uid(),
            attempts: [...State.lpoSession],
            date: today(),
        };
        const sessions = Store.get(Store.keys.lpoSessions, []);
        sessions.unshift(session);
        Store.set(Store.keys.lpoSessions, sessions);
        State.lpoSession = [];
        document.getElementById('saveLpoSessionBtn').style.display = 'none';
        this.renderLpoAttempts();
        this.renderLpoHistory();
        this.renderHome();
        this.toast('Sessão LPO salva! 🏅');
    },

    calcLpoPct() {
        const orm = parseFloat(document.getElementById('pct1rm').value);
        if (!orm || orm <= 0) { this.toast('Digite o 1RM'); return; }
        const pcts = trainingPercentages(orm);
        const grid = document.getElementById('lpoPctResult');
        grid.style.display = 'grid';
        grid.innerHTML = `
            <div class="pct-item" style="grid-column:span 4;background:var(--violet-bg);border:1px solid rgba(167,139,250,0.2)">
                <span class="pct-pct">1RM</span>
                <span class="pct-val" style="font-size:1.5rem;color:var(--violet)">${orm} ${State.unit}</span>
            </div>
            ${pcts.map(p => `<div class="pct-item">
                <span class="pct-pct">${p.pct}%</span>
                <span class="pct-val">${p.weight}</span>
            </div>`).join('')}`;
    },

    renderLpoHistory() {
        const el = document.getElementById('lpoHistory');
        const sessions = Store.get(Store.keys.lpoSessions, []);
        if (!sessions.length) {
            el.innerHTML = '<p class="empty-state">Nenhuma sessão LPO registrada ainda.</p>';
            return;
        }
        el.innerHTML = sessions.slice(0, 8).map(s => `
            <div class="lpo-hist-card">
                <div class="lpo-hist-header">
                    <div class="lpo-hist-title">🏅 Sessão LPO — ${s.attempts.length} tentativas</div>
                    <div class="lpo-hist-date">${relDate(s.date)}</div>
                </div>
                <div class="lpo-hist-attempts">
                    ${s.attempts.map(a => `
                        <span class="lpo-hist-attempt-pill ${a.success ? 'ok' : 'fail'}">
                            ${a.movementName} ${a.weight}kg ${a.success ? '✓' : '✗'}
                        </span>`).join('')}
                </div>
            </div>`).join('');
    },

    /* ══════════════════════════════════════════════
       RECORDS / PROGRESSO
    ══════════════════════════════════════════════ */
    renderRecords() {
        // Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderRecordsList(btn.dataset.tab);
            };
        });
        this.renderRecordsList('all');
        this.renderFullHistory();
    },

    renderRecordsList(filter) {
        const records = Store.get(Store.keys.records, {});
        const el = document.getElementById('recordsList');

        const entries = Object.entries(records)
            .filter(([id]) => {
                if (filter === 'all') return true;
                if (filter === 'bb')  return id.startsWith('bb_');
                if (filter === 'lpo') return id.startsWith('lpo_');
                return false;
            })
            .sort((a, b) => (b[1].best?.date || 0) > (a[1].best?.date || 0) ? 1 : -1);

        if (!entries.length) {
            el.innerHTML = '<p class="empty-state">Nenhum record ainda. Complete treinos para registrar PRs!</p>';
            return;
        }

        el.innerHTML = entries.map(([id, rec]) => {
            if (!rec.best) return '';
            const isLpo = id.startsWith('lpo_');
            const ex = EXERCISES.find(e => e.id === id);
            const name = ex?.name || id;
            return `<div class="record-card">
                <div class="record-info">
                    <div class="record-name">${ex?.icon || '💪'} ${name}</div>
                    <div class="record-meta">${relDate(rec.best.date)} · ${rec.history?.length || 1}× registrado</div>
                </div>
                <div class="record-value ${isLpo ? 'lpo-val' : ''}">
                    ${rec.best.weight}<span style="font-size:0.875rem;font-weight:400;color:var(--txt2)"> ${State.unit}</span>
                </div>
            </div>`;
        }).filter(Boolean).join('') || '<p class="empty-state">Nenhum record nesta categoria.</p>';
    },

    renderFullHistory() {
        const workouts   = Store.get(Store.keys.workouts, []);
        const lpo        = Store.get(Store.keys.lpoSessions, []);
        const wod        = Store.get(Store.keys.wodHistory, []);
        const all = [
            ...workouts.map(w => ({ ...w, _type: 'bb' })),
            ...lpo.map(w => ({ ...w, _type: 'lpo', date: w.date })),
            ...wod.map(w => ({ ...w, _type: 'wod', date: w.completedAt })),
        ].sort((a, b) => new Date(b.date || b.startedAt) - new Date(a.date || a.startedAt));

        const el = document.getElementById('fullHistory');
        if (!all.length) {
            el.innerHTML = '<p class="empty-state">Nenhum treino registrado.</p>';
            return;
        }
        el.innerHTML = all.slice(0, 20).map(w => this.historyCardHTML(w)).join('');
    },

    /* ══════════════════════════════════════════════
       PILL SELECTORS
    ══════════════════════════════════════════════ */
    initPillSelectors() {
        document.querySelectorAll('.pill-selector').forEach(container => {
            container.querySelectorAll('.pill').forEach(pill => {
                pill.addEventListener('click', () => {
                    container.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                });
            });
        });

        // WOD type changes timing fields
        document.querySelectorAll('#wodTypeSelector .pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const type = pill.dataset.val;
                const needsRounds = ['emom', 'tabata'].includes(type);
                document.getElementById('wodCapLabel').textContent =
                    type === 'for_time' ? 'Time cap (min)' :
                    type === 'emom' ? 'Duração (min)' :
                    type === 'tabata' ? 'Rounds' : 'Tempo (min)';
                document.getElementById('wodRoundsGroup').style.display = needsRounds ? 'block' : 'none';
            });
        });
    },

    /* ══════════════════════════════════════════════
       UTILS
    ══════════════════════════════════════════════ */
    closeModal(id) {
        document.getElementById(id).style.display = 'none';
    },

    toast(msg) {
        const el = document.getElementById('toast');
        el.textContent = msg;
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 2200);
    },
};

/* ══════════════════════════════════════════════════
   BOOT
══════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
    App.init();
    App.initPillSelectors();

    // Unit toggle
    document.getElementById('unitToggle').addEventListener('click', () => App.toggleUnit());

    // WOD builder: show by default
    document.getElementById('wodBuilder').style.display = 'block';
    document.getElementById('wodExecution').style.display = 'none';
    document.getElementById('wodResult').style.display = 'none';

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', e => {
            if (e.target === overlay) overlay.style.display = 'none';
        });
    });

    // Exercise discipline filter setup
    document.getElementById('exerciseDisciplineFilter').querySelectorAll('.pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.getElementById('exerciseDisciplineFilter').querySelectorAll('.pill')
                .forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            App.filterExercises(document.getElementById('exerciseSearch').value);
        });
    });
});
