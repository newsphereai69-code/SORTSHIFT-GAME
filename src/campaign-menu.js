import { campaign } from './campaign';
import { purchase, workshop } from './progression';

const $ = selector => document.querySelector(selector);

export function setupCampaignMenu(save, onOpenLevel, onShow, onSave) {
  const dialog = $('#campaign-dialog');
  let tab = 'campaign';

  function render() {
    const list = $('#campaign-list');
    const workshopTab = tab === 'workshop';
    list.hidden = workshopTab;
    $('#workshop-panel').hidden = !workshopTab;
    $('#campaign-tab').setAttribute('aria-pressed', String(!workshopTab));
    $('#workshop-tab').setAttribute('aria-pressed', String(workshopTab));
    $('#wallet').textContent = save.bucks + ' Factory Bucks';
    list.innerHTML = campaign.map((level, index) => {
      const locked = index >= save.unlocked;
      const record = save.records[level.id];
      const stars = record ? '★'.repeat(record.stars) + '☆'.repeat(3-record.stars) : '☆☆☆';
      return `<button type="button" class="campaign-card" data-level="${index}" ${locked ? 'disabled' : ''}>
        <span class="roster-index">${String(index+1).padStart(2,'0')}</span>
        <span class="roster-name">${level.name}</span>
        <span class="roster-state">${locked ? 'Locked' : record ? 'Replay' : 'Ready'}</span>
        <span class="roster-goal">${level.challenge.label}</span>
        <span class="roster-stars" aria-label="${record?.stars ?? 0} stars">${stars}</span>
        <span class="roster-best">${record ? 'Best ' + record.time.toFixed(2) + ' s · Score ' + record.score : 'No result yet'}</span>
      </button>`;
    }).join('');
    $('#workshop-list').innerHTML = Object.entries(workshop).map(([key, upgrade]) =>
      `<article class="workshop-card"><div><h3>${upgrade.name}</h3><p>${upgrade.effect}</p></div>
        <button data-upgrade="${key}" ${save.upgrades[key] || save.bucks < upgrade.cost ? 'disabled' : ''}>
          ${save.upgrades[key] ? 'Installed' : upgrade.cost + ' Bucks'}</button></article>`
    ).join('');
  }

  $('#campaign-open').onclick = () => {
    onShow();
    tab = 'campaign';
    render();
    dialog.showModal();
  };
  $('#campaign-close').onclick = () => dialog.close();
  $('#campaign-tab').onclick = () => { tab = 'campaign'; render(); $('#campaign-tab').focus(); };
  $('#workshop-tab').onclick = () => { tab = 'workshop'; render(); $('#workshop-tab').focus(); };
  $('#campaign-list').onclick = event => {
    const button = event.target.closest('button[data-level]');
    if (!button || button.disabled) return;
    if (onOpenLevel(Number(button.dataset.level))) dialog.close();
  };
  $('#workshop-list').onclick = event => {
    const button = event.target.closest('button[data-upgrade]');
    if (!button || !purchase(save, button.dataset.upgrade)) return;
    onSave();
    render();
    $('#workshop-tab').focus();
  };
}
