 // CONFIGURAÇÃO DE MICROSSERVIÇOS SASCOA
// Futuramente, troque TELA3_API_URL pela URL do seu microsserviço Java Spring Boot (ex: 'http://localhost:8082')
const PYTHON_API_URL = 'https://sascoa-api.onrender.com';
const JAVA_API_URL = 'https://sascoa-jax.onrender.com';
const TELA3_API_URL = JAVA_API_URL; // Tela 3 ativo em Java

let VEHICLES_STATE = [];
let ADMIN_PIN_SESSION = sessionStorage.getItem('sascoa_admin_pin') || '';

// Mapeia status do MongoDB Atlas -> código interno dos filtros ('analise', 'oficina', 'pecas', 'pronto')
function mapStatusToFilter(statusText) {
  const s = (statusText || '').toLowerCase();
  if (s.includes('oficina') || s.includes('servi')) return 'oficina';
  if (s.includes('peça') || s.includes('peca') || s.includes('aguardando')) return 'pecas';
  if (s.includes('pronto') || s.includes('conclu') || s.includes('retirada')) return 'pronto';
  return 'analise';
}

// Mapeia código do select -> texto oficial salvo no MongoDB Atlas
function mapFilterToDbStatus(filterCode) {
  const mapa = {
    analise: 'Em Análise',
    oficina: 'Na Oficina',
    pecas: 'Aguardando Peças',
    pronto: 'Pronto para Retirada'
  };
  return mapa[filterCode] || 'Em Análise';
}

// Converte documento do MongoDB Atlas (com ou sem acento) para o formato do Card da Tela 3
function mapDocToAdminCard(doc) {
  const prop = doc.proprietario || doc.proprietário || {};
  const veic = doc.veiculo || doc.veículo || {};
  const pecas = doc.pecas || {};
  const hist = doc.historico_manutencoes || doc.histórico_manutencoes || [];

  const statusText = doc.status_atual || doc.status_real || 'Em Análise';
  const statusCode = mapStatusToFilter(statusText);

  const totalNum = Number(doc.valor_total) || 0;
  const partsNum = Number(pecas.valor_pecas) || 0;
  const laborNum = partsNum > 0 ? Math.max(0, totalNum - partsNum) : totalNum;

  const pref = pecas.preferencia_compra || pecas.preferência_compra;
  let ownerChoiceLabel = 'Aguardando resposta do cliente';
  if (pref === 'workshop' || pref === 'Oficina Compra') ownerChoiceLabel = 'Cliente autorizou: Oficina Compra';
  else if (pref === 'client' || pref === 'Cliente Compra') ownerChoiceLabel = 'Cliente escolheu: Próprio Cliente Compra';

  const timeline = [...hist].reverse().map(item => {
    let timeLabel = item.data || 'Recente';
    try {
      if (item.data && item.data.includes('T')) {
        timeLabel = new Date(item.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      }
    } catch (e) {}
    return {
      time: timeLabel,
      text: `${item.etapa ? `[${item.etapa}] ` : ''}${item.observacao || item.observação || ''}`
    };
  });

  const plate = (doc.placa || '---').toUpperCase();
  const isCritical = statusCode === 'pecas';

  return {
    id: plate.toLowerCase().replace(/[^a-z0-9]/g, ''),
    plate: plate,
    model: `${veic.marca || ''} ${veic.modelo || ''} ${veic.ano ? `(${veic.ano})` : ''}`.trim() || 'Veículo Cadastrado',
    owner: `${prop.nome || ''} ${prop.sobrenome || ''}`.trim() || 'Proprietário não informado',
    os: doc.os || plate,
    status: statusCode,
    statusText: statusText,
    description: doc.descricao_resumida || doc.descrição_resumida || 'Acompanhamento de serviço',
    partsMissing: Boolean(pecas.em_falta),
    partsVal: partsNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    partsDesc: pecas.item_faltante || 'Peças do plano de serviço',
    ownerChoice: ownerChoiceLabel,
    rawPref: pref || null,
    laborVal: laborNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    totalVal: `R$ ${totalNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    idleAlert: isCritical ? 'Aguardando definição/peças' : `Etapa: ${statusText}`,
    isIdleCritical: isCritical,
    timeline: timeline
  };
}

function irParaTelaStatus(plate = '', os = '') {
  const params = new URLSearchParams();
  const placaLimpa = String(plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
  if (placaLimpa) params.set('placa', placaLimpa);
  const query = params.toString();
  window.location.href = query ? `status.html?${query}` : 'status.html';
}

// Busca todos os veículos reais da API (GET /admin/veiculos)
async function loadVehiclesFromAPI() {
  if (!ADMIN_PIN_SESSION) return;

  try {
    const response = await fetch(`${TELA3_API_URL}/admin/veiculos`, {
      headers: { 'x-admin-pin': ADMIN_PIN_SESSION }
    });

    if (response.status === 401) {
      sessionStorage.removeItem('sascoa_admin_pin');
      ADMIN_PIN_SESSION = '';
      lockPanel();
      return;
    }

    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);

    const data = await response.json();
    VEHICLES_STATE = Array.isArray(data) ? data.map(mapDocToAdminCard) : [];
    renderVehicleCards();
  } catch (err) {
    console.error('Erro ao carregar veículos do painel:', err);
    showToast('Erro ao sincronizar veículos com o servidor.', true);
  }
}

// Renderização Dinâmica dos Cartões de Veículos
function renderVehicleCards() {
  const container = document.getElementById('cards-container');
  if (!container) return;

  container.innerHTML = '';

  if (!VEHICLES_STATE.length) {
    container.innerHTML = '<p class="text-on-surface-variant p-4">Nenhum veículo encontrado no banco de dados.</p>';
    updateCounters();
    return;
  }

  VEHICLES_STATE.forEach(v => {
    const isCritical = v.isIdleCritical;
    const card = document.createElement('article');
    card.className = 'vehicle-card bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col justify-between transition-all hover:shadow-md border border-outline-variant/30';
    card.setAttribute('data-status', v.status);
    card.id = `card-${v.id}`;

    card.innerHTML = `
      <div>
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-space-sm pb-space-sm">
          <div class="flex items-center gap-space-sm">
            <div class="flex flex-col rounded shadow-xs overflow-hidden w-28 shrink-0 border border-slate-300">
              <div class="bg-primary text-on-primary font-label-sm text-[10px] font-bold py-0.5 px-2 flex items-center justify-between">
                <span>BRASIL</span>
                <span class="w-2.5 h-1.5 bg-yellow-400 rounded-xs inline-block"></span>
              </div>
              <div class="bg-surface-container-lowest py-0.5 px-2 text-center">
                <span class="font-mono font-bold text-body-md tracking-wider text-on-surface">${v.plate}</span>
              </div>
            </div>
            <div class="flex flex-col min-w-0">
              <h3 class="font-body-md font-bold text-on-surface leading-tight truncate">${v.model}</h3>
              <p class="font-label-sm text-label-sm text-on-surface-variant truncate">${v.owner} • <span class="font-medium text-primary">O.S. #${v.os}</span></p>
            </div>
          </div>
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${isCritical ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'} self-start font-label-sm text-label-sm font-semibold">
            ${isCritical ? `<span class="inline-block w-2 h-2 rounded-full bg-error animate-pulse"></span><span>⚠️ ${v.idleAlert}</span>` : `<span class="material-symbols-outlined text-[14px]">timer</span><span>${v.idleAlert}</span>`}
          </div>
        </div>

        <div class="mt-space-sm p-space-sm bg-surface-container-low rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-space-xs">
          <label class="font-label-sm text-label-sm font-semibold text-on-surface-variant flex items-center gap-1" for="status-${v.id}">
            <span class="material-symbols-outlined text-[16px] text-primary">alt_route</span> Etapa Atual do Fluxo:
          </label>
          <select class="bg-surface-container-lowest text-on-surface font-label-sm text-label-sm font-semibold py-1.5 px-space-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs border border-outline-variant/40" id="status-${v.id}">
            <option value="analise" ${v.status === 'analise' ? 'selected' : ''}>Em Análise Técnica</option>
            <option value="oficina" ${v.status === 'oficina' ? 'selected' : ''}>Na Oficina (Serviço)</option>
            <option value="pecas" ${v.status === 'pecas' ? 'selected' : ''}>Aguardando Peças</option>
            <option value="pronto" ${v.status === 'pronto' ? 'selected' : ''}>Pronto para Retirada</option>
          </select>
        </div>

        <div class="mt-space-md p-space-md bg-surface-container-high/40 rounded-xl flex flex-col gap-space-sm">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-space-sm">
              <span class="material-symbols-outlined text-[20px] text-tertiary">inventory_2</span>
              <span class="font-label-sm text-label-sm font-bold text-on-surface">Pendência de Peças & Decisão do Cliente</span>
            </div>
            <label class="relative inline-flex items-center cursor-pointer gap-2">
              <input type="checkbox" id="toggle-parts-${v.id}" class="sr-only peer" ${v.partsMissing ? 'checked' : ''} onchange="document.getElementById('label-parts-${v.id}').textContent = this.checked ? 'Falta de Peças (Sim)' : 'Falta de Peças (Não)'">
              <span class="font-label-sm text-label-sm font-medium text-on-surface-variant" id="label-parts-${v.id}">${v.partsMissing ? 'Falta de Peças (Sim)' : 'Falta de Peças (Não)'}</span>
            </label>
          </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
            <div class="bg-surface-container-lowest p-space-sm rounded-lg border border-outline-variant/30">
              <label class="block font-label-sm text-[11px] font-semibold text-on-surface-variant mb-1" for="parts-val-${v.id}">Orçamento Informativo Peças R$</label>
              <input type="text" id="parts-val-${v.id}" value="${v.partsVal}" class="w-full font-mono text-body-md font-bold text-on-surface bg-transparent focus:outline-none">
              <p class="text-[11px] text-on-surface-variant mt-1 truncate">${v.partsDesc}</p>
            </div>
            <div class="bg-surface-container-lowest p-space-sm rounded-lg border border-outline-variant/30 flex flex-col justify-center">
              <span class="font-label-sm text-[11px] font-semibold text-on-surface-variant mb-1">Escolha do Proprietário</span>
              <div class="flex items-center gap-1.5 text-label-sm font-bold text-primary">
                <span class="material-symbols-outlined text-[16px]">how_to_reg</span>
                <span class="truncate">${v.ownerChoice}</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-space-sm pt-1">
            <div class="bg-surface-container-lowest p-space-sm rounded-lg border border-outline-variant/30">
              <label class="block font-label-sm text-[11px] font-semibold text-on-surface-variant mb-1" for="labor-val-${v.id}">Mão de Obra / Serviço R$:</label>
              <input type="text" id="labor-val-${v.id}" value="${v.laborVal}" class="w-full font-mono text-body-md font-bold text-on-surface bg-transparent focus:outline-none">
            </div>
            <div class="bg-primary-container/30 p-space-sm rounded-lg border border-primary/20 flex flex-col justify-center">
              <span class="font-label-sm text-[11px] font-semibold text-on-surface-variant">Total Geral Estimado:</span>
              <span class="font-mono text-title-md font-bold text-primary">${v.totalVal}</span>
            </div>
          </div>
        </div>

        <div class="mt-space-md">
          <div class="flex items-center justify-between mb-2">
            <span class="font-label-sm text-label-sm font-bold text-on-surface flex items-center gap-1">
              <span class="material-symbols-outlined text-[16px] text-primary">schedule</span> Histórico de Execução
            </span>
            <span class="text-[11px] text-on-surface-variant">${v.timeline.length} eventos</span>
          </div>
          <div class="flex flex-col gap-1.5 max-h-32 overflow-y-auto pr-1">
            ${v.timeline.map(item => `
              <div class="flex items-start gap-space-sm text-label-sm font-label-sm p-1.5 rounded bg-surface-container-low/70">
                <span class="text-outline shrink-0 font-mono text-[11px] font-semibold">${item.time}</span>
                <span class="text-on-surface">${item.text}</span>
              </div>
            `).join('')}
          </div>
          <div class="mt-2 flex gap-2">
            <input type="text" id="note-${v.id}" placeholder="Adicionar observação..." class="flex-1 bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-2.5 py-1.5 text-label-sm focus:outline-none focus:ring-1 focus:ring-primary">
            <button type="button" onclick="addTimelineNote('${v.id}')" class="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-label-sm font-semibold hover:opacity-90">Adicionar</button>
          </div>
        </div>
      </div>

      <div class="mt-space-md pt-space-sm border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" onclick="showQrModal('${v.plate}', '${v.model}', '${v.os}')" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-label-sm font-semibold flex items-center gap-1 hover:bg-surface-container-highest">
            <span class="material-symbols-outlined text-[16px]">qr_code_2</span> QR Code
          </button>
          <button type="button" onclick="irParaTelaStatus('${v.plate}', '${v.os}')" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-label-sm font-semibold flex items-center gap-1 hover:bg-surface-container-highest">
            <span class="material-symbols-outlined text-[16px]">open_in_new</span> Abrir em Status
          </button>
        </div>
        <button type="button" onclick="saveCard('${v.id}')" class="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-label-sm font-bold flex items-center gap-1.5 shadow-xs hover:opacity-95">
          <span class="material-symbols-outlined text-[16px]">save</span> Salvar Atualização
        </button>
      </div>
    `;
      container.appendChild(card);
  });
}
function updateCounters() {
const list = VEHICLES_STATE;
const countAll = document.getElementById('count-all');
const countAnalise = document.getElementById('count-analise');
const countOficina = document.getElementById('count-oficina');
const countPecas = document.getElementById('count-pecas');
const countPronto = document.getElementById('count-pronto');
const metricTotal = document.getElementById('metric-total');
if (countAll) countAll.textContent = list.length;
if (metricTotal) metricTotal.textContent = list.length;
if (countAnalise) countAnalise.textContent = list.filter(x => x.status === 'analise').length;
if (countOficina) countOficina.textContent = list.filter(x => x.status === 'oficina').length;
if (countPecas) countPecas.textContent = list.filter(x => x.status === 'pecas').length;
if (countPronto) countPronto.textContent = list.filter(x => x.status === 'pronto').length;
}
// Sistema de PIN e Bloqueio Operacional (Integrado ao POST /admin/login)
const pinLockOverlay = document.getElementById('pin-lock-overlay');
const pinModalCard = document.getElementById('pin-modal-card');
const pinInput = document.getElementById('pin-input');
const pinFeedback = document.getElementById('pin-feedback');
const btnUnlockPanel = document.getElementById('btn-unlock-panel');
const btnLockHeader = document.getElementById('btn-lock-header');
const pinKeys = document.querySelectorAll('.pin-key');
const pinKeyClear = document.querySelector('.pin-key-clear');
const pinKeyBackspace = document.querySelector('.pin-key-backspace');
let currentPin = '';
function updatePinDots() {
for (let i = 0; i < 4; i++) {
const dot = document.getElementById(`pin-dot-${i}`);
if (!dot) continue;
if (i < currentPin.length) {
dot.classList.add('bg-primary', 'border-primary', 'scale-110');
dot.classList.remove('bg-surface', 'border-outline-variant');
} else {
dot.classList.remove('bg-primary', 'border-primary', 'scale-110');
dot.classList.add('bg-surface', 'border-outline-variant');
}
}
}
function handleAddDigit(digit) {
if (currentPin.length < 6) {
currentPin += digit;
updatePinDots();
hidePinError();
if (currentPin.length === 4) {
setTimeout(() => unlockPanel(false), 150);
}
}
}
function handleBackspace() {
if (currentPin.length > 0) {
currentPin = currentPin.slice(0, -1);
updatePinDots();
hidePinError();
}
}
function handleClear() {
currentPin = '';
updatePinDots();
hidePinError();
}
function showPinError(msg = 'PIN incorreto. Tente novamente.') {
if (pinFeedback) {
pinFeedback.querySelector('span:last-child').textContent = msg;
pinFeedback.classList.remove('opacity-0');
pinFeedback.classList.add('opacity-100');
}
if (pinModalCard) {
pinModalCard.classList.add('translate-x-2');
setTimeout(() => pinModalCard.classList.remove('translate-x-2'), 80);
setTimeout(() => pinModalCard.classList.add('-translate-x-2'), 160);
setTimeout(() => pinModalCard.classList.remove('-translate-x-2'), 240);
}
}
function hidePinError() {
if (pinFeedback) {
pinFeedback.classList.add('opacity-0');
pinFeedback.classList.remove('opacity-100');
}
}
async function unlockPanel(instant = false) {
if (instant && ADMIN_PIN_SESSION) {
pinLockOverlay.classList.add('opacity-0', 'pointer-events-none');
pinModalCard.classList.add('scale-95');
await loadVehiclesFromAPI();
return;
}
if (!currentPin) {
showPinError('Digite o PIN de acesso.');
return;
}
try {
if (btnUnlockPanel) btnUnlockPanel.disabled = true;
const response = await fetch(`${PYTHON_API_URL}/admin/login`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ pin: currentPin })
});
if (response.ok) {
ADMIN_PIN_SESSION = currentPin;
sessionStorage.setItem('sascoa_admin_pin', ADMIN_PIN_SESSION);
hidePinError();
if (btnUnlockPanel) {
btnUnlockPanel.classList.remove('bg-primary');
btnUnlockPanel.classList.add('bg-green-600');
btnUnlockPanel.innerHTML = 'checkPainel Liberado!';
}
await loadVehiclesFromAPI();
setTimeout(() => {
pinLockOverlay.classList.add('opacity-0', 'pointer-events-none');
pinModalCard.classList.add('scale-95');
showToast('Painel operacional conectado ao MongoDB Atlas!');
if (btnUnlockPanel) {
btnUnlockPanel.disabled = false;
btnUnlockPanel.classList.add('bg-primary');
btnUnlockPanel.classList.remove('bg-green-600');
btnUnlockPanel.innerHTML = 'lock_openDesbloquear Painel';
}
currentPin = '';
updatePinDots();
}, 300);
} else {
if (btnUnlockPanel) btnUnlockPanel.disabled = false;
showPinError('PIN administrativo inválido.');
currentPin = '';
updatePinDots();
}
} catch (err) {
if (btnUnlockPanel) btnUnlockPanel.disabled = false;
console.error('Erro no login admin:', err);
showPinError('Erro ao conectar no servidor Render.');
}
}
function lockPanel() {
sessionStorage.removeItem('sascoa_admin_pin');
ADMIN_PIN_SESSION = '';
currentPin = '';
updatePinDots();
hidePinError();
pinLockOverlay.classList.remove('opacity-0', 'pointer-events-none');
pinModalCard.classList.remove('scale-95');
pinModalCard.classList.add('scale-100');
pinInput?.focus();
showToast('Painel bloqueado por segurança.');
}
pinKeys.forEach(btn => {
btn.addEventListener('click', () => {
const key = btn.getAttribute('data-key');
if (key !== null) handleAddDigit(key);
});
});
pinKeyClear?.addEventListener('click', handleClear);
pinKeyBackspace?.addEventListener('click', handleBackspace);
btnUnlockPanel?.addEventListener('click', () => unlockPanel(false));
btnLockHeader?.addEventListener('click', lockPanel);
document.addEventListener('keydown', (e) => {
const isLocked = !pinLockOverlay.classList.contains('pointer-events-none');
if (!isLocked) return;
if (e.key >= '0' && e.key <= '9') handleAddDigit(e.key);
else if (e.key === 'Backspace') handleBackspace();
else if (e.key === 'Enter') unlockPanel(false);
else if (e.key === 'Escape') handleClear();
});
pinModalCard?.addEventListener('click', () => pinInput?.focus());
// Toasts
function showToast(message, isError = false) {
const toast = document.getElementById('toast-notification');
const toastMsg = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');
if (!toast || !toastMsg || !toastIcon) return;
toastMsg.textContent = message;
toastIcon.textContent = isError ? 'error' : 'check_circle';
toastIcon.className = isError
? 'material-symbols-outlined text-error-container text-[20px]'
: 'material-symbols-outlined text-green-400 text-[20px]';
toast.classList.remove('translate-y-24', 'opacity-0');
toast.classList.add('translate-y-0', 'opacity-100');
setTimeout(() => {
toast.classList.add('translate-y-24', 'opacity-0');
toast.classList.remove('translate-y-0', 'opacity-100');
}, 3500);
}
// Adicionar Nota Rápida ao Histórico (Salva no MongoDB Atlas via PUT /admin/veiculos/{placa})
async function addTimelineNote(vehicleId) {
const input = document.getElementById(`note-${vehicleId}`);
if (!input) return;
const noteText = input.value.trim();
if (!noteText) {
showToast('Por favor, digite uma observação válida.', true);
return;
}
const item = VEHICLES_STATE.find(x => x.id === vehicleId);
if (!item) return;
await saveCard(vehicleId, noteText);
input.value = '';
}
// Salvar Atualização do Card no MongoDB Atlas (PUT /admin/veiculos/{placa})
async function saveCard(vehicleId, customNote = null) {
const card = document.getElementById(`card-${vehicleId}`);
const item = VEHICLES_STATE.find(x => x.id === vehicleId);
if (!card || !item) return;
const statusVal = document.getElementById(`status-${vehicleId}`)?.value || item.status;
const partsVal = document.getElementById(`parts-val-${vehicleId}`)?.value || '0,00';
const laborVal = document.getElementById(`labor-val-${vehicleId}`)?.value || '0,00';
const partsMissing = Boolean(document.getElementById(`toggle-parts-${vehicleId}`)?.checked);
const pNum = parseFloat(partsVal.replace(/./g, '').replace(',', '.')) || 0;
const lNum = parseFloat(laborVal.replace(/./g, '').replace(',', '.')) || 0;
const totalNum = pNum + lNum;
const dbStatusText = mapFilterToDbStatus(statusVal);
const payload = {
status_real: dbStatusText,
descrição_resumida: item.description,
valor_total: totalNum,
em_falta: partsMissing,
item_faltante: item.partsDesc,
preferência_compra: item.rawPref,
observação_etapa: customNote || `Status atualizado para '${dbStatusText}' pelo painel operacional.`
};
try {
const response = await fetch(`${PYTHON_API_URL}/admin/veiculos/${encodeURIComponent(item.plate)}`, {
method: 'PUT',
headers: {
'Content-Type': 'application/json',
'x-admin-pin': ADMIN_PIN_SESSION
},
body: JSON.stringify(payload)
});
if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);
await loadVehiclesFromAPI();
showToast(`Dados sincronizados com o MongoDB Atlas com sucesso! (${item.plate})`);
} catch (err) {
console.error('Erro ao atualizar O.S.:', err);
showToast('Falha ao salvar atualização no servidor.', true);
}
}
function focusCard(cardId) {
const card = document.getElementById(cardId);
if (card) {
card.scrollIntoView({ behavior: 'smooth', block: 'center' });
card.classList.add('ring-4', 'ring-blue-500', 'animate-pulse');
setTimeout(() => card.classList.remove('ring-4', 'ring-blue-500', 'animate-pulse'), 3500);
}
}
// Modais: Novo Veículo
const newVehicleModal = document.getElementById('new-vehicle-modal');
const modalContent = document.getElementById('modal-content');
const btnOpenModal = document.getElementById('btn-open-modal');
const btnOpenModalHeader = document.getElementById('btn-open-modal-header');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const newVehicleForm = document.getElementById('new-vehicle-form');
function openVehicleModal() {
if (!newVehicleModal || !modalContent) return;
newVehicleModal.classList.remove('opacity-0', 'pointer-events-none');
modalContent.classList.remove('scale-95');
modalContent.classList.add('scale-100');
document.getElementById('form-plate')?.focus();
}
function closeVehicleModal() {
if (!newVehicleModal || !modalContent) return;
modalContent.classList.remove('scale-100');
modalContent.classList.add('scale-95');
newVehicleModal.classList.add('opacity-0', 'pointer-events-none');
}
btnOpenModal?.addEventListener('click', openVehicleModal);
btnOpenModalHeader?.addEventListener('click', openVehicleModal);
btnCloseModal?.addEventListener('click', closeVehicleModal);
btnCancelModal?.addEventListener('click', closeVehicleModal);
newVehicleModal?.addEventListener('click', (e) => {
if (e.target === newVehicleModal) closeVehicleModal();
});
// Modal QR Code
const qrModal = document.getElementById('qr-modal');
const qrModalContent = document.getElementById('qr-modal-content');
function showQrModal(plate, model, os) {
if (!qrModal || !qrModalContent) return;
document.getElementById('qr-vehicle-plate').textContent = plate;
document.getElementById('qr-vehicle-model').textContent = model;
document.getElementById('qr-os-number').textContent = `O.S. #${os}`;
qrModal.classList.remove('opacity-0', 'pointer-events-none');
qrModalContent.classList.remove('scale-95');
qrModalContent.classList.add('scale-100');
}
function closeQrModal() {
if (!qrModal || !qrModalContent) return;
qrModalContent.classList.remove('scale-100');
qrModalContent.classList.add('scale-95');
qrModal.classList.add('opacity-0', 'pointer-events-none');
}
qrModal?.addEventListener('click', (e) => {
if (e.target === qrModal) closeQrModal();
});
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape') {
closeVehicleModal();
closeQrModal();
}
});
// Máscara de CPF
const cpfInput = document.getElementById('form-cpf');
cpfInput?.addEventListener('input', function (e) {
let value = e.target.value.replace(/\D/g, '');
if (value.length > 11) value = value.slice(0, 11);
if (value.length > 9) value = value.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
else if (value.length > 6) value = value.replace(/^(\d{3})(\d{3})(\d{0,3})$/, '$1.$2.$3');
else if (value.length > 3) value = value.replace(/^(\d{3})(\d{0,3})$/, '$1.$2');
e.target.value = value;
});
// Submissão do Formulário de Novo Veículo (POST /admin/veiculos)
newVehicleForm?.addEventListener('submit', async function (e) {
e.preventDefault();
const plate = document.getElementById('form-plate').value.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
const modelFull = document.getElementById('form-model').value.trim();
const firstName = document.getElementById('form-first-name').value.trim();
const lastName = document.getElementById('form-last-name').value.trim();
const cpf = document.getElementById('form-cpf').value.trim();
const dob = document.getElementById('form-dob').value;
const initialStatus = mapFilterToDbStatus(document.getElementById('form-initial-status').value);
const complaint = document.getElementById('form-complaint').value.trim();
const partesModelo = modelFull.split(' ');
const marca = partesModelo[0] || 'Veículo';
const modelo = partesModelo.slice(1).join(' ') || modelFull;
const payload = {
placa: plate,
nome_proprietario: firstName,
sobrenome_proprietario: lastName,
cpf: cpf,
data_nascimento: dob,
marca: marca,
modelo: modelo,
ano: new Date().getFullYear(),
status_real: initialStatus,
descrição_resumida: complaint,
valor_total: 0.0,
pin_cliente: '1234'
};
try {
const response = await fetch(`${PYTHON_API_URL}/admin/veiculos`, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'x-admin-pin': ADMIN_PIN_SESSION
},
body: JSON.stringify(payload)
});
if (!response.ok) {
const errData = await response.json().catch(() => ({}));
throw new Error(`Erro HTTP ${response.status}`);
}

await loadVehiclesFromAPI();
closeVehicleModal();
newVehicleForm.reset();
showToast(`Veículo ${plate} cadastrado no MongoDB Atlas com sucesso!`);
const newId = plate.toLowerCase();
setTimeout(() => focusCard(`card-${newId}`), 400);
} catch (err) {
console.error('Erro ao cadastrar veículo:', err);
showToast(err.message || 'Erro ao cadastrar veículo no servidor.', true);
}
});
// Filtros de Etapa
function setupFilters() {
const filterButtons = document.querySelectorAll('.filter-btn');
filterButtons.forEach(btn => {
btn.addEventListener('click', function () {
filterButtons.forEach(b => {
b.classList.remove('bg-primary', 'text-on-primary', 'shadow-sm');
b.classList.add('text-on-surface-variant');
});
this.classList.add('bg-primary', 'text-on-primary', 'shadow-sm');
this.classList.remove('text-on-surface-variant');
const filter = this.getAttribute('data-filter');
const vehicleCards = document.querySelectorAll('.vehicle-card');
vehicleCards.forEach(card => {
const cardStatus = card.getAttribute('data-status');
card.style.display = (filter === 'all' || cardStatus === filter) ? 'flex' : 'none';
});
});
});
}
// Busca rápida de placa
function filterCardsByPlate(searchTerm) {
const term = searchTerm.toUpperCase().replace('-', '').trim();
const vehicleCards = document.querySelectorAll('.vehicle-card');
let firstFound = null;
vehicleCards.forEach(card => {
const cardText = card.innerText.toUpperCase().replace('-', '');
if (!term || cardText.includes(term)) {
card.style.display = 'flex';
if (!firstFound && term.length >= 4) firstFound = card;
} else {
card.style.display = 'none';
}
});
if (firstFound && (term.length === 7 || term.length === 8)) {
firstFound.scrollIntoView({ behavior: 'smooth', block: 'center' });
firstFound.classList.add('ring-4', 'ring-blue-500', 'animate-pulse');
setTimeout(() => firstFound.classList.remove('ring-4', 'ring-blue-500', 'animate-pulse'), 3000);
}
}
const quickSearch = document.getElementById('quick-plate-search');
quickSearch?.addEventListener('input', (e) => filterCardsByPlate(e.target.value));
const headerSearch = document.getElementById('header-plate-search');
headerSearch?.addEventListener('input', (e) => {
if (quickSearch) quickSearch.value = e.target.value;
filterCardsByPlate(e.target.value);
});
headerSearch?.addEventListener('keydown', (e) => {
if (e.key === 'Enter') filterCardsByPlate(e.target.value);
});
// Inicialização da Tela 3
document.addEventListener('DOMContentLoaded', async () => {
setupFilters();
const urlParams = new URLSearchParams(window.location.search);
const paramPlate = urlParams.get('placa');
if (ADMIN_PIN_SESSION) {
await unlockPanel(true);
}
if (paramPlate) {
const cleanPlate = paramPlate.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
const targetId = `card-${cleanPlate.toLowerCase()}`;
setTimeout(() => {
focusCard(targetId);
if (quickSearch) quickSearch.value = cleanPlate;
}, 400);
}
});