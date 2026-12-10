// Mock Database SASCOA_OS_DATABASE
    const DEFAULT_SASCOA_DATABASE = {
      "JKS4F55": {
        plate: "JKS4F55",
        osNumber: "2026-085",
        model: "Jeep Compass Longitude T270",
        year: "Ano 2022/2023",
        clientName: "Roberto Almeida S.",
        maskedCpf: "***.456.789-**",
        maskedDob: "**/**/1984",
        status: "Aguardando Peças",
        stepIndex: 3,
        updatedAt: "Hoje às 15:15",
        symptoms: "Luz de injeção acesa intermitente no painel, perda pontual de potência em aceleração e leve ruído ao acionar os freios dianteiros.",
        partsRequired: "1x Sensor de Oxigênio (Sonda Lambda) Banco 1 Denso + Jogo de Pastilhas Cerâmica Bosch",
        partsCost: 960.00,
        laborCost: 380.00,
        partsDecision: null, // 'workshop' | 'client' | null
        eta: "24 a 48 horas",
        timeline: [
          { title: "Inspeção e Diagnóstico Concluídos", time: "Hoje, 15:15", desc: "Falha identificada no aquecedor do sensor de oxigênio banco 1 via scanner OBD-II (código P0135). Solicitação de peças gerada no sistema." },
          { title: "Elevação no Box 03 & Análise de Suspensão", time: "Hoje, 11:20", desc: "Veículo posicionado no elevador automotivo para conferência do conjunto de freios dianteiros e folga de pivôs. Pastilhas com 20% de vida útil restante." },
          { title: "Recepção do Veículo e Check-in Técnico", time: "Hoje, 08:30", desc: "Entrada registrada, conferência de nível de combustível (1/2 tanque), quilometragem (42.150 km) e pertences do proprietário catalogados." }
        ]
      },
      "RTS9A88": {
        plate: "RTS9A88",
        osNumber: "2026-092",
        model: "Toyota Corolla Altis Hybrid 1.8",
        year: "Ano 2023/2024",
        clientName: "Mariana Costa V.",
        maskedCpf: "***.782.110-**",
        maskedDob: "**/**/1991",
        status: "Pronto para Retirada",
        stepIndex: 4,
        updatedAt: "Hoje às 16:40",
        symptoms: "Revisão periódica programada de 30.000 km, alinhamento 3D computadorizado e balanceamento das 4 rodas.",
        partsRequired: "Filtro de cabine antibacteriano, filtro de óleo Toyota Genuine e 4L Óleo Sintético 0W-20",
        partsCost: 450.00,
        laborCost: 320.00,
        partsDecision: "workshop",
        eta: "Disponível para retirada imediata",
        timeline: [
          { title: "Higienização & Lavagem Cortesia Finalizada", time: "Hoje, 16:40", desc: "Veículo liberado da baia de embelezamento, chave etiquetada na recepção para entrega com garantia." },
          { title: "Troca de Fluidos e Alinhamento 3D", time: "Hoje, 14:10", desc: "Fluidos substituídos de acordo com especificação Toyota. Geometria de suspensão dianteira calibrada." },
          { title: "Check-in do Sistema Híbrido", time: "Hoje, 09:00", desc: "Diagnóstico computadorizado de saúde das baterias de tração (100% de eficiência) e abertura da O.S." }
        ]
      }
    };

    // State
    let currentRecord = null;

    // Load Database from localStorage or initialize
    function getDatabase() {
      try {
        const stored = localStorage.getItem('SASCOA_OS_DATABASE');
        if (stored) {
          return JSON.parse(stored);
        }
      } catch (e) {
        console.warn('Erro ao ler localStorage', e);
      }
      localStorage.setItem('SASCOA_OS_DATABASE', JSON.stringify(DEFAULT_SASCOA_DATABASE));
      return DEFAULT_SASCOA_DATABASE;
    }

    function saveDatabase(db) {
      try {
        localStorage.setItem('SASCOA_OS_DATABASE', JSON.stringify(db));
      } catch (e) {
        console.warn('Erro ao salvar no localStorage', e);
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

      // Header Vehicle Info
      document.getElementById('plate-display').innerText = (data.plate || '---').toUpperCase();
      document.getElementById('os-badge').innerText = `O.S. #${data.osNumber || '0000-00'}`;
      document.getElementById('vehicle-year').innerText = data.year || '';
      document.getElementById('vehicle-title').innerText = data.model || 'Veículo';
      document.getElementById('vehicle-client-name').innerHTML = `<span class="material-symbols-outlined text-[16px]">person</span> Cliente: <strong class="text-on-surface">${data.clientName || 'Cliente Confidencial'}</strong>`;
      
      // LGPD Protected Info
      document.getElementById('lgpd-cpf').innerText = data.maskedCpf || '***.***.***-**';
      document.getElementById('lgpd-dob').innerText = data.maskedDob || '**/**/****';
      document.getElementById('last-update-time').innerText = `Atualizado em ${data.updatedAt || 'Recentemente'}`;
      document.getElementById('entry-symptoms').innerText = `"${data.symptoms || 'Aguardando parecer de entrada.'}"`;
      document.getElementById('eta-text').innerText = data.eta || 'A confirmar';

      // Status Pill
      const statusPill = document.getElementById('status-pill');
      const statusText = document.getElementById('status-pill-text');
      statusText.innerText = data.status || 'Em Atendimento';

      if (data.status === 'Pronto para Retirada') {
        statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-primary text-on-primary flex items-center gap-1.5 shadow-sm';
      } else if (data.status === 'Aguardando Peças') {
        statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-tertiary-fixed text-on-tertiary-fixed flex items-center gap-1.5 shadow-sm';
      } else {
        statusPill.className = 'px-3 py-1 rounded-full text-label-sm font-label-sm font-semibold bg-secondary-fixed text-on-secondary-fixed flex items-center gap-1.5 shadow-sm';
      }

      // Stepper Render
      updateStepperDisplay(data.stepIndex || 1);

      // Parts Decision Section Visibility & Content
      document.getElementById('part-item-title').innerText = data.partsRequired || 'Peças não especificadas';
      document.getElementById('part-item-price').innerText = formatMoney(data.partsCost);

      updateDecisionButtonsDisplay(data.partsDecision);

      // Financial Calculation
      updateFinancialSummary(data);

      // Timeline Render (RF05)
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
          // Completed
          node.classList.remove('opacity-50');
          iconContainer.className = 'w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md';
          iconContainer.innerHTML = '<span class="material-symbols-outlined text-[24px]">check</span>';
        } else if (i === activeStep) {
          // Active
          node.classList.remove('opacity-50');
          if (activeStep === 3) {
            iconContainer.className = 'w-12 h-12 rounded-full bg-tertiary text-on-tertiary ring-4 ring-tertiary-fixed flex items-center justify-center shadow-md';
            iconContainer.innerHTML = '<span class="material-symbols-outlined text-[24px] animate-pulse">pending</span>';
          } else {
            iconContainer.className = 'w-12 h-12 rounded-full bg-primary text-on-primary ring-4 ring-primary-fixed flex items-center justify-center shadow-md';
          }
          if (timeLabel) timeLabel.innerText = 'Etapa Ativa';
        } else {
          // Upcoming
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

      // Reset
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
      const total = labor + partsIncluded;

      document.getElementById('price-labor').innerText = formatMoney(labor);
      document.getElementById('price-parts').innerText = formatMoney(partsIncluded);
      document.getElementById('price-total').innerText = formatMoney(total);
    }

    // Render Timeline Items
    function renderTimeline(events) {
      const container = document.getElementById('timeline-events-container');
      if (!container || !events.length) return;

      container.innerHTML = events.map((item, idx) => `
        <div class="relative flex items-start gap-space-sm">
          <div class="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full ${idx === 0 ? 'bg-primary ring-4 ring-primary-fixed' : 'bg-secondary ring-4 ring-secondary-fixed'} shrink-0"></div>
          <div class="flex flex-col">
            <div class="flex items-center gap-space-xs flex-wrap">
              <span class="text-label-sm font-label-sm font-bold text-on-surface">${item.title}</span>
              <span class="text-[11px] text-on-surface-variant">${item.time}</span>
            </div>
            <p class="text-label-sm font-label-sm text-on-surface-variant mt-0.5">${item.desc}</p>
          </div>
        </div>
      `).join('');
    }

    // Action: Set Parts Decision (RF06)
    function setPartsDecision(choice) {
      if (!currentRecord) return;

      currentRecord.partsDecision = choice;
      
      // Update Database
      const db = getDatabase();
      db[currentRecord.plate] = currentRecord;
      saveDatabase(db);

      // Update UI
      updateDecisionButtonsDisplay(choice);
      updateFinancialSummary(currentRecord);

      if (choice === 'workshop') {
        showToast('Escolha registrada: Oficina autorizada a comprar as peças com garantia!');
      } else {
        showToast('Escolha registrada: Você fornecerá as peças para aplicação pelo técnico.');
      }
    }

    // Initialize App & Read Query Params
    function init() {
      const urlParams = new URLSearchParams(window.location.search);
      let plateParam = (urlParams.get('placa') || urlParams.get('plate') || '').trim().toUpperCase();
      const osParam = (urlParams.get('os') || '').trim();

      const db = getDatabase();

      // Find by plate or by OS or fallback to first
      let matchedKey = null;
      if (plateParam && db[plateParam]) {
        matchedKey = plateParam;
      } else if (osParam) {
        matchedKey = Object.keys(db).find(k => db[k].osNumber === osParam);
      }

      if (!matchedKey) {
        // Fallback default
        matchedKey = 'JKS4F55';
      }

      renderRecord(db[matchedKey]);

      // Quick Search Form Event
      const quickForm = document.getElementById('form-quick-search');
      if (quickForm) {
        quickForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const searched = (document.getElementById('input-quick-plate').value || '').trim().toUpperCase();
          if (!searched) return;

          if (db[searched]) {
            renderRecord(db[searched]);
            window.history.pushState({}, '', `status.html?placa=${searched}`);
            showToast(`Dados do veículo ${searched} carregados!`);
            document.getElementById('input-quick-plate').value = '';
          } else {
            showToast(`Placa ${searched} não localizada no sistema.`, 'warning');
          }
        });
      }
    }

    // Run on DOM Ready
    window.addEventListener('DOMContentLoaded', init);