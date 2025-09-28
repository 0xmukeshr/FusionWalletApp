import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ethers, isAddress } from 'ethers';

// Types
interface WalletData {
  ethAddress: string;
  ethPrivateKey: string;
}

interface BridgeContextType {
  // Wallet state
  isConnected: boolean;
  walletData: WalletData | null;
  
  // Loading states
  isLockingETH: boolean;
  
  // Bridge functions
  lockETHTokens: (amount: string,toAddress: string) => Promise<string | null>;
  
  getAvailableLiquidity: () => Promise<string | null>;
  getContractBalance: () => Promise<string | null>;
  
  // Transaction history
  transactions: Transaction[];
  addTransaction: (tx: Transaction) => void;
}

interface Transaction {
  id: string;
  hash: string;
  type: 'lock_eth';
  amount: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  sourceChain: 'ethereum';
  targetChain: 'tron';
}

// Constants
const BRIDGE_VAULT_ADDRESS = "0x547D7eA0270A66bc5411F35785Ed5e33674AA354";
const ETH_RPC_URL = "https://sepolia.infura.io/v3/ac6e626c10c0408993e1f9dc777bbd18";

// ABIs
const ETH_ABI = [
  {
    type: "function",
    name: "lockTokens",
    inputs: [
      { name: "amount", type: "uint256", internalType: "uint256" },
      { name: "nonce", type: "uint256", internalType: "uint256" },
      { name: "targetChainId", type: "uint256", internalType: "uint256" },
      { name: "to", type: "uint256", internalType: "uint256" },
    ],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "getAvailableLiquidity",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getContractBalance",
    inputs: [],
    outputs: [{ name: "", type: "uint256", internalType: "uint256" }],
    stateMutability: "view",
  }
];


// Create Context
const BridgeContext = createContext<BridgeContextType | undefined>(undefined);

// Provider Component
export const BridgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [isLockingETH, setIsLockingETH] = useState<boolean>(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Initialize providers
  const ethProvider = new ethers.JsonRpcProvider(ETH_RPC_URL);

  // Load wallet data from memory on mount
  useEffect(() => {
    const stored = localStorage.getItem('walletData');
    if (stored) {
      const data = JSON.parse(stored); 
      
      setWalletData({
        ethAddress: data.ethAddress,
        ethPrivateKey: data.ethPrivateKey,
      });
      console.log("from bridge context ",walletData);
      setIsConnected(true);
    }
  }, []);

  // Utility functions
  const getRandomNonce = (): BigInt => {
    return BigInt(Date.now() + Math.floor(Math.random() * 1000));
  };

  const addTransaction = useCallback((tx: Transaction) => {
    setTransactions(prev => [tx, ...prev]);
  }, []);

  
 

  // Ethereum functions
  const lockETHTokens = useCallback(async (amount: string,toAddress: string): Promise<string | null> => {
    if (!walletData) {
      throw new Error('Wallet not loaded');
    }

    setIsLockingETH(true);
    try {
      const wallet = new ethers.Wallet(walletData.ethPrivateKey, ethProvider);
      const signer = wallet.connect(ethProvider);
      const bridgeVaultContract = new ethers.Contract(BRIDGE_VAULT_ADDRESS, ETH_ABI, signer);

      const nonce = getRandomNonce();
      const amountWei = ethers.parseEther(amount);

      const tx = await bridgeVaultContract.lockTokens(
        amountWei,
        nonce,
        11155111,  
        toAddress,
        { value: amountWei }
      );

      const transaction: Transaction = {
        id: Date.now().toString(),
        hash: tx.hash,
        type: 'lock_eth',
        amount,
        timestamp: Date.now(),
        status: 'pending',
        sourceChain: 'ethereum',
        targetChain: 'tron'
      };

      addTransaction(transaction);

      console.log("Lock Tokens TX hash:", tx.hash);
      await tx.wait();
      console.log("Lock tokens transaction confirmed");

      // Update transaction status
      setTransactions(prev => 
        prev.map(t => t.id === transaction.id ? { ...t, status: 'confirmed' } : t)
      );

      return tx.hash;
    } catch (error) {
      console.error('Error locking ETH tokens:', error);
      throw error;
    } finally {
      setIsLockingETH(false);
    }
  }, [walletData, ethProvider, addTransaction]);


  // Utility functions
  const getAvailableLiquidity = useCallback(async (): Promise<string | null> => {
    if (!walletData) return null;

    try {
      const wallet = new ethers.Wallet(walletData.ethPrivateKey, ethProvider);
      const bridgeVaultContract = new ethers.Contract(BRIDGE_VAULT_ADDRESS, ETH_ABI, wallet);
      const liquidity = await bridgeVaultContract.getAvailableLiquidity();
      return ethers.formatEther(liquidity);
    } catch (error) {
      console.error('Error getting available liquidity:', error);
      return null;
    }
  }, [walletData, ethProvider]);

  const getContractBalance = useCallback(async (): Promise<string | null> => {
    if (!walletData) return null;

    try {
      const wallet = new ethers.Wallet(walletData.ethPrivateKey, ethProvider);
      const bridgeVaultContract = new ethers.Contract(BRIDGE_VAULT_ADDRESS, ETH_ABI, wallet);
      const balance = await bridgeVaultContract.getContractBalance();
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('Error getting contract balance:', error);
      return null;
    }
  }, [walletData, ethProvider]);

  const contextValue: BridgeContextType = {
    // State
    isConnected,
    walletData,
    isLockingETH,
    
    // Functions
    lockETHTokens,
    getAvailableLiquidity,
    getContractBalance,
    
    // Transactions
    transactions,
    addTransaction
  };

  return (
    <BridgeContext.Provider value={contextValue}>
      {children}
    </BridgeContext.Provider>
  );
};

// Custom hook to use the bridge context
export const useBridge = (): BridgeContextType => {
  const context = useContext(BridgeContext);
  if (context === undefined) {
    throw new Error('useBridge must be used within a BridgeProvider');
  }
  return context;
};

