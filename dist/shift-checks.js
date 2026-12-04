const storageKey = 'wfd-shift-checks-v1';
export const shiftChecksTitle = 'Check After the Check';

const sections = [
  {
    id: 'start',
    title: 'Start of shift',
    timing: 'Complete after the regular ambulance check.',
    color: 'blue',
    items: [
      ['regulator', 'High-pressure regulator in place on the main ambulance'],
      ['electrodes', 'Monitor electrodes present'],
      ['pads', 'Monitor pads present'],
      ['etco2', 'Monitor ETCO₂ supplies present'],
      ['radio', 'Personal radio present with batteries'],
      ['vein-finder', 'Vein finder present'],
      ['shears', 'Personal shears present'],
      ['gloves', 'Medium gloves stocked'],
      ['serious-call', 'Full recheck and seal pop completed', 'If there was a serious call'],
    ],
  },
  {
    id: 'end',
    title: 'End of shift',
    timing: 'Complete from your parked car before driving away. Go back and finish anything you missed.',
    color: 'teal',
    items: [
      ['belongings', 'All personal belongings in their proper places'],
      ['gear', 'Gear put away'],
      ['oxygen', 'Main ambulance O₂ tank off'],
      ['restock', 'Supplies used during the shift restocked'],
      ['seals', 'All required seals completed'],
      ['reports', 'All reports finished'],
    ],
  },
];

let checked = {};
try {
  checked = JSON.parse(sessionStorage.getItem(storageKey)) ?? {};
} catch {}

function save() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(checked));
  } catch {}
}

function sectionMarkup({ id, title, timing, color, items }, icon) {
  return `<form class="check-section priority-section shift-check" data-shift-check="${id}"
    data-priority="${color}" aria-labelledby="shift-${id}-title" aria-describedby="shift-${id}-timing">
    <h2 id="shift-${id}-title">${title}</h2>
    <p class="shift-check-timing" id="shift-${id}-timing">${timing}</p>
    ${items.map(([item, label, condition]) => {
      const key = `${id}-${item}`;
      return `<div class="check-row ${checked[key] ? 'checked' : ''}">
        <label class="check-control">
          <input type="checkbox" name="${key}" ${checked[key] ? 'checked' : ''}>
          <span class="custom-check">${icon('check')}</span>
          <span class="check-copy">${condition ? `<small class="shift-check-condition">${condition}</small>` : ''}<span>${label}</span></span>
        </label>
      </div>`;
    }).join('')}
    <div class="shift-check-actions">
      <button type="reset" class="button small" aria-label="Reset ${title.toLowerCase()} checklist">Reset checklist</button>
    </div>
  </form>`;
}

export function shiftChecksPage(icon) {
  return `<button class="back" data-page="home">← Overview</button>
    <div class="page-heading"><h1>${shiftChecksTitle}</h1></div>
    <div class="shift-check-grid">${sections.map(section => sectionMarkup(section, icon)).join('')}</div>`;
}

export function bindShiftChecks() {
  document.addEventListener('change', event => {
    const input = event.target;
    if (!input.matches('[data-shift-check] input[type="checkbox"]')) return;
    if (input.checked) checked[input.name] = true;
    else delete checked[input.name];
    input.closest('.check-row').classList.toggle('checked', input.checked);
    save();
  });

  document.addEventListener('reset', event => {
    const form = event.target;
    if (!form.matches('[data-shift-check]')) return;
    event.preventDefault();
    for (const input of form.querySelectorAll('input[type="checkbox"]')) {
      delete checked[input.name];
      input.checked = false;
      input.closest('.check-row').classList.remove('checked');
    }
    save();
  });
}
