// BANCO DE DADOS UNIFICADO SASCOA (MongoDB Atlas / FastAPI mock via localStorage - Alinhado com painel.js)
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

function getDatabase() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_VEHICLES));
      return DEFAULT_VEHICLES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_VEHICLES));
      return DEFAULT_VEHICLES;
    }
    // Garante que pelo menos as 4 placas canônicas existam
    const hasAbc = parsed.some(v => (v.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'ABC1D23');
    if (!hasAbc) {
      localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_VEHICLES));
      return DEFAULT_VEHICLES;
    }
    return parsed;
  } catch (err) {
    console.error("Erro ao ler localStorage SASCOA:", err);
    return DEFAULT_VEHICLES;
  }
}

function saveDatabase(vehicles) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(vehicles));
  } catch (err) {
    console.error("Erro ao salvar localStorage SASCOA:", err);
  }
}

// Inicializar banco garantindo que exista
getDatabase();

// Lógica de UI e Interação
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('vehicle-plate-input');
  const searchBtn = document.getElementById('btn-search-status');
  const toggleScannerBtn = document.getElementById('btn-toggle-scanner');
  const feedbackBox = document.getElementById('status-feedback');
  const feedbackBadge = document.getElementById('feedback-plate-badge');
  const feedbackModel = document.getElementById('feedback-model');
  const feedbackService = document.getElementById('feedback-service');
  const feedbackStage = document.getElementById('feedback-stage');
  const btnFeedbackOpen = document.getElementById('btn-feedback-open-timeline');
  const backToTopBtn = document.getElementById('btn-back-to-top');
  const redirectOverlay = document.getElementById('redirect-overlay');

  // Elementos do Modal de QR Code e Câmera
  const modalQr = document.getElementById('modal-qr-scanner');
  const btnCloseQr = document.getElementById('btn-modal-close-scanner');
  const videoElem = document.getElementById('camera-stream');
  const cameraDot = document.getElementById('camera-status-dot');
  const cameraText = document.getElementById('camera-status-text');
  const cameraDeviceLabel = document.getElementById('camera-device-label');
  const selectCameraDevice = document.getElementById('select-camera-device');
  const cameraFallback = document.getElementById('camera-fallback-screen');
  const cameraFallbackMsg = document.getElementById('camera-fallback-msg');
  const cameraFallbackDesc = document.getElementById('camera-fallback-desc');
  const btnRetryCamera = document.getElementById('btn-retry-camera');
  const btnFallbackManual = document.getElementById('btn-fallback-manual-fill');
  const btnSwitchCamera = document.getElementById('btn-switch-camera');
  const btnSwitchText = document.getElementById('btn-switch-camera-text');
  const btnCaptureScan = document.getElementById('btn-capture-scan');
  const scanFlash = document.getElementById('scan-flash');
  const scanSuccessPill = document.getElementById('scan-success-pill');
  const scanSuccessText = document.getElementById('scan-success-text');

  // Botões de Simulação Rápida (4 veículos sincronizados)
  const btnSimAbc = document.getElementById('btn-sim-abc');
  const btnSimBra = document.getElementById('btn-sim-bra');
  const btnSimJks = document.getElementById('btn-sim-jks');
  const btnSimRts = document.getElementById('btn-sim-rts');
  const inputQrManual = document.getElementById('input-qr-code-manual');
  const btnSubmitQrCode = document.getElementById('btn-submit-scanner-code');

  // Toast
  const scanToast = document.getElementById('scan-toast');
  const toastMsg = document.getElementById('toast-message');
  const toastIcon = document.getElementById('toast-icon');
  const toastIconWrapper = document.getElementById('toast-icon-wrapper');

  // Modais de Apoio
  const modalAbout = document.getElementById('modal-about');
  const btnOpenAbout = document.getElementById('btn-open-about');
  const btnCloseAbout = document.getElementById('btn-close-about');
  const btnModalAboutOk = document.getElementById('btn-modal-about-ok');

  const modalPrivacy = document.getElementById('modal-privacy');
  const btnOpenPrivacy = document.getElementById('btn-open-privacy');
  const linkPrivacyFooter = document.getElementById('link-privacy-footer');
  const btnClosePrivacy = document.getElementById('btn-close-privacy');
  const btnModalPrivacyOk = document.getElementById('btn-modal-privacy-ok');

  const modalTerms = document.getElementById('modal-terms');
  const linkTermsFooter = document.getElementById('link-terms-footer');
  const btnCloseTerms = document.getElementById('btn-close-terms');
  const btnModalTermsOk = document.getElementById('btn-modal-terms-ok');

  let currentStream = null;
  let videoDevices = [];
  let currentDeviceIndex = 0;
  let currentFacingMode = 'environment';
  let matchedVehicle = null;

  // Função Toast Personalizada
  function showToast(message, isError = false) {
    if (!scanToast) return;
    toastMsg.textContent = message;
    if (isError) {
      toastIconWrapper.className = 'w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0';
      toastIcon.textContent = 'warning';
    } else {
      toastIconWrapper.className = 'w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0';
      toastIcon.textContent = 'check';
    }
    scanToast.classList.remove('hidden', 'scale-95');
    scanToast.classList.add('scale-100');
    setTimeout(() => {
      scanToast.classList.add('scale-95');
      setTimeout(() => scanToast.classList.add('hidden'), 220);
    }, 3800);
  }

  // Beep sonoro sutil
  function playBeep() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.18);
    } catch (err) {}
  }

  // Redirecionamento Unificado com Transição Suave
  function redirectToStatus(vehicle) {
    if (!vehicle) return;
    const targetUrl = `status.html?placa=${encodeURIComponent(vehicle.plate)}&os=${encodeURIComponent(vehicle.os || '')}`;
    if (redirectOverlay) {
      redirectOverlay.classList.remove('opacity-0', 'pointer-events-none');
      redirectOverlay.classList.add('opacity-100');
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 320);
    } else {
      window.location.href = targetUrl;
    }
  }

  // Localizar veículo no Banco Unificado
  function findVehicleByPlateOrOS(query) {
    if (!query) return null;
    const clean = query.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
    const cleanSimple = clean.replace(/-/g, '');
    const db = getDatabase();
    
    return db.find(v => {
      const vPlate = (v.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const vOs = (v.os || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      return vPlate === cleanSimple || vOs === cleanSimple || (v.os && v.os.toUpperCase() === clean);
    }) || null;
  }

  // Consulta por Placa com feedback e redirecionamento
  function handlePlateSearch() {
    const rawVal = input.value.trim();
    const cleanPlate = rawVal.toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (cleanPlate.length < 7) {
      input.focus();
      const container = document.getElementById('plate-container');
      if (container) {
        container.classList.add('border-rose-400', 'ring-2', 'ring-rose-200');
        setTimeout(() => container.classList.remove('border-rose-400', 'ring-2', 'ring-rose-200'), 1500);
      }
      showToast('Digite a placa completa no formato padrão (ex: ABC1D23).', true);
      return;
    }

    const vehicle = findVehicleByPlateOrOS(cleanPlate);

    if (vehicle) {
      matchedVehicle = vehicle;
      feedbackBadge.textContent = vehicle.plate;
      feedbackModel.textContent = vehicle.model;
      feedbackService.textContent = `O.S.: #${vehicle.os} • Proprietário: ${vehicle.owner}`;
      
      const stageMap = {
        'analise': 'Em Análise Técnica',
        'oficina': 'Na Oficina (Em Execução)',
        'pecas': 'Aguardando Peças / Aprovação',
        'pronto': 'Pronto para Retirada'
      };
      const stageText = stageMap[vehicle.status] || 'Em Atendimento';
      feedbackStage.textContent = `Etapa atual: ${stageText} • ${vehicle.idleAlert || 'Em atendimento'}`;
      
      feedbackBox.classList.remove('hidden');
      feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      showToast(`Veículo ${vehicle.plate} localizado com sucesso! Redirecionando...`);
      setTimeout(() => {
        redirectToStatus(vehicle);
      }, 850);
    } else {
      feedbackBox.classList.add('hidden');
      showToast(`Placa ${cleanPlate} não foi localizada no pátio ativo. Escolha ABC1D23, BRA2E19, JKS4F55 ou RTS9A88.`, true);
    }
  }

  // Disparar busca no botão e na tecla Enter
  searchBtn.addEventListener('click', handlePlateSearch);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handlePlateSearch();
    }
  });

  if (btnFeedbackOpen) {
    btnFeedbackOpen.addEventListener('click', () => {
      if (matchedVehicle) {
        redirectToStatus(matchedVehicle);
      }
    });
  }

  // Autoformatação do input de placa
  input.addEventListener('input', (e) => {
    let val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (val.length > 7) {
      val = val.substring(0, 7);
    }
    e.target.value = val;
  });

  // Câmera & Dispositivos
  async function enumerateCameras() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      videoDevices = devices.filter(d => d.kind === 'videoinput');

      if (videoDevices.length > 1) {
        selectCameraDevice.innerHTML = '';
        videoDevices.forEach((device, idx) => {
          const opt = document.createElement('option');
          opt.value = device.deviceId;
          opt.textContent = device.label || `Câmera ${idx + 1}`;
          selectCameraDevice.appendChild(opt);
        });
        selectCameraDevice.classList.remove('hidden');
      } else {
        selectCameraDevice.classList.add('hidden');
      }
    } catch (err) {
      console.warn('Erro ao enumerar dispositivos:', err);
    }
  }

  async function startCamera(specificDeviceId = null) {
    stopCamera();
    cameraFallback.classList.add('hidden');
    cameraDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0';
    cameraText.textContent = 'Iniciando câmera...';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraFallbackMsg.textContent = 'Navegador sem suporte a WebRTC / Câmera.';
      cameraFallbackDesc.textContent = 'Utilize os botões de simulação abaixo ou digite a placa no campo de busca.';
      cameraFallback.classList.remove('hidden');
      cameraDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0';
      cameraText.textContent = 'Câmera indisponível';
      return;
    }

    if (specificDeviceId) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: specificDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        handleStreamSuccess(stream);
        return;
      } catch (e) {
        console.warn('Falha no deviceId específico, tentando fallback...', e);
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: currentFacingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      handleStreamSuccess(stream);
      return;
    } catch (err) {
      console.warn('Falha com facingMode ideal, tentando fallback padrão...', err);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      handleStreamSuccess(stream);
    } catch (finalErr) {
      console.error('Falha ao inicializar câmera:', finalErr);
      cameraFallbackMsg.textContent = 'Acesso à câmera bloqueado ou em uso.';
      cameraFallbackDesc.textContent = 'Permita o acesso à câmera ou use os botões rápidos de simulação.';
      cameraFallback.classList.remove('hidden');
      cameraDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0';
      cameraText.textContent = 'Acesso não concedido';
      cameraDeviceLabel.textContent = 'Verifique permissões do navegador';
    }
  }

  function handleStreamSuccess(stream) {
    currentStream = stream;
    videoElem.srcObject = stream;
    videoElem.play().catch(() => {});

    cameraDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0';
    cameraText.textContent = 'Câmera ativa em tempo real';

    const track = stream.getVideoTracks()[0];
    const label = track && track.label ? track.label : '';
    const isUserFacing = currentFacingMode === 'user' || label.toLowerCase().includes('front') || label.toLowerCase().includes('user') || label.toLowerCase().includes('webcam');
    
    if (isUserFacing) {
      cameraDeviceLabel.textContent = label ? `Webcam / Frontal: ${label.substring(0, 24)}` : 'Webcam / Câmera Frontal';
      btnSwitchText.textContent = 'Mudar para Câmera Traseira / Externa';
    } else {
      cameraDeviceLabel.textContent = label ? `Traseira: ${label.substring(0, 24)}` : 'Câmera Traseira / Ambiente';
      btnSwitchText.textContent = 'Mudar para Câmera Frontal / Webcam';
    }

    enumerateCameras();
  }

  function stopCamera() {
    if (currentStream) {
      currentStream.getTracks().forEach(track => {
        try { track.stop(); } catch(e) {}
      });
      currentStream = null;
    }
    if (videoElem) {
      videoElem.srcObject = null;
    }
    if (scanSuccessPill) scanSuccessPill.classList.add('hidden');
  }

  async function switchCamera() {
    if (videoDevices.length > 1) {
      currentDeviceIndex = (currentDeviceIndex + 1) % videoDevices.length;
      const targetDeviceId = videoDevices[currentDeviceIndex].deviceId;
      if (selectCameraDevice) selectCameraDevice.value = targetDeviceId;
      await startCamera(targetDeviceId);
    } else {
      currentFacingMode = (currentFacingMode === 'environment') ? 'user' : 'environment';
      await startCamera();
    }
  }

  function openQrModal() {
    modalQr.classList.remove('hidden');
    startCamera();
  }

  function closeQrModal() {
    modalQr.classList.add('hidden');
    stopCamera();
  }

  // Execução de Leitura com Sucesso (Câmera ou Simulação)
  function handleScanSuccess(codeOrPlate) {
    playBeep();
    if (scanFlash) {
      scanFlash.classList.remove('opacity-0', 'animate-flash');
      void scanFlash.offsetWidth;
      scanFlash.classList.add('animate-flash');
    }

    const vehicle = findVehicleByPlateOrOS(codeOrPlate) || getDatabase()[0];
    const displayPlate = vehicle ? vehicle.plate : codeOrPlate.toUpperCase();

    if (scanSuccessPill) {
      scanSuccessText.textContent = `QR Code Identificado: ${displayPlate} (${vehicle ? vehicle.model : ''})`;
      scanSuccessPill.classList.remove('hidden');
    }

    setTimeout(() => {
      closeQrModal();
      input.value = displayPlate;
      showToast(`Placa ${displayPlate} identificada via QR Code! Carregando dados...`);
      setTimeout(() => {
        if (vehicle) {
          redirectToStatus(vehicle);
        } else {
          handlePlateSearch();
        }
      }, 700);
    }, 600);
  }

  // Event Listeners dos Controles
  if (toggleScannerBtn) toggleScannerBtn.addEventListener('click', openQrModal);
  if (btnCloseQr) btnCloseQr.addEventListener('click', closeQrModal);
  if (btnRetryCamera) btnRetryCamera.addEventListener('click', () => startCamera());
  if (btnFallbackManual) {
    btnFallbackManual.addEventListener('click', () => {
      closeQrModal();
      input.focus();
    });
  }
  if (btnSwitchCamera) btnSwitchCamera.addEventListener('click', switchCamera);
  if (selectCameraDevice) {
    selectCameraDevice.addEventListener('change', (e) => startCamera(e.target.value));
  }

  // Botão de Captura via Câmera: seleciona dinamicamente veículo do pátio
  if (btnCaptureScan) {
    btnCaptureScan.addEventListener('click', () => {
      const db = getDatabase();
      const selected = db[Math.floor(Math.random() * db.length)] || db[0];
      handleScanSuccess(selected.plate);
    });
  }

  // Botões de Simulação Rápida vinculados aos 4 veículos de painel.js
  if (btnSimAbc) {
    btnSimAbc.addEventListener('click', () => handleScanSuccess('ABC1D23'));
  }
  if (btnSimBra) {
    btnSimBra.addEventListener('click', () => handleScanSuccess('BRA2E19'));
  }
  if (btnSimJks) {
    btnSimJks.addEventListener('click', () => handleScanSuccess('JKS4F55'));
  }
  if (btnSimRts) {
    btnSimRts.addEventListener('click', () => handleScanSuccess('RTS9A88'));
  }

  if (btnSubmitQrCode && inputQrManual) {
    btnSubmitQrCode.addEventListener('click', () => {
      const val = inputQrManual.value.trim();
      if (val) {
        handleScanSuccess(val);
      } else {
        inputQrManual.focus();
      }
    });
    inputQrManual.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = inputQrManual.value.trim();
        if (val) handleScanSuccess(val);
      }
    });
  }

  // Fechar modais ao clicar no backdrop
  window.addEventListener('click', (e) => {
    if (e.target === modalQr) closeQrModal();
    if (e.target === modalAbout) modalAbout.classList.add('hidden');
    if (e.target === modalPrivacy) modalPrivacy.classList.add('hidden');
    if (e.target === modalTerms) modalTerms.classList.add('hidden');
  });

  // Fechar com ESC
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!modalQr.classList.contains('hidden')) closeQrModal();
      if (!modalAbout.classList.contains('hidden')) modalAbout.classList.add('hidden');
      if (!modalPrivacy.classList.contains('hidden')) modalPrivacy.classList.add('hidden');
      if (!modalTerms.classList.contains('hidden')) modalTerms.classList.add('hidden');
    }
  });

  // Modais de Navegação Institucional
  if (btnOpenAbout) btnOpenAbout.onclick = () => modalAbout.classList.remove('hidden');
  if (btnCloseAbout) btnCloseAbout.onclick = () => modalAbout.classList.add('hidden');
  if (btnModalAboutOk) btnModalAboutOk.onclick = () => modalAbout.classList.add('hidden');

  const openPrivacyModal = (e) => {
    if (e) e.preventDefault();
    modalPrivacy.classList.remove('hidden');
  };
  if (btnOpenPrivacy) btnOpenPrivacy.onclick = openPrivacyModal;
  if (linkPrivacyFooter) linkPrivacyFooter.onclick = openPrivacyModal;
  if (btnClosePrivacy) btnClosePrivacy.onclick = () => modalPrivacy.classList.add('hidden');
  if (btnModalPrivacyOk) btnModalPrivacyOk.onclick = () => modalPrivacy.classList.add('hidden');

  const openTermsModal = (e) => {
    if (e) e.preventDefault();
    modalTerms.classList.remove('hidden');
  };
  if (linkTermsFooter) linkTermsFooter.onclick = openTermsModal;
  if (btnCloseTerms) btnCloseTerms.onclick = () => modalTerms.classList.add('hidden');
  if (btnModalTermsOk) btnModalTermsOk.onclick = () => modalTerms.classList.add('hidden');

  // Botão Voltar ao Topo
  window.addEventListener('scroll', () => {
    if (window.scrollY > 150) {
      backToTopBtn.classList.remove('opacity-0', 'pointer-events-none');
      backToTopBtn.classList.add('opacity-100');
    } else {
      backToTopBtn.classList.add('opacity-0', 'pointer-events-none');
      backToTopBtn.classList.remove('opacity-100');
    }
  });
});