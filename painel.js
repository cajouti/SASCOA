 // BANCO DE DADOS UNIFICADO SASCOA (MongoDB Atlas / FastAPI mock via localStorage)
  const DB_KEY = 'SASCOA_OS_DATABASE';

  const DEFAULT_VEHICLES = [
    {
      id: 'abc1d23',
      plate: 'ABC1D23',
      model: 'Honda Civic EXL 2.0 (2021)',
      owner: 'Carlos Eduardo Silva',
      cpf: '123.456.789-00',
      dob: '1985-06-15',
      os: '2026-089',
      status: 'pecas',
      partsMissing: true,
      partsVal: '1.850,00',
      partsDesc: 'Amortecedores diant. Cofap + Kit batente',
      ownerChoice: 'Cliente autorizou: Oficina Compra',
      laborVal: '650,00',
      totalVal: 'R$ 2.500,00',
      idleAlert: 'Parado há 4h 35min nesta etapa',
      isIdleCritical: true,
      timeline: [
        { time: 'Hoje 10:30', text: 'Desmontagem da suspensão dianteira concluída; aguardando entrega das peças pelo distribuidor.' },
        { time: 'Hoje 09:15', text: 'Orçamento de amortecedores aprovado formalmente pelo cliente online.' },
        { time: 'Ontem 16:40', text: 'Entrada no pátio e checklist de vistoria inicial realizado.' }
      ]
    },
    {
      id: 'bra2e19',
      plate: 'BRA2E19',
      model: 'Volkswagen T-Cross 1.4 TSI (2023)',
      owner: 'Mariana Gonçalves',
      cpf: '987.654.321-99',
      dob: '1992-03-22',
      os: '2026-092',
      status: 'oficina',
      partsMissing: false,
      partsVal: '420,00',
      partsDesc: 'Filtros (óleo/ar) + Óleo 5W30 Sintético',
      ownerChoice: 'Cliente autorizou: Oficina Compra',
      laborVal: '280,00',
      totalVal: 'R$ 700,00',
      idleAlert: 'Em execução há 1h 45min',
      isIdleCritical: false,
      timeline: [
        { time: 'Hoje 14:00', text: 'Drenagem de óleo e troca dos filtros iniciada pelo mecânico Renato.' },
        { time: 'Hoje 13:10', text: 'Veículo posicionado no Elevador #03 para revisão periódica dos 30.000 km.' }
      ]
    },
    {
      id: 'jks4f55',
      plate: 'JKS4F55',
      model: 'Jeep Compass Longitude (2022)',
      owner: 'Roberto Almeida',
      cpf: '333.444.555-66',
      dob: '1979-11-04',
      os: '2026-085',
      status: 'pronto',
      partsMissing: false,
      partsVal: '0,00',
      partsDesc: 'Pastilhas de cerâmica trazidas na caixa',
      ownerChoice: 'Cliente escolheu: Próprio Cliente Compra',
      laborVal: '380,00',
      totalVal: 'R$ 380,00',
      idleAlert: 'Finalizado há 30min',
      isIdleCritical: false,
      timeline: [
        { time: 'Hoje 15:15', text: 'Higienização final, lavagem técnica e posicionamento na baia de saída.' },
        { time: 'Hoje 13:40', text: 'Substituição das pastilhas e sangria do fluido de freio DOT 4 finalizada com teste de rodagem.' }
      ]
    },
    {
      id: 'rts9a88',
      plate: 'RTS9A88',
      model: 'Toyota Corolla Altis Hybrid (2022)',
      owner: 'Juliana Paes Fontes',
      cpf: '111.222.333-44',
      dob: '1988-09-12',
      os: '2026-095',
      status: 'analise',
      partsMissing: true,
      partsVal: '960,00',
      partsDesc: 'Sensor de oxigênio banco 1 original Denso',
      ownerChoice: 'Aguardando resposta do cliente',
      laborVal: '450,00',
      totalVal: 'R$ 1.410,00',
      idleAlert: 'Parado há 5h 10min nesta etapa',
      isIdleCritical: true,
      timeline: [
        { time: 'Hoje 09:30', text: 'Scanner automotivo acusou falha intermitente na sonda lambda primária.' },
        { time: 'Hoje 08:20', text: 'Recepção do veículo e abertura de chamado com relato de luz de injeção acesa.' }
      ]
    }
  ];

  function irParaTelaStatus(plate = '', os = '') {
  const params = new URLSearchParams();
  const placaLimpa = String(plate || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .trim();
  const osLimpa = String(os || '').trim();

  if (placaLimpa) params.set('placa', placaLimpa);
  if (osLimpa) params.set('os', osLimpa);

  const query = params.toString();
  window.location.href = query ? `status.html?${query}` : 'status.html';
}

  function getDatabase() {
    try {
      const stored = localStorage.getItem(DB_KEY);
      if (!stored) {
        localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_VEHICLES));
        return DEFAULT_VEHICLES;
      }
      return JSON.parse(stored);
    } catch(e) {
      console.warn('Erro ao ler DB:', e);
      return DEFAULT_VEHICLES;
    }
  }

  function saveDatabase(data) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch(e) {
      console.error('Erro ao salvar DB:', e);
    }
  }

  // Renderização Dinâmica dos Cartões de Veículos
  function renderVehicleCards() {
    const list = getDatabase();
    const container = document.getElementById('cards-container');
    if (!container) return;

    container.innerHTML = '';

    list.forEach(v => {
      const isCritical = v.isIdleCritical;
      const card = document.createElement('article');
      card.className = 'vehicle-card bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col justify-between transition-all hover:shadow-md border border-outline-variant/30';
      card.setAttribute('data-status', v.status);
      card.id = `card-${v.id}`;

      card.innerHTML = `
        <div>
          <!-- Topo: Placa Mercosul com Bandeira do Brasil + Modelo + Dono -->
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
            <!-- Indicador de Tempo / Alerta -->
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${isCritical ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'} self-start font-label-sm text-label-sm font-semibold">
              ${isCritical ? '<span class="inline-block w-2 h-2 rounded-full bg-error animate-pulse"></span><span>⚠️ ' + v.idleAlert + '</span>' : '<span class="material-symbols-outlined text-[14px]">timer</span><span>' + v.idleAlert + '</span>'}
            </div>
          </div>

          <!-- Seletor de Etapa Atual -->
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

          <!-- Caixa de Decisão de Peças -->
          <div class="mt-space-md p-space-md bg-surface-container-high/40 rounded-xl flex flex-col gap-space-sm">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-space-sm">
                <span class="material-symbols-outlined text-[20px] text-tertiary">inventory_2</span>
                <span class="font-label-sm text-label-sm font-bold text-on-surface">Pendência de Peças & Decisão do Cliente</span>
              </div>
              <label class="relative inline-flex items-center cursor-pointer gap-2">
                <input type="checkbox" id="toggle-parts-${v.id}" class="sr-only peer" ${v.partsMissing ? 'checked' : ''} onchange="document.getElementById('label-parts-${v.id}').textContent = this.checked ? 'Falta de Peças (Sim)' : 'Falta de Peças (Não)'">
                <span class="font-label-sm text-label-sm font-medium text-on-surface-variant" id="label-parts-${v.id}">${v.partsMissing ? 'Falta de Peças (Sim)' : 'Falta de Peças (Não)'}</span>
                <div class="w-9 h-5 bg-outline-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[18px] peer-checked:after:right-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-tertiary"></div>
              </label>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-space-sm pt-1">
              <div class="flex flex-col">
                <span class="font-label-sm text-label-sm text-on-surface-variant">Orçamento Informativo Peças R$</span>
                <input type="text" class="font-body-md font-bold text-on-surface bg-surface-container-lowest px-2 py-1 rounded border border-outline-variant/40 mt-1 max-w-[170px]" id="parts-val-${v.id}" value="${v.partsVal}" />
                <span class="font-label-sm text-[11px] text-outline mt-0.5">${v.partsDesc || 'Peças do plano de serviço'}</span>
              </div>
              <div class="flex flex-col justify-center">
                <span class="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider">Escolha do Proprietário</span>
                <div class="inline-flex items-center gap-1.5 px-2.5 py-1 mt-0.5 rounded bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm font-bold self-start">
                  <span class="material-symbols-outlined text-[16px]">how_to_reg</span>
                  <span>${v.ownerChoice || 'Oficina Compra'}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Mão de Obra e Total -->
          <div class="grid grid-cols-2 gap-space-sm mt-space-sm p-space-sm bg-surface-container-low rounded-lg">
            <div>
              <span class="font-label-sm text-[11px] text-on-surface-variant block">Mão de Obra / Serviço R$:</span>
              <input type="text" class="font-body-md font-semibold text-on-surface bg-surface-container-lowest px-2 py-0.5 rounded border border-outline-variant/40 mt-0.5 max-w-[130px]" id="labor-val-${v.id}" value="${v.laborVal}" />
            </div>
            <div class="text-right">
              <span class="font-label-sm text-[11px] text-on-surface-variant block">Total Geral Estimado:</span>
              <span class="font-body-md font-bold text-primary block mt-1" id="total-val-${v.id}">${v.totalVal}</span>
            </div>
          </div>

          <!-- Histórico de Execução -->
          <div class="mt-space-md">
            <div class="flex items-center justify-between mb-space-xs">
              <span class="font-label-sm text-label-sm font-bold text-on-surface flex items-center gap-1">
                <span class="material-symbols-outlined text-[16px] text-primary">schedule</span> Histórico de Execução
              </span>
              <span class="font-label-sm text-[11px] text-outline">Eventos registrados</span>
            </div>
            <div class="space-y-2 bg-surface-container-lowest p-space-xs rounded-lg max-h-36 overflow-y-auto" id="timeline-${v.id}">
              ${v.timeline.map(item => `
                <div class="flex items-start gap-space-sm text-label-sm font-label-sm p-1.5 rounded bg-surface-container-low/70">
                  <span class="text-outline shrink-0 font-mono text-[11px] font-semibold">${item.time}</span>
                  <span class="text-on-surface">${item.text}</span>
                </div>
              `).join('')}
            </div>
            <!-- Adicionar Nota Rápida -->
            <div class="mt-space-sm flex gap-space-xs">
              <input type="text" class="flex-1 px-space-sm py-1.5 bg-surface-container-low rounded-lg font-label-sm text-label-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary" id="note-${v.id}" placeholder="Nova observação para o histórico..." />
              <button type="button" class="px-space-md py-1.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-sm text-label-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap" onclick="addTimelineNote('${v.id}')">
                Adicionar ao Histórico
              </button>
            </div>
          </div>
        </div>

        <!-- Rodapé do Card: Ações com Atalho 'Abrir em Status' -->
        <div class="flex items-center justify-between gap-space-xs flex-wrap pt-space-md mt-space-md bg-surface-container-lowest border-t border-outline-variant/20">
          <div class="flex items-center gap-1.5">
            <button type="button" class="inline-flex items-center gap-1 px-2.5 py-2 bg-surface-container hover:bg-surface-container-high text-on-surface-variant rounded-lg font-label-sm text-xs font-medium transition-colors cursor-pointer" onclick="showQrModal('${v.plate}', '${v.model}', '${v.os}')">
              <span class="material-symbols-outlined text-[16px]">qr_code_2</span> QR Code
            </button>
            <!-- Atalho 'Abrir em Status' com navegação URLSearchParams -->
            <button type="button" class="inline-flex items-center gap-1 px-2.5 py-2 bg-secondary-container hover:bg-secondary-fixed text-on-secondary-container rounded-lg font-label-sm text-xs font-semibold transition-colors cursor-pointer" onclick="irParaTelaStatus('${v.plate}', '${v.os}')" title="Visualizar na Tela de Status do Cliente">
              <span class="material-symbols-outlined text-[16px]">open_in_new</span>
              <span>Abrir em Status</span>
            </button>
          </div>
          <button type="button" class="inline-flex items-center gap-1.5 px-3 py-2 bg-primary hover:bg-primary-container text-on-primary rounded-lg font-label-sm text-xs font-semibold transition-colors shadow-xs cursor-pointer" onclick="saveCard('${v.id}')">
            <span class="material-symbols-outlined text-[16px]">save</span> Salvar Atualização
          </button>
        </div>
      `;

      container.appendChild(card);
    });

    updateCounters();
  }

  function updateCounters() {
    const list = getDatabase();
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

  // Sistema de PIN e Bloqueio Operacional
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
  const VALID_PINS = ['1234', '0000', '9876']; // PIN demonstrativo principal: 1234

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
        setTimeout(() => {
          if (VALID_PINS.includes(currentPin)) {
            unlockPanel();
          }
        }, 150);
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

  function unlockPanel(instant = false) {
    if (instant) {
      pinLockOverlay.classList.add('opacity-0', 'pointer-events-none');
      pinModalCard.classList.add('scale-95');
      return;
    }

    if (VALID_PINS.includes(currentPin) || (currentPin.length >= 4 && currentPin === '1234')) {
      hidePinError();
      btnUnlockPanel.classList.remove('bg-primary');
      btnUnlockPanel.classList.add('bg-green-600');
      btnUnlockPanel.innerHTML = '<span class="material-symbols-outlined text-[18px]">check</span><span>Painel Liberado!</span>';

      setTimeout(() => {
        pinLockOverlay.classList.add('opacity-0', 'pointer-events-none');
        pinModalCard.classList.add('scale-95');
        showToast('Painel operacional desbloqueado com sucesso!');
        btnUnlockPanel.classList.add('bg-primary');
        btnUnlockPanel.classList.remove('bg-green-600');
        btnUnlockPanel.innerHTML = '<span class="material-symbols-outlined text-[18px]">lock_open</span><span>Desbloquear Painel</span>';
        currentPin = '';
        updatePinDots();
      }, 350);
    } else {
      showPinError();
      currentPin = '';
      updatePinDots();
    }
  }

  function lockPanel() {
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

    if (e.key >= '0' && e.key <= '9') {
      handleAddDigit(e.key);
    } else if (e.key === 'Backspace') {
      handleBackspace();
    } else if (e.key === 'Enter') {
      unlockPanel();
    } else if (e.key === 'Escape') {
      handleClear();
    }
  });

  pinModalCard?.addEventListener('click', () => {
    pinInput?.focus();
  });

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

  // Adicionar Nota Rápida ao Histórico com Persistência
  function addTimelineNote(vehicleId) {
    const input = document.getElementById(`note-${vehicleId}`);
    if (!input) return;

    const noteText = input.value.trim();
    if (!noteText) {
      showToast('Por favor, digite uma observação válida.', true);
      return;
    }

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const timeString = `Hoje ${hours}:${minutes}`;

    const list = getDatabase();
    const item = list.find(x => x.id === vehicleId);
    if (item) {
      if (!item.timeline) item.timeline = [];
      item.timeline.unshift({ time: timeString, text: noteText });
      saveDatabase(list);

      const timelineBox = document.getElementById(`timeline-${vehicleId}`);
      if (timelineBox) {
        const newEntry = document.createElement('div');
        newEntry.className = 'flex items-start gap-space-sm text-label-sm font-label-sm p-1.5 rounded bg-primary-fixed/40 transition-all';
        newEntry.innerHTML = `
          <span class="text-primary font-mono text-[11px] shrink-0 font-bold">${timeString}</span>
          <span class="text-on-surface">${noteText}</span>
        `;
        timelineBox.insertBefore(newEntry, timelineBox.firstChild);
      }
      input.value = '';
      showToast('Histórico atualizado e sincronizado com o MongoDB Atlas com sucesso!');
    }
  }

  // Salvar Atualização do Card e Persistir
  function saveCard(vehicleId) {
    const card = document.getElementById(`card-${vehicleId}`);
    if (!card) return;

    const statusVal = document.getElementById(`status-${vehicleId}`)?.value;
    const partsVal = document.getElementById(`parts-val-${vehicleId}`)?.value;
    const laborVal = document.getElementById(`labor-val-${vehicleId}`)?.value;
    const partsMissing = document.getElementById(`toggle-parts-${vehicleId}`)?.checked;

    const list = getDatabase();
    const item = list.find(x => x.id === vehicleId);
    if (item) {
      item.status = statusVal || item.status;
      item.partsVal = partsVal || item.partsVal;
      item.laborVal = laborVal || item.laborVal;
      item.partsMissing = partsMissing;

      // Recalcular total se numérico
      const pNum = parseFloat(partsVal?.replace(/\./g, '').replace(',', '.')) || 0;
      const lNum = parseFloat(laborVal?.replace(/\./g, '').replace(',', '.')) || 0;
      const totalNum = pNum + lNum;
      item.totalVal = `R$ ${totalNum.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

      const totalSpan = document.getElementById(`total-val-${vehicleId}`);
      if (totalSpan) totalSpan.textContent = item.totalVal;

      card.setAttribute('data-status', item.status);
      saveDatabase(list);
      updateCounters();

      card.classList.add('ring-2', 'ring-primary');
      setTimeout(() => {
        card.classList.remove('ring-2', 'ring-primary');
      }, 700);

      showToast(`Dados sincronizados com o servidor / MongoDB Atlas com sucesso! (${item.plate})`);
    }
  }

  // Salto rápido para o cartão com destaque
  function focusCard(cardId) {
    const card = document.getElementById(cardId);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ring-4', 'ring-blue-500', 'animate-pulse');
      setTimeout(() => {
        card.classList.remove('ring-4', 'ring-blue-500', 'animate-pulse');
      }, 3500);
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
    if (e.target === newVehicleModal) {
      closeVehicleModal();
    }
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
    if (e.target === qrModal) {
      closeQrModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeVehicleModal();
      closeQrModal();
    }
  });

  // Máscara de CPF
  const cpfInput = document.getElementById('form-cpf');
  cpfInput?.addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 11) value = value.slice(0, 11);
    
    if (value.length > 9) {
      value = value.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
    } else if (value.length > 6) {
      value = value.replace(/^(\d{3})(\d{3})(\d{0,3})$/, '$1.$2.$3');
    } else if (value.length > 3) {
      value = value.replace(/^(\d{3})(\d{0,3})$/, '$1.$2');
    }
    e.target.value = value;
  });

  // Submissão do Formulário de Novo Veículo com persistência
  newVehicleForm?.addEventListener('submit', function(e) {
    e.preventDefault();
    const plate = document.getElementById('form-plate').value.toUpperCase().trim();
    const model = document.getElementById('form-model').value.trim();
    const firstName = document.getElementById('form-first-name').value.trim();
    const lastName = document.getElementById('form-last-name').value.trim();
    const ownerName = `${firstName} ${lastName}`;
    const cpf = document.getElementById('form-cpf').value.trim();
    const dob = document.getElementById('form-dob').value;
    const initialStatus = document.getElementById('form-initial-status').value;
    const complaint = document.getElementById('form-complaint').value.trim();

    const randomOs = '2026-' + Math.floor(100 + Math.random() * 900);
    const newId = plate.toLowerCase().replace(/[^a-z0-9]/g, '');

    const newObj = {
      id: newId,
      plate: plate,
      model: model,
      owner: ownerName,
      cpf: cpf,
      dob: dob,
      os: randomOs,
      status: initialStatus,
      partsMissing: false,
      partsVal: '0,00',
      partsDesc: 'A definir na vistoria',
      ownerChoice: 'Oficina Compra',
      laborVal: '150,00',
      totalVal: 'R$ 150,00',
      idleAlert: 'Entrada registrada há poucos minutos',
      isIdleCritical: false,
      timeline: [
        { time: 'Hoje agora', text: `Entrada registrada no pátio. Queixa do condutor: "${complaint}"` }
      ]
    };

    const list = getDatabase();
    list.unshift(newObj);
    saveDatabase(list);

    renderVehicleCards();
    closeVehicleModal();
    newVehicleForm.reset();

    showToast(`Dados sincronizados com o servidor / MongoDB Atlas com sucesso! O.S. #${randomOs} gerada para ${plate}.`);

    setTimeout(() => {
      focusCard(`card-${newId}`);
    }, 400);
  });

  // Filtros de Etapa
  function setupFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');

    filterButtons.forEach(btn => {
      btn.addEventListener('click', function() {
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
          if (filter === 'all' || cardStatus === filter) {
            card.style.display = 'flex';
          } else {
            card.style.display = 'none';
          }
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
    if (e.key === 'Enter') {
      filterCardsByPlate(e.target.value);
    }
  });

  // LEITURA DE PARÂMETROS DA URL (URLSearchParams)
  document.addEventListener('DOMContentLoaded', () => {
    renderVehicleCards();
    setupFilters();

    const urlParams = new URLSearchParams(window.location.search);
    const paramPlate = urlParams.get('placa');
    const paramOs = urlParams.get('os');
    const isUnlocked = urlParams.get('desbloqueado') === 'true';

    // Se tiver parâmetros de identificação ou parâmetro de desbloqueio prévio
    if (isUnlocked || paramPlate || paramOs) {
      unlockPanel(true);
    }

    if (paramPlate) {
  const cleanPlate = paramPlate.toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
  const targetId = `card-${cleanPlate.toLowerCase()}`;
  setTimeout(() => {
    focusCard(targetId);
    if (quickSearch) quickSearch.value = cleanPlate;
  }, 300);
} else if (paramOs && quickSearch) {
  quickSearch.value = paramOs;
}
  });