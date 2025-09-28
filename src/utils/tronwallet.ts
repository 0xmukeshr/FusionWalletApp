// TRON SHASTA TESTNET WALLET
// Install: npm install tronweb @types/tronweb bip39 @scure/bip32 @scure/bip39

import TronWeb from 'tronweb';
import * as bip39 from 'bip39';
import { HDKey } from '@scure/bip32';
import { mnemonicToSeedSync } from '@scure/bip39';
import { HDNodeWallet, Mnemonic } from 'ethers';

// Use Buffer from global scope (polyfilled by Vite)
declare const Buffer: any;


interface ShastaWalletInfo {
  address: string;
  privateKey: string;
  publicKey: string;
  hexAddress: string;
}

interface ShastaTransactionResult {
  txid: string;
  result: boolean;
  transaction: any;
  explorerUrl: string;
}

export class TronShastaWallet {
  private tronWeb: any;
  private walletInfo: ShastaWalletInfo | null = null;

  constructor() {
    // Shasta testnet - NO API KEY REQUIRED! 
    this.tronWeb = new TronWeb({
      fullHost: 'https://api.shasta.trongrid.io',
      headers: {} // No API key needed for Shasta testnet
    });
  }

  /**
   * Import wallet from your existing ETH/StarkNet mnemonic
   */
  async importFromMnemonic(mnemonic: string, accountIndex: number = 0): Promise<ShastaWalletInfo> {
    try {
      if (!bip39.validateMnemonic(mnemonic)) {
        throw new Error('Invalid mnemonic phrase');
      }

      // Generate seed from mnemonic
      const seed = mnemonicToSeedSync(mnemonic);
      const hdKey = HDKey.fromMasterSeed(seed);
      
      // TRON derivation path: m/44'/195'/0'/0/{accountIndex}
      const derivationPath = `m/44'/195'/0'/0/${accountIndex}`;
      const derivedKey = hdKey.derive(derivationPath);

      if (!derivedKey.privateKey) {
        throw new Error('Failed to derive private key');
      }

      const privateKey = Buffer.from(derivedKey.privateKey).toString('hex');
      
      // Set private key in TronWeb
      this.tronWeb.setPrivateKey(privateKey);

      // Get address info
      const address = this.tronWeb.address.fromPrivateKey(privateKey);
      
      // Get public key from HD key derivation
      const publicKey = derivedKey.publicKey ? Buffer.from(derivedKey.publicKey).toString('hex') : privateKey + 'pub';

      this.walletInfo = {
        address: address,
        privateKey: privateKey,
        publicKey: publicKey,
        hexAddress: this.tronWeb.address.toHex(address)
      };

      return this.walletInfo;
    } catch (error) {
      throw new Error(`Failed to import from mnemonic: ${error}`);
    }
  }

  /**
   * Create new wallet with mnemonic (compatible with ETH/StarkNet)
   */
  async createWalletFromMnemonic(mnemonic?: string, accountIndex: number = 0): Promise<{ walletInfo: ShastaWalletInfo; mnemonic: string }> {
    try {
      const finalMnemonic = mnemonic || bip39.generateMnemonic();
      const walletInfo = await this.importFromMnemonic(finalMnemonic, accountIndex);
      
      return {
        walletInfo,
        mnemonic: finalMnemonic
      };
    } catch (error) {
      throw new Error(`Failed to create wallet from mnemonic: ${error}`);
    }
  }

  /**
   * Get Shasta testnet TRX balance
   */
  async getBalance(address?: string): Promise<number> {
    try {
      const targetAddress = address || this.walletInfo?.address;
      if (!targetAddress) {
        throw new Error('No address provided and no wallet loaded');
      }

      const balance = await this.tronWeb.trx.getBalance(targetAddress);
      return this.tronWeb.fromSun(balance); // Convert from Sun to TRX
    } catch (error) {
      throw new Error(`Failed to get balance: ${error}`);
    }
  }

  /**
   * Send Shasta testnet TRX
   */
  async sendTRX(toAddress: string, amount: number): Promise<ShastaTransactionResult> {
    try {
      if (!this.walletInfo) {
        throw new Error('No wallet loaded');
      }

      const transaction = await this.tronWeb.transactionBuilder.sendTrx(
        toAddress,
        this.tronWeb.toSun(amount),
        this.walletInfo.address
      );

      const signedTransaction = await this.tronWeb.trx.sign(transaction);
      const result = await this.tronWeb.trx.sendRawTransaction(signedTransaction);

      return {
        txid: result.txid,
        result: result.result,
        transaction: result.transaction,
        explorerUrl: `https://shasta.tronscan.org/#/transaction/${result.txid}`
      };
    } catch (error) {
      throw new Error(`Failed to send TRX: ${error}`);
    }
  }

  /**
   * Get TRC20 token balance on Shasta
   */
  async getTokenBalance(tokenContract: string, address?: string): Promise<number> {
    try {
      const targetAddress = address || this.walletInfo?.address;
      if (!targetAddress) {
        throw new Error('No address provided and no wallet loaded');
      }

      const contract = await this.tronWeb.contract().at(tokenContract);
      const balance = await contract.balanceOf(targetAddress).call();
      const decimals = await contract.decimals().call();
      
      return balance / Math.pow(10, decimals);
    } catch (error) {
      throw new Error(`Failed to get token balance: ${error}`);
    }
  }

  /**
   * Send TRC20 tokens on Shasta with proper validation
   */
  async sendToken(
    tokenContract: string,
    toAddress: string,
    amount: number
  ): Promise<ShastaTransactionResult> {
    try {
      if (!this.walletInfo) {
        throw new Error('No wallet loaded');
      }

      console.log(`Attempting to send ${amount} tokens from ${tokenContract} to ${toAddress}`);

      // Validate recipient address
      if (!this.tronWeb.isAddress(toAddress)) {
        throw new Error('Invalid recipient address');
      }

      const contract = await this.tronWeb.contract().at(tokenContract);
      
      // Get token info
      const decimals = await contract.decimals().call();
      const symbol = await contract.symbol().call();
      console.log(`Token info - Symbol: ${symbol}, Decimals: ${decimals}`);
      
      // Check current balance before sending
      const currentBalance = await contract.balanceOf(this.walletInfo.address).call();
      const balanceInTokens = currentBalance / Math.pow(10, decimals);
      console.log(`Current balance: ${balanceInTokens} ${symbol}`);
      
      if (balanceInTokens < amount) {
        throw new Error(`Insufficient balance. Have ${balanceInTokens} ${symbol}, trying to send ${amount}`);
      }

      const adjustedAmount = Math.floor(amount * Math.pow(10, decimals));
      console.log(`Adjusted amount (with decimals): ${adjustedAmount}`);

      // Build transaction
      const functionSelector = 'transfer(address,uint256)';
      const parameter = [
        { type: 'address', value: toAddress },
        { type: 'uint256', value: adjustedAmount }
      ];

      const transaction = await this.tronWeb.transactionBuilder.triggerSmartContract(
        tokenContract,
        functionSelector,
        {
          feeLimit: 50000000, // 50 TRX fee limit (reduced from 100 TRX)
          callValue: 0
        },
        parameter,
        this.walletInfo.address
      );

      if (!transaction.result || !transaction.result.result) {
        throw new Error(`Transaction build failed: ${transaction.result?.message || 'Unknown error'}`);
      }

      // Sign and send transaction
      const signedTransaction = await this.tronWeb.trx.sign(transaction.transaction);
      const result = await this.tronWeb.trx.sendRawTransaction(signedTransaction);

      console.log('Transaction result:', result);

      if (!result.result) {
        throw new Error(`Transaction failed: ${result.message || 'Unknown error'}`);
      }

      return {
        txid: result.txid,
        result: result.result,
        transaction: result.transaction,
        explorerUrl: `https://shasta.tronscan.org/#/transaction/${result.txid}`
      };
    } catch (error) {
      console.error('Token send error:', error);
      throw new Error(`Failed to send token: ${error}`);
    }
  }

  /**
   * Get transaction details
   */
  async getTransaction(txid: string): Promise<any> {
    try {
      const transaction = await this.tronWeb.trx.getTransaction(txid);
      return transaction;
    } catch (error) {
      throw new Error(`Failed to get transaction: ${error}`);
    }
  }

  /**
   * Get account information
   */
  async getAccountInfo(address?: string): Promise<any> {
    try {
      const targetAddress = address || this.walletInfo?.address;
      if (!targetAddress) {
        throw new Error('No address provided and no wallet loaded');
      }

      const account = await this.tronWeb.trx.getAccount(targetAddress);
      return account;
    } catch (error) {
      throw new Error(`Failed to get account info: ${error}`);
    }
  }

  /**
   * Sign message
   */
  async signMessage(message: string): Promise<string> {
    try {
      if (!this.walletInfo) {
        throw new Error('No wallet loaded');
      }

      const signature = await this.tronWeb.trx.signMessageV2(message);
      return signature;
    } catch (error) {
      throw new Error(`Failed to sign message: ${error}`);
    }
  }

  /**
   * Get wallet info
   */
  getWalletInfo(): ShastaWalletInfo | null {
    return this.walletInfo;
  }

  /**
   * Check if address is valid
   */
  isValidAddress(address: string): boolean {
    return this.tronWeb.isAddress(address);
  }

  /**
   * Get Shasta faucet info
   */
  getFaucetInfo(): { faucetUrl: string; explorerUrl: string; message: string } {
    const address = this.walletInfo?.address;
    return {
      faucetUrl: 'https://www.trongrid.io/shasta',
      explorerUrl: 'https://shasta.tronscan.org',
      message: address 
        ? `Visit faucet to get free testnet TRX for address: ${address}`
        : 'Load wallet first to get address for faucet'
    };
  }
}

// Common Shasta testnet token contracts
export const SHASTA_TOKENS = {
  // USDT on Shasta testnet
  USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
  // USDC on Shasta testnet (correct contract address)
  USDC: 'TSdZwNqpHofzP6BsBKGQUWdBeJphLmF6id', // Real USDC contract on Shasta testnet
  // You can add more test tokens here or deploy your own
};

// Mainnet token contracts (for reference/future use)
export const MAINNET_TOKENS = {
  // USDT on Tron mainnet
  USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
  // USDC on Tron mainnet
  USDC: 'TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8', // Real USDC contract on Tron mainnet
};

// Factory for easy creation
export class TronShastaFactory {
  /**
   * Create Shasta testnet wallet
   */
  static create(): TronShastaWallet {
    return new TronShastaWallet();
  }
}

// Updated wallet functions to match the original API
export async function GenerateMnemonic(): Promise<string | undefined> {
  const wallet = HDNodeWallet.createRandom();
  const mnemonicPhrase = wallet.mnemonic?.phrase;
  return mnemonicPhrase;
}

export async function CreateWallet(mnemonic: string) {
  const Newmnemonic = Mnemonic.fromPhrase(mnemonic);
  const hdWallet = HDNodeWallet.fromMnemonic(Newmnemonic, "m/44'/60'/0'/0/0");
  let privateKey = hdWallet.privateKey;
  privateKey = privateKey.startsWith("0x") ? privateKey.slice(2) : privateKey;

  const { tronAddress, tronPublicKey, tronPrivateKey } = await CreateTronKeys(privateKey, mnemonic);
  
  return {
    ethAddress: hdWallet.address,
    tronAddress: tronAddress,
    tronPublicKey: tronPublicKey,
    ethPrivateKey: privateKey,
    tronPrivateKey: tronPrivateKey,
  };
}

export async function CreateTronKeys(privateKey: string, mnemonic: string) {
  const wallet = TronShastaFactory.create();
  const walletInfo = await wallet.importFromMnemonic(mnemonic, 0);
  
  return {
    tronAddress: walletInfo.address,
    tronPublicKey: walletInfo.publicKey,
    tronPrivateKey: walletInfo.privateKey,
  };
}

export async function deployTronAccount() {
  const wallet = localStorage.getItem("walletData");
  const parsed = await JSON.parse(wallet || "");

  const TRON_PUBLIC_KEY = parsed.tronPublicKey;
  const ACCOUNT_ADDRESS = parsed.tronAddress;
  const TRON_PRIVATE_KEY = parsed.tronPrivateKey;
  
  console.log(
    TRON_PUBLIC_KEY,
    "Account",
    ACCOUNT_ADDRESS,
    "Privatekey",
    TRON_PRIVATE_KEY
  );
  
  console.log("checking account status..");
  
  const tronWallet = TronShastaFactory.create();
  await tronWallet.importFromMnemonic(parsed.mnemonic || '', 0);
  
  try {
    const accountInfo = await tronWallet.getAccountInfo(ACCOUNT_ADDRESS);
    const isDeployed = !!accountInfo.create_time;
    
    if (isDeployed) {
      console.log("✅ Tron account already active:", ACCOUNT_ADDRESS);
      return 'already_deployed';
    } else {
      console.log("⏳ Tron account needs funding from faucet:", ACCOUNT_ADDRESS);
      return 'needs_funding';
    }
  } catch (error) {
    console.log("⏳ Tron account not yet created - needs funding:", ACCOUNT_ADDRESS);
    return 'needs_funding';
  }
}

export async function isAccountDeployed(address: string): Promise<boolean> {
  try {
    const tronWallet = TronShastaFactory.create();
    const accountInfo = await tronWallet.getAccountInfo(address);
    return !!accountInfo.create_time;
  } catch (error: any) {
    console.log("Not deployed or funded");
    return false;
  }
}
export function shortenAddress(address: string | null) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatBalance(balance: string | number | undefined | null) {
  const parsed = parseFloat(balance as string);
  if (isNaN(parsed)) return "0.00";
  return parsed.toFixed(4); // or however many decimals you want
}

