"use client";
import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  SetStateAction,
  Dispatch,
  useEffect,
} from "react";
import { GenerateMnemonic, CreateWallet, TronShastaFactory, SHASTA_TOKENS } from "../utils/tronwallet";
import { NetworkType } from "../types";
import { ethers } from "ethers";
import { useNameService } from "./NameserviceContext";

// Sepolia USDC configuration
const SEPOLIA_USDC_ADDRESS = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";
const SEPOLIA_RPC_ENDPOINTS = [
  "https://ethereum-sepolia-rpc.publicnode.com",
  "https://rpc.ankr.com/eth_sepolia",
  "https://sepolia.gateway.fm",
  "https://ethereum-sepolia.blockpi.network/v1/rpc/public",
];

// Minimal ERC20 ABI for balance and metadata
const ERC20_MIN_ABI = [
  {
    constant: true,
    inputs: [{ name: "_owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "balance", type: "uint256" }],
    payable: false,
    stateMutability: "view",
    type: "function",
  },
  {
    constant: true,
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    payable: false,
    stateMutability: "view",
    type: "function",
  },
  {
    constant: true,
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    payable: false,
    stateMutability: "view",
    type: "function",
  },
];

// Tron Shasta testnet configuration
const TRON_SHASTA_RPC = "https://api.shasta.trongrid.io";

// Create TronWeb instance for Shasta testnet
const tronShastaProvider = TronShastaFactory.create();

interface WalletContextType {
  isInitialized: boolean | null;
  selectedNetwork: NetworkType;
  setSelectedNetwork: Dispatch<SetStateAction<NetworkType>>;
  ethAddress: string | null;
  tronAddress: string | null;
  tronPublicKey: string | null;
  ethBalance: string;
  ethBalanceInUSD: string;
  tronBalance: string;
  tronBalanceInUSD: string;
  usdcBalance: string;
  mnemonic: string | null;
  isLoadingBalance: boolean;
  checkWalletExists: () => void;
  createNewWallet: () => Promise<string>;
  importWallet: (mnemonic: string) => Promise<boolean>;
  switchNetwork: (network: NetworkType) => void;
  getBalance: (selectedNetwork: string) => Promise<void>;
  getUSDCBalance: (network: NetworkType) => Promise<void>;
  addFunds: () => void;
  sendUSDC: (toAddress: string, amount: string) => Promise<string>;
  estimateEthGas: (to: string, amount: string) => Promise<any>;
  estimateTronGas: (to: string, amount: string) => Promise<any>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isInitialized, setIsInitialized] = useState<boolean | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkType>("tron"); // Default to tron since it has mock balance
  const [ethAddress, setEthAddress] = useState<string | null>(null);
  const [tronAddress, setTronAddress] = useState<string | null>(null);
  const [tronPublicKey, setTronPublicKey] = useState<string | null>(null);
  const [ethBalance, setEthBalance] = useState<string>("0");
  const [ethBalanceInUSD, setEthBalanceInUSD] = useState<string>("0");
  const [tronBalance, setTronBalance] = useState<string>("0");
  const [tronBalanceInUSD, setTronBalanceInUSD] = useState<string>("0");
  
  // Separate USDC balances for each network
  const [ethUsdcBalance, setEthUsdcBalance] = useState<string>("0");
  const [tronUsdcBalance, setTronUsdcBalance] = useState<string>("0"); // Default mock balance
  const [isLoadingBalance, setIsLoadingBalance] = useState<boolean>(false);
  
  const [mnemonic, setMnemonic] = useState<string | null>(null);

  // Current network's USDC balance
  const usdcBalance = selectedNetwork === "ethereum" ? ethUsdcBalance : tronUsdcBalance;
  
  const checkWalletExists = useCallback(async () => {
    try {
      if (typeof window === "undefined") return;

      const walletData = localStorage.getItem("walletData");
      if (walletData) {
        const parsed = JSON.parse(walletData);
        (window as any).__fluidWalletEthAddress = parsed.ethAddress;
        setEthAddress(parsed.ethAddress);
        setTronAddress(parsed.tronAddress);
        setTronPublicKey(parsed.tronPublicKey);
        setMnemonic(parsed.mnemonic);
        setIsInitialized(true);
        
        // Keep the initial Tron USDC balance
        setTronUsdcBalance("0");
        
        console.log(`Wallet initialized - Tron: ${parsed.tronAddress}, Eth: ${parsed.ethAddress}`);
      } else {
        setIsInitialized(false);
      }
    } catch (error) {
      console.error("Error checking wallet:", error);
      setIsInitialized(false);
    }
  }, []);

  const createNewWallet = useCallback(async () => {
    try {
      const newMnemonic = (await GenerateMnemonic()) || "";
      setMnemonic(newMnemonic);

      const {
        ethAddress: newEthAddress,
        tronAddress: newTronAddress,
        tronPublicKey,
        ethPrivateKey,
        tronPrivateKey,
      } = await CreateWallet(newMnemonic);

      setTronPublicKey(tronPublicKey);
      setEthAddress(newEthAddress);
      setTronAddress(newTronAddress);

      localStorage.setItem(
        "walletData",
        JSON.stringify({
          ethAddress: newEthAddress,
          ethPrivateKey,
          tronAddress: newTronAddress,
          tronPublicKey,
          tronPrivateKey,
          mnemonic: newMnemonic,
        })
      );

      // Set initial balances
      setTronUsdcBalance("0");
      setEthUsdcBalance("0");

      setIsInitialized(true);
      return newMnemonic;
    } catch (error) {
      console.error("Error creating wallet:", error);
      throw error;
    }
  }, []);

  const importWallet = useCallback(async (userMnemonic: string) => {
    try {
      const {
        ethAddress: newEthAddress,
        tronAddress: newTronAddress,
        tronPublicKey,
        ethPrivateKey,
        tronPrivateKey,
      } = await CreateWallet(userMnemonic);

      setEthAddress(newEthAddress);
      setTronAddress(newTronAddress);
      setTronPublicKey(tronPublicKey);
      setMnemonic(userMnemonic);

      localStorage.setItem(
        "walletData",
        JSON.stringify({
          ethAddress: newEthAddress,
          ethPrivateKey,
          tronAddress: newTronAddress,
          tronPublicKey,
          tronPrivateKey,
          mnemonic: userMnemonic,
        })
      );

      // Set initial balances
      setTronUsdcBalance("1000");
      setEthUsdcBalance("0");
      
      setIsInitialized(true);
      return true;
    } catch (error) {
      console.error("Error importing wallet:", error);
      return false;
    }
  }, []);

  // Get USDC balance for specific network
  const getUSDCBalance = useCallback(async (network: NetworkType) => {
    if (isLoadingBalance) return; // Prevent multiple simultaneous calls
    
    setIsLoadingBalance(true);
    
    try {
      if (network === "ethereum" && ethAddress) {
        try {
          console.log("Fetching Ethereum USDC balance from Sepolia via ethers...");

          // Try multiple RPC endpoints until one succeeds
          let lastError: any = null;
          for (let i = 0; i < SEPOLIA_RPC_ENDPOINTS.length; i++) {
            const rpc = SEPOLIA_RPC_ENDPOINTS[i];
            try {
              const provider = new ethers.JsonRpcProvider(rpc);
              // Simple connectivity check
              await provider.getBlockNumber();
              const usdc = new ethers.Contract(SEPOLIA_USDC_ADDRESS, ERC20_MIN_ABI, provider);

              const [raw, decimals] = await Promise.all([
                usdc.balanceOf(ethAddress),
                usdc.decimals(),
              ]);
              const human = ethers.formatUnits(raw, decimals);
              setEthUsdcBalance(human);
              console.log(`Ethereum (Sepolia) USDC Balance: ${human} USDC`);
              lastError = null;
              break; // success, exit loop
            } catch (e: any) {
              lastError = e;
              console.warn(`RPC failed for ${rpc}:`, e?.message || e);
              continue;
            }
          }

          if (lastError) {
            throw lastError;
          }
        } catch (error) {
          console.error("Error fetching Ethereum USDC balance:", error);
          // Keep existing value; ensure it's a string
          if (!ethUsdcBalance) {
            setEthUsdcBalance("0");
          }
        }
      } else if (network === "tron" && tronAddress) {
        try {
          console.log("Fetching Tron USDC balance...");
          const walletData = localStorage.getItem("walletData");
          if (walletData) {
            const parsed = JSON.parse(walletData);
            const wallet = TronShastaFactory.create();
            await wallet.importFromMnemonic(parsed.mnemonic || '', 0);
            
            const balance = await wallet.getTokenBalance(SHASTA_TOKENS.USDC, tronAddress);
            const balanceString = balance.toString();
            setTronUsdcBalance(balanceString);
            console.log(`TRON USDC Balance fetched: ${balanceString} USDC`);
          }
        } catch (error) {
          console.error("Error fetching TRON USDC balance:", error);
          // Keep the existing mock balance instead of setting to 0
          console.log("Keeping existing Tron USDC balance:", tronUsdcBalance);
        }
      }
    } catch (error) {
      console.error(`Error fetching USDC balance for ${network}:`, error);
    } finally {
      setIsLoadingBalance(false);
    }
  }, [ethAddress, tronAddress, ethUsdcBalance, tronUsdcBalance, isLoadingBalance]);

  const switchNetwork = useCallback(async (network: NetworkType) => {
    console.log(`Switching network from ${selectedNetwork} to ${network}`);
    setSelectedNetwork(network);
    
    // Don't fetch balance immediately after switch to prevent flickering
    // The balance will be fetched by useEffect when needed
  }, [selectedNetwork]);

  const getBalance = useCallback(
    async (selectedNetwork: string) => {
      if (selectedNetwork === "ethereum" && ethAddress) {
        // For Ethereum, get ETH balance directly via ethers
        try {
          console.log("Fetching Ethereum ETH balance from Sepolia via ethers...");
          
          // Try multiple RPC endpoints until one succeeds
          let lastError: any = null;
          for (let i = 0; i < SEPOLIA_RPC_ENDPOINTS.length; i++) {
            const rpc = SEPOLIA_RPC_ENDPOINTS[i];
            try {
              const provider = new ethers.JsonRpcProvider(rpc);
              await provider.getBlockNumber(); // connectivity check
              
              const balance = await provider.getBalance(ethAddress);
              const balanceInEth = ethers.formatEther(balance);
              setEthBalance(balanceInEth);
              
              // Mock USD conversion (ETH ~ $2000)
              const balanceInUSD = (parseFloat(balanceInEth) * 2000).toFixed(2);
              setEthBalanceInUSD(balanceInUSD);
              
              console.log(`Ethereum ETH Balance: ${balanceInEth} ETH`);
              lastError = null;
              break; // success, exit loop
            } catch (e: any) {
              lastError = e;
              console.warn(`RPC failed for ${rpc}:`, e?.message || e);
              continue;
            }
          }
          
          if (lastError) {
            throw lastError;
          }
        } catch (error) {
          console.error("Error fetching Ethereum ETH balance:", error);
          setEthBalance("0");
          setEthBalanceInUSD("0");
        }
      } else if (selectedNetwork === "tron" && tronAddress) {
        // For TRON, we'll use TronWeb directly instead of API
        try {
          if (tronShastaProvider) {
            const balance = await tronShastaProvider.getBalance(tronAddress);
            setTronBalance(balance.toString());
            setTronBalanceInUSD((parseFloat(balance.toString()) * 0.1).toFixed(2)); // Mock USD conversion
            console.log(`TRON Balance: ${balance} TRX`);
          }
        } catch (error) {
          console.error("Error fetching TRON balance:", error);
          setTronBalance("0");
          setTronBalanceInUSD("0");
        }
      }
    },
    [ethAddress, tronAddress, tronShastaProvider]
  );

  // Auto-fetch USDC balance when addresses change or network switches
  useEffect(() => {
    if (isInitialized && !isLoadingBalance) {
      // Only fetch if we don't have a balance for the current network
      if (selectedNetwork === "ethereum" && ethAddress && ethUsdcBalance === "0") {
        getUSDCBalance("ethereum");
      } else if (selectedNetwork === "tron" && tronAddress && tronUsdcBalance === "0") {
        getUSDCBalance("tron");
      }
    }
  }, [selectedNetwork, isInitialized, ethAddress, tronAddress, isLoadingBalance, ethUsdcBalance, tronUsdcBalance]);

  const addFunds = useCallback(() => {
    console.log(
      "Add funds to",
      selectedNetwork === "ethereum" ? ethAddress : tronAddress
    );
  }, [selectedNetwork, ethAddress, tronAddress]);

  // Send USDC on the selected network
  const sendUSDC = useCallback(async (toAddress: string, amount: string): Promise<string> => {
    try {
      if (selectedNetwork === "ethereum" && ethAddress) {
        // For Ethereum USDC transfer, you would typically interact with the USDC contract
        // This is a placeholder implementation
        throw new Error("Ethereum USDC sending not implemented yet");
      } else if (selectedNetwork === "tron" && tronAddress) {
        // For TRON USDC transfer
        const walletData = localStorage.getItem("walletData");
        if (!walletData) {
          throw new Error("Wallet data not found");
        }

        const parsed = JSON.parse(walletData);
        const wallet = TronShastaFactory.create();
        await wallet.importFromMnemonic(parsed.mnemonic || '', 0);
        
        const result = await wallet.sendToken(
          SHASTA_TOKENS.USDC, 
          toAddress, 
          parseFloat(amount)
        );

        // Refresh balance after sending
        setTimeout(() => {
          getUSDCBalance(selectedNetwork);
        }, 2000);
        
        return result.txid;
      } else {
        throw new Error("No valid network or address selected");
      }
    } catch (error) {
      console.error(`Error sending USDC on ${selectedNetwork}:`, error);
      throw error;
    }
  }, [selectedNetwork, ethAddress, tronAddress, getUSDCBalance]);

  // Gas Estimation for Ethereum
  const estimateEthGas = useCallback(
    async (to: string, amount: string) => {
      try {
        const provider = new ethers.JsonRpcProvider(
          "https://sepolia.infura.io/v3/ac6e626c10c0408993e1f9dc777bbd18"
        );
        const feeData = await provider.getFeeData();

        const gasLimit = await provider.estimateGas({
          to,
          from: ethAddress!,
          value: ethers.parseEther(amount),
        });

        const gasPrice = feeData.gasPrice!;
        const totalFee = gasLimit * gasPrice;

        return {
          gasPrice: ethers.formatUnits(gasPrice, "gwei"),
          gasLimit: Number(gasLimit),
          totalFee: ethers.formatEther(totalFee),
          maxFeePerGas: feeData.maxFeePerGas?.toString() || null,
          maxPriorityFeePerGas:
            feeData.maxPriorityFeePerGas?.toString() || null,
        };
      } catch (error) {
        console.error("ETH gas estimate failed:", error);
        throw error;
      }
    },
    [ethAddress]
  );

  const estimateTronGas = useCallback(
    async (to: string, amount: string) => {
      console.log("Estimating TRON gas");
      try {
        if (!tronAddress) {
          throw new Error("TRON address not available");
        }

        const walletData = localStorage.getItem("walletData");
        if (!walletData) {
          throw new Error("Wallet data not found");
        }

        const parsed = JSON.parse(walletData);
        const tronPrivateKey = parsed.tronPrivateKey;

        if (!tronPrivateKey) {
          throw new Error("TRON private key not found");
        }

        // Create TRON wallet instance with private key
        const wallet = TronShastaFactory.create();
        await wallet.importFromMnemonic(parsed.mnemonic || '', 0);
        
        // Convert amount to Sun (1 TRX = 1,000,000 Sun)
        const amountInSun = parseFloat(amount) * 1000000;

        // Estimate transaction
        try {
          const transaction = await wallet.tronWeb.transactionBuilder.sendTrx(
            to,
            amountInSun,
            tronAddress
          );

          // TRON transactions typically have a fixed energy cost
          const bandwidth = 300; // Approximate bandwidth for TRX transfer
          const energy = 0; // TRX transfers don't consume energy
          const fee = bandwidth * 1000; // Bandwidth cost in Sun

          return {
            bandwidth: bandwidth,
            energy: energy,
            totalFee: (fee / 1000000).toString(), // Convert Sun to TRX
            feeInSun: fee.toString(),
            transaction: transaction
          };
        } catch (error) {
          console.error("TRON transaction build failed:", error);
          // Return default estimates if transaction build fails
          return {
            bandwidth: 300,
            energy: 0,
            totalFee: "0.0003", // 300 Sun = 0.0003 TRX
            feeInSun: "300",
            transaction: null
          };
        }
      } catch (error) {
        console.error("TRON gas estimate failed:", error);
        throw error;
      }
    },
    [tronAddress]
  );

  const value: WalletContextType = {
    isInitialized,
    selectedNetwork,
    setSelectedNetwork,
    ethAddress,
    tronAddress,
    tronPublicKey,
    ethBalance,
    ethBalanceInUSD,
    tronBalance,
    tronBalanceInUSD,
    usdcBalance, // This will return the correct balance based on selected network
    mnemonic,
    isLoadingBalance,
    checkWalletExists,
    createNewWallet,
    importWallet,
    switchNetwork,
    getBalance,
    getUSDCBalance,
    addFunds,
    sendUSDC,
    estimateEthGas,
    estimateTronGas,
  };

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}