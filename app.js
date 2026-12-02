const engine = new window.BscWalletEngine("testnet");

const els = {
  networkBadge: document.getElementById("networkBadge"),
  onboardingView: document.getElementById("onboardingView"),
  walletView: document.getElementById("walletView"),
  createWalletBtn: document.getElementById("createWalletBtn"),
  importWalletBtn: document.getElementById("importWalletBtn"),
  mnemonicInput: document.getElementById("mnemonicInput"),
  walletAddress: document.getElementById("walletAddress"),
  copyAddressBtn: document.getElementById("copyAddressBtn"),
  balanceValue: document.getElementById("balanceValue"),
  refreshBalanceBtn: document.getElementById("refreshBalanceBtn"),
  seedBackupBox: document.getElementById("seedBackupBox"),
  seedPhraseDisplay: document.getElementById("seedPhraseDisplay"),
  showSeedBtn: document.getElementById("showSeedBtn"),
  hideSeedBtn: document.getElementById("hideSeedBtn"),
  recipientInput: document.getElementById("recipientInput"),
  amountInput: document.getElementById("amountInput"),
  sendBtn: document.getElementById("sendBtn"),
  miniAppButtons: document.getElementById("miniAppButtons"),
  miniAppStage: document.getElementById("miniAppStage"),
  statusBox: document.getElementById("statusBox"),
  resetWalletBtn: document.getElementById("resetWalletBtn")
};

const MINI_APPS = [
  {
    id: "dex-swap",
    title: "DEX Swap",
    render: (ctx) => `
      <strong>DEX Swap (BSC Testnet)</strong>
      <p>Ví đang kết nối: <code>${ctx.address.slice(0, 8)}...${ctx.address.slice(-6)}</code></p>
      <p>Sẵn sàng gắn Router PancakeSwap để hoán đổi BNB sang token BEP-20.</p>
    `
  },
  {
    id: "marketplace",
    title: "Marketplace",
    render: (ctx) => `
      <strong>Marketplace</strong>
      <p>Số dư hiện tại: <strong>${ctx.balance} BNB</strong>.</p>
      <p>Mô-đun trưng bày sản phẩm/NFT và thanh toán trực tiếp qua ví non-custodial.</p>
    `
  },
  {
    id: "contacts",
    title: "Danh bạ P2P",
    render: () => `
      <strong>Danh bạ P2P nhanh</strong>
      <p>Bấm chọn địa chỉ mẫu để điền nhanh vào ô chuyển BNB:</p>
      <button type="button" class="btn small" id="fillSampleRecipientBtn">Điền địa chỉ mẫu</button>
    `
  }
];

function setStatus(message, type = "") {
  els.statusBox.textContent = message;
  els.statusBox.className = `status-box ${type}`.trim();
  els.statusBox.classList.remove("hidden");
}

function clearStatus() {
  els.statusBox.classList.add("hidden");
  els.statusBox.textContent = "";
}

async function refreshBalance() {
  try {
    els.refreshBalanceBtn.disabled = true;
    const bal = await engine.getBalanceBnb();
    els.balanceValue.textContent = `${bal} BNB`;
    return bal;
  } catch (err) {
    setStatus(`Không lấy được số dư: ${err.message}`, "error");
    return "0.0000";
  } finally {
    els.refreshBalanceBtn.disabled = false;
  }
}

async function renderMiniApps() {
  const currentBalance = els.balanceValue.textContent.replace(" BNB", "") || "0.0000";
  const ctx = {
    address: engine.getAddress(),
    balance: currentBalance
  };

  els.miniAppButtons.innerHTML = "";
  MINI_APPS.forEach((app) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn secondary";
    btn.textContent = app.title;
    btn.addEventListener("click", () => {
      els.miniAppStage.innerHTML = app.render(ctx);
      els.miniAppStage.classList.remove("hidden");

      const sampleBtn = document.getElementById("fillSampleRecipientBtn");
      if (sampleBtn) {
        sampleBtn.addEventListener("click", () => {
          els.recipientInput.value = "0x000000000000000000000000000000000000dEaD";
          setStatus("Đã điền địa chỉ nhận mẫu vào ô Chuyển BNB.", "success");
        });
      }
    });
    els.miniAppButtons.appendChild(btn);
  });
}

async function openWalletUI(showSeedInitially = false) {
  els.networkBadge.textContent = engine.network.name;
  els.onboardingView.classList.add("hidden");
  els.walletView.classList.remove("hidden");
  els.walletAddress.textContent = engine.getAddress();

  if (showSeedInitially) {
    els.seedPhraseDisplay.textContent = engine.getSavedMnemonic();
    els.seedBackupBox.classList.remove("hidden");
  } else {
    els.seedBackupBox.classList.add("hidden");
  }

  await refreshBalance();
  await renderMiniApps();
}

els.createWalletBtn.addEventListener("click", async () => {
  clearStatus();
  engine.createNewWallet();
  await openWalletUI(true);
  setStatus("Đã tạo ví mới. Hãy lưu lại cụm 12 từ ở nơi an toàn.", "success");
});

els.importWalletBtn.addEventListener("click", async () => {
  clearStatus();
  try {
    engine.loadFromMnemonic(els.mnemonicInput.value);
    els.mnemonicInput.value = "";
    await openWalletUI(false);
    setStatus("Đã khôi phục ví thành công.", "success");
  } catch (err) {
    setStatus(`Cụm 12 từ không hợp lệ: ${err.message}`, "error");
  }
});

els.copyAddressBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(engine.getAddress());
    setStatus("Đã sao chép địa chỉ ví.", "success");
  } catch {
    setStatus("Không thể sao chép tự động, hãy bôi đen địa chỉ để copy.", "error");
  }
});

els.refreshBalanceBtn.addEventListener("click", async () => {
  await refreshBalance();
  if (!els.miniAppStage.classList.contains("hidden")) {
    await renderMiniApps();
  }
});

els.showSeedBtn.addEventListener("click", () => {
  els.seedPhraseDisplay.textContent = engine.getSavedMnemonic();
  els.seedBackupBox.classList.remove("hidden");
});

els.hideSeedBtn.addEventListener("click", () => {
  els.seedBackupBox.classList.add("hidden");
});

els.sendBtn.addEventListener("click", async () => {
  clearStatus();
  const to = els.recipientInput.value.trim();
  const amt = els.amountInput.value.trim();

  try {
    els.sendBtn.disabled = true;
    setStatus("Đang gửi giao dịch lên BSC Testnet...");
    const result = await engine.sendBnb(to, amt);
    els.amountInput.value = "";
    await refreshBalance();
    setStatus(`Thành công! Tx: ${result.hash}`, "success");
  } catch (err) {
    setStatus(`Gửi thất bại: ${err.message}`, "error");
  } finally {
    els.sendBtn.disabled = false;
  }
});

els.resetWalletBtn.addEventListener("click", () => {
  engine.clearSavedWallet();
  els.walletView.classList.add("hidden");
  els.onboardingView.classList.remove("hidden");
  els.miniAppStage.classList.add("hidden");
  clearStatus();
});

if (engine.restoreSavedWallet()) {
  openWalletUI(false);
}
