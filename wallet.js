const BSC_NETWORKS = {
  testnet: {
    name: "BSC Testnet",
    chainId: 97,
    rpcUrl: "https://data-seed-prebsc-1-s1.binance.org:8545/",
    explorer: "https://testnet.bscscan.com"
  },
  mainnet: {
    name: "BNB Smart Chain",
    chainId: 56,
    rpcUrl: "https://bsc-dataseed.binance.org/",
    explorer: "https://bscscan.com"
  }
};

const STORAGE_KEY_MNEMONIC = "bsc_super_wallet_mnemonic_v1";

class BscWalletEngine {
  constructor(networkKey = "testnet") {
    this.setNetwork(networkKey);
    this.wallet = null;
  }

  setNetwork(networkKey) {
    this.network = BSC_NETWORKS[networkKey] || BSC_NETWORKS.testnet;
    this.provider = new ethers.JsonRpcProvider(this.network.rpcUrl, this.network.chainId);
    if (this.wallet) {
      this.wallet = this.wallet.connect(this.provider);
    }
  }

  createNewWallet() {
    const randomWallet = ethers.Wallet.createRandom();
    const mnemonic = randomWallet.mnemonic.phrase;
    this.loadFromMnemonic(mnemonic);
    return {
      address: this.wallet.address,
      mnemonic
    };
  }

  loadFromMnemonic(phrase) {
    const cleaned = phrase.trim().replace(/\s+/g, " ");
    const hdWallet = ethers.Wallet.fromPhrase(cleaned);
    this.wallet = hdWallet.connect(this.provider);
    localStorage.setItem(STORAGE_KEY_MNEMONIC, cleaned);
    return {
      address: this.wallet.address,
      mnemonic: cleaned
    };
  }

  restoreSavedWallet() {
    const saved = localStorage.getItem(STORAGE_KEY_MNEMONIC);
    if (!saved) return null;
    return this.loadFromMnemonic(saved);
  }

  getSavedMnemonic() {
    return localStorage.getItem(STORAGE_KEY_MNEMONIC) || "";
  }

  clearSavedWallet() {
    localStorage.removeItem(STORAGE_KEY_MNEMONIC);
    this.wallet = null;
  }

  getAddress() {
    return this.wallet ? this.wallet.address : "";
  }

  async getBalanceBnb() {
    if (!this.wallet) throw new Error("Chưa mở ví.");
    const wei = await this.provider.getBalance(this.wallet.address);
    return Number(ethers.formatEther(wei)).toFixed(4);
  }

  async sendBnb(toAddress, amountBnb) {
    if (!this.wallet) throw new Error("Chưa mở ví.");
    if (!ethers.isAddress(toAddress)) {
      throw new Error("Địa chỉ người nhận không hợp lệ.");
    }
    const parsedAmount = Number(amountBnb);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      throw new Error("Số lượng BNB phải lớn hơn 0.");
    }

    const tx = await this.wallet.sendTransaction({
      to: toAddress.trim(),
      value: ethers.parseEther(String(amountBnb))
    });
    const receipt = await tx.wait();
    return {
      hash: tx.hash,
      blockNumber: receipt.blockNumber,
      explorerUrl: `${this.network.explorer}/tx/${tx.hash}`
    };
  }
}

window.BscWalletEngine = BscWalletEngine;
window.BSC_NETWORKS = BSC_NETWORKS;
