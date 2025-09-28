export type NetworkType = 'ethereum' | 'tron';

export interface Transaction {
  hash: string;
  amount: string;
  to: string;
  from: string;
  timestamp: number;
  status: 'pending' | 'completed' | 'failed';
  type: 'send' | 'receive';
}

export interface WalletData {
  ethAddress: string;
  tronAddress: string;
  tronPublicKey?: string;
  tronPrivateKey?: string;
  encryptedMnemonic?: string;
  mnemonic?: string;
}
