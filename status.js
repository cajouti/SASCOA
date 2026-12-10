// CONFIGURAÇÃO DA API SASCOA (Nuvem Render)
const API_BASE_URL = 'https://sascoa-api.onrender.com';

// Estado atual do veículo carregado do MongoDB Atlas
let currentRecord = null;

// Converte o documento vindo do MongoDB Atlas (main.py) para o formato visual da Tela 2
function mapApiToStatusRecord(doc) {
  if (!doc) return null;

  const prop = doc.proprietário || doc.proprietario || {};
  const veic = doc.veículo || doc.veiculo || {};
  const pecas = doc.pecas || {};
  const historico = Array.isArray(doc.histórico_manutencoes) ? doc.histórico_manutencoes : [];

  const statusReal = doc.status_real || 'Em Análise';
  const statusLower = statusReal.toLowerCase();

  // Mapeia o status do banco para o passo da barra de progresso (1 a 4)
  let stepIndex = 2;
  if (statusLower.includes('análise') || statusLower.includes('recep')) stepIndex = 1;
  else if (statusLower.includes('peça') || statusLower.includes('aguardando')) stepIndex = 3;
  else if (statusLower.includes('pronto') || statusLower.includes('conclu') || statusLower.includes('retirada')) stepIndex = 4;

  // Converte o histórico do MongoDB para a timeline visual (do mais recente para o mais antigo)
  const timeline = [...historico].reverse().map(item => {
    let dataFormatada = item.data || 'Recente';
    try {
      if (item.data && item.data.includes('T')) {
        const d = new Date(item.data);
        dataFormatada = d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      }
    } catch (e) {}

    return {
      title: item.etapa || 'Atualização de Status',
      time: dataFormatada,
      desc: item.observação || item.observacao || 'Registro atualizado no sistema.'
    };
  });

    // Valores financeiros (usa valor_total do banco e estima divisão se não houver campos separados)
  const valorTotal = Number(doc.valor_total) || 0;
  const partsCost = Number(pecas.valor_pecas) || 0;
  const laborCost = partsCost > 0 ? Math.max(0, valorTotal - partsCost) : valorTotal;

  let updatedAtFormatted = doc.última_atualização || doc.ultima_atualizacao || 'Recentemente';
  try {
    if (updatedAtFormatted.includes('T')) {
      updatedAtFormatted = new Date(updatedAtFormatted).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    }
  } catch (e) {}

  return {
    plate: (doc.placa || '---').toUpperCase(),
    osNumber: doc.os || doc.placa || 'S/N',
    model: `${veic.marca || ''} ${veic.modelo || ''}`.trim() || 'Veículo Cadastrado',
    year: veic.ano ? `Ano ${veic.ano}${veic.cor ? ` • ${veic.cor}` : ''}` : '',
    clientName: `${prop.nome || ''} ${prop.sobrenome || ''}`.trim() || 'Cliente Confidencial',
    maskedCpf: prop.cpf || '***.***.***-**',
    maskedDob: prop.data_nascimento || '**/**/****',
    status: statusReal,
    stepIndex: stepIndex,
    updatedAt: updatedAtFormatted,
    symptoms: doc.descrição_resumida || doc.descricao_resumida || 'Aguardando parecer técnico detalhado.',
    partsRequired: pecas.item_faltante || (pecas.em_falta ? 'Peças solicitadas pela oficina' : 'Nenhuma peça pendente no momento'),
    partsCost: partsCost,
    laborCost: laborCost,
    totalFromApi: valorTotal,
    partsDecision: pecas.preferência_compra || pecas.preferencia_compra || null,
    eta: statusIndexToEta(stepIndex),
    timeline: timeline
  };
}

function statusIndexToEta(step) {
  if (step === 4) return 'Disponível para retirada imediata';
  if (step === 3) return '24 a 48 horas (aguardando definição/entrega de peças)';
  return 'Em andamento na bancada técnica';
}

// Busca os dados reais do veículo no Render / MongoDB Atlas
async function fetchVehicleDetails(plate) {
  const clean = (plate || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/veiculos/${encodeURIComponent(clean)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
    const doc = await response.json();
    return mapApiToStatusRecord(doc);
  } catch (err) {
    console.error('Erro ao buscar veículo na API SASCOA:', err);
    return null;
  }
}

// Helper: Toast Message
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `p-3 rounded-lg text-label-sm font-label-sm shadow-md flex items-center gap-2 pointer-events-auto transition-all duration-300 transform translate-y-2 opacity-0 ${
    type === 'success' ? 'bg-primary text-on-primary' : 'bg-tertiary text-on-tertiary'
  }`;

  const iconName = type === 'success' ? 'check_circle' : 'info';
  toast.innerHTML = `<span class="material-symbols-outlined text-[18px]">${iconName}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  }, 20);

  setTimeout(() => {
    toast.classList.add('opacity-0', '-translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Format BRL Currency
function formatMoney(value) {
  return (Number(value) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Render Data into DOM
function renderRecord(data) {
  if (!data) return;
  currentRecord = data;

  document.getElementById('plate-display').innerText = data.plate;
  document.getElementById('os-badge').innerText = `O.S. #${data.osNumber}`;
  document.getElementById('vehicle-year').innerText = data.year;
  document.getElementById('vehicle-title').innerText = data.model;
  document.getElementById('vehicle-client-name').innerHTML = `<span class="material-symbols-outlined text-[16px]">person</span> Cliente: <strong class="text-on-surface">${data.clientName}</strong>`;

  // LGPD Protected Info (já vem mascarado do main.py)
  document.getElementById('lgpd-cpf').innerText = data.maskedCpf;
  document.getElementById('lgpd-dob').innerText = data.maskedDob;
  document.getElementById('last-update-time').innerText = `Atualizado em ${data.updatedAt}`;
  document.getElementById('entry-symptoms').innerText = `"${data.symptoms}"`;
  document.getElementById('eta-text').innerText = data.eta;

  // Status Pill
  const statusPill = document.getElementById('status-pill');
  const statusText = document.getElementById('status-pill-text');
  statusText.innerText = data.status;

  if (data.stepIndex === 4) {
    statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-primary text-on-primary flex items-center gap-1.5 shadow-sm';
  } else if (data.stepIndex === 3) {
    statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-tertiary-fixed text-on-tertiary-fixed flex items-center gap-1.5 shadow-sm';
  } else {
    statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-secondary-fixed text-on-secondary-fixed flex items-center gap-1.5 shadow-sm';
  }

  updateStepperDisplay(data.stepIndex);

  document.getElementById('part-item-title').innerText = data.partsRequired;
  document.getElementById('part-item-price').innerText = formatMoney(data.partsCost);

  updateDecisionButtonsDisplay(data.partsDecision);
  updateFinancialSummary(data);
  renderTimeline(data.timeline || []);
}

// Stepper Visuals
function updateStepperDisplay(activeStep) {
  for (let i = 1; i <= 4; i++) {
    const node = document.getElementById(`step-node-${i}`);
    const iconContainer = document.getElementById(`step-icon-${i}`);
    const timeLabel = document.getElementById(`step-time-${i}`);
    if (!node || !iconContainer) continue;

    if (i < activeStep) {
      node.classList.remove('opacity-50');
      iconContainer.className = 'w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md';
      iconContainer.innerHTML = '<span class="material-symbols-outlined text-[24px]">check</span>';
    } else if (i === activeStep) {
      node.classList.remove('opacity-50');
      if (activeStep === 3) {
        iconContainer.className = 'w-12 h-12 rounded-full bg-tertiary text-on-tertiary ring-4 ring-tertiary-fixed flex items-center justify-center shadow-md';
        iconContainer.innerHTML = '<span class="material-symbols-outlined text-[24px] animate-pulse">pending</span>';
      } else {
        iconContainer.className = 'w-12 h-12 rounded-full bg-primary text-on-primary ring-4 ring-primary-fixed flex items-center justify-center shadow-md';
      }
      if (timeLabel) timeLabel.innerText = 'Etapa Ativa';
    } else {
      node.classList.add('opacity-50');
      iconContainer.className = 'w-12 h-12 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center';
      if (timeLabel) timeLabel.innerText = 'Pendente';
    }
  }
}

// Update Decision UI State (RF06)
function updateDecisionButtonsDisplay(decision) {
  const badge = document.getElementById('parts-choice-badge');
  const btnWorkshop = document.getElementById('btn-choice-workshop');
  const btnClient = document.getElementById('btn-choice-client');
  const checkWorkshop = document.getElementById('check-workshop');
  const checkClient = document.getElementById('check-client');

  checkWorkshop.classList.add('hidden');
  checkClient.classList.add('hidden');
  btnWorkshop.classList.remove('ring-2', 'ring-primary', 'bg-primary-fixed/30');
  btnClient.classList.remove('ring-2', 'ring-primary', 'bg-primary-fixed/30');

    if (decision === 'workshop') {
    checkWorkshop.classList.remove('hidden');
    btnWorkshop.classList.add('ring-2', 'ring-primary', 'bg-primary-fixed/30');
    badge.className = 'self-start md:self-auto px-3 py-1.5 rounded-lg bg-primary-fixed text-on-primary-fixed text-label-sm font-label-sm font-bold flex items-center gap-2';
    badge.innerHTML = '<span class="material-symbols-outlined text-[18px]">verified</span><span>Oficina Autorizada a Comprar</span>';
  } else if (decision === 'client') {
    checkClient.classList.remove('hidden');
    btnClient.classList.add('ring-2', 'ring-primary', 'bg-primary-fixed/30');
    badge.className = 'self-start md:self-auto px-3 py-1.5 rounded-lg bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm font-bold flex items-center gap-2';
    badge.innerHTML = '<span class="material-symbols-outlined text-[18px]">person_check</span><span>Cliente Comprará as Peças</span>';
  } else {
    badge.className = 'self-start md:self-auto px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-label-sm font-label-sm flex items-center gap-2';
    badge.innerHTML = '<span class="material-symbols-outlined text-[18px] text-tertiary">help</span><span>Aguardando sua definição</span>';
  }

}
// Financial Calculation based on decision
function updateFinancialSummary(data) {
const labor = Number(data.laborCost) || 0;
const partsUnit = Number(data.partsCost) || 0;
const partsIncluded = data.partsDecision === 'workshop' ? partsUnit : 0;
const total = data.totalFromApi > 0 && partsUnit === 0 ? data.totalFromApi : (labor + partsIncluded);
document.getElementById('price-labor').innerText = formatMoney(labor);
document.getElementById('price-parts').innerText = formatMoney(partsIncluded);
document.getElementById('price-total').innerText = formatMoney(total);
}
// Render Timeline Items
function renderTimeline(events) {
  const container = document.getElementById('timeline-events-container');
  if (!container) return;

  if (!events.length) {
    container.innerHTML = '<p class="text-label-sm text-on-surface-variant">Nenhuma movimentação registrada ainda.</p>';
    return;
  }

  container.innerHTML = events.map((item, idx) => `
    <div class="relative flex items-start gap-3 pb-4">
      <div class="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full ${idx === 0 ? 'bg-primary ring-4 ring-primary-fixed' : 'bg-secondary ring-4 ring-secondary-fixed'} shrink-0"></div>
      <div class="flex flex-col">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-label-sm font-label-sm font-bold text-on-surface">${item.title}</span>
          <span class="text-[11px] text-on-surface-variant">${item.time}</span>
        </div>
        <p class="text-label-sm font-label-sm text-on-surface-variant mt-0.5">${item.desc}</p>
      </div>
    </div>
  `).join('');
}

// Action: Set Parts Decision (RF06) - Salva direto no MongoDB Atlas via PATCH /veiculos/{placa}/pecas
async function setPartsDecision(choice) {
if (!currentRecord) return;
try {
const response = await fetch(`${API_BASE_URL}/veiculos/${encodeURIComponent(currentRecord.plate)}/pecas`, {
method: 'PATCH',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ preferência_compra: choice })
});
if (!response.ok) {
throw new Error(`Erro HTTP ${response.status}`);
}
currentRecord.partsDecision = choice;
updateDecisionButtonsDisplay(choice);
updateFinancialSummary(currentRecord);

if (choice === 'workshop') {
showToast('Escolha salva no banco: Oficina autorizada a comprar as peças!');
} else {
showToast('Escolha salva no banco: Você fornecerá as peças para aplicação.');
}
} catch (err) {
console.error('Erro ao registrar decisão de peça:', err);
showToast('Não foi possível salvar sua escolha no servidor agora.', 'warning');
}
}

// Initialize App & Read Query Params
async function init() {
const urlParams = new URLSearchParams(window.location.search);
let plateParam = (urlParams.get('placa') || urlParams.get('plate') || '').trim().toUpperCase();
// Caso abra status.html direto sem parâmetro na URL, usa MOCK01A como fallback
if (!plateParam) {
plateParam = 'MOCK01A';
}
const record = await fetchVehicleDetails(plateParam);
if (record) {
renderRecord(record);
} else {
showToast(`Veículo ${plateParam} não encontrado no banco SASCOA.`, 'warning');
}
// Quick Search Form Event (barra de busca rápida no topo da Tela 2)
const quickForm = document.getElementById('form-quick-search');
if (quickForm) {
quickForm.addEventListener('submit', async function (e) {
e.preventDefault()
const searched = (document.getElementById('input-quick-plate').value || '').trim().toUpperCase();
if (!searched) return;
const found = await fetchVehicleDetails(searched);
if (found) {
renderRecord(found);
window.history.pushState({}, '', `status.html?placa=${searched}`);
showToast(`Dados do veículo ${searched} carregados do MongoDB Atlas!`);
document.getElementById('input-quick-plate').value = '';
} else {
showToast(`Placa ${searched} não localizada no banco de dados.`, 'warning');
}
});
}
}
// Run on DOM Ready
window.addEventListener('DOMContentLoaded', init);
