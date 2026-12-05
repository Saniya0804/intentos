import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { useApp } from './store';

function downloadCsv(csv, filename) {
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function useIntentRunner() {
  const navigate = useNavigate();
  const { setFilters, addStep, updateStep, clearTimeline, bump } = useApp();   // <-- bump added

  function applyUi(ui, result) {
    if (!ui) return;
    if (ui.type === 'SET_FILTERS') {
      navigate('/transactions');
      setFilters(ui.filters);
    }
    if (ui.type === 'NAVIGATE') navigate(ui.to);
    if (ui.type === 'DOWNLOAD_CSV') downloadCsv(result.csv, 'transactions-export.csv');
  }

  return async function run(goal) {
    clearTimeline();

    let plan;
    try {
      plan = await api('/intent/plan', { method: 'POST', body: { goal } });
    } catch (e) {
      return { error: e.message };
    }
    if (plan.clarification) return { clarification: plan.clarification };

    plan.steps.forEach((s) =>
      addStep({ action: s.action, params: s.params, state: 'pending', message: '' })
    );

    for (let i = 0; i < plan.steps.length; i++) {
      const s = plan.steps[i];
      updateStep(i, { state: 'running' });
      await wait(500);

      let res;
      try {
        res = await api('/intent/step', {
          method: 'POST',
          body: { runId: plan.runId, goal, action: s.action, params: s.params },
        });
      } catch (e) {
        updateStep(i, { state: 'FAILED', message: e.message });
        return { stopped: true, reason: e.message };
      }

      updateStep(i, { state: res.status, message: res.message });
      if (res.status !== 'SUCCESS') return { stopped: true, reason: res.message };

      applyUi(res.ui, res.result);
      bump();                                                                  // <-- added
      await wait(500);
    }
    return { done: true };
  };
}