import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext"; 
import { useBridge } from "../context/BridgeContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowUpDown,
  QrCode,
  ExternalLink,
  Fuel,
  Copy,
  FileText
} from "lucide-react";
import { ethers } from "ethers";
import { useNameService } from "../context/NameserviceContext";

interface Transaction {
  hash?: string;
  status: "pending" | "confirmed" | "failed";
  network?: string;
  amount?: string;
  to?: string;
  gasUsed?: string;
  gasFee?: string;
  error?: string;
  isBridge?: boolean; // Add this to track bridge transactions
}

export default function SendPage() {
  const navigate = useNavigate();
  const {
    ethAddress,
    tronAddress,
    estimateEthGas,
    ethBalance,
    tronBalance,
    usdcBalance,
    sendUSDC,
    selectedNetwork,
  } = useWallet();
  
  // Add bridge context
  const {
    lockETHTokens,
    isLockingETH,
  } = useBridge();
  
  const { resolve, getDomainInfo } = useNameService();

  const [recipientInput, setRecipientInput] = useState("");
  const [resolvedAddress, setResolvedAddress] = useState("");
  const [isDomainName, setIsDomainName] = useState(false);
  const [isResolvingDomain, setIsResolvingDomain] = useState(false);
  const [domainError, setDomainError] = useState("");
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [gasPriceLevel, setGasPriceLevel] = useState<'slow' | 'standard' | 'fast'>('standard');
  const [customGasPrice, setCustomGasPrice] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [gasData, setGasData] = useState<any>(null);
  const [isLoadingGas, setIsLoadingGas] = useState(false);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [showQrScanner, setShowQrScanner] = useState(false);

  const address = ethAddress;

 

  // Bridge is only available for USDC tokens
  const isCrossChainTransfer = () => {
    // Bridge only works with USDC, not ETH
    return false; // ETH doesn't support bridging, only USDC does
  };

  // Check if input is a domain name or address
  const checkRecipientInput = async (input: string) => {
    if (!input.trim()) {
      setResolvedAddress("");
      setIsDomainName(false);
      setDomainError("");
      return;
    }

    // Check if it's a valid address for the current network
    let isValidAddress = false;
    
    if (selectedNetwork === 'ethereum') {
      isValidAddress = ethers.isAddress(input);
    } else if (selectedNetwork === 'tron') {
      // TRON addresses start with 'T' and are 34 characters long (base58 encoded)
      isValidAddress = input.startsWith('T') && input.length === 34 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(input);
    }

    if (isValidAddress) {
      setResolvedAddress(input);
      setIsDomainName(false);
      setDomainError("");
      return;
    }

    // Check if it looks like a domain name (contains a dot)
    if (input.includes('.')) {
      // Assume it's a domain name
      setIsDomainName(true);
      setIsResolvingDomain(true);
      setDomainError("");

      try {
        // First get domain info to check if it exists
        const resolved  = await resolve(input);
        if (!resolved) {
          setDomainError("Domain not found");
          setResolvedAddress("");
          return;
        }

        setResolvedAddress(resolved);
        setDomainError("");
      } catch (error) {
        console.error("Error resolving domain:", error);
        setDomainError("Failed to resolve domain");
        setResolvedAddress("");
      } finally {
        setIsResolvingDomain(false);
      }
    } else {
      // Invalid address format for current network
      setDomainError(`Invalid ${selectedNetwork === 'tron' ? 'TRON' : 'Ethereum'} address format`);
      setResolvedAddress("");
      setIsDomainName(false);
    }
  };

  // Handle recipient input changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      checkRecipientInput(recipientInput);
    }, 500); // Debounce the resolution

    return () => clearTimeout(timeoutId);
  }, [recipientInput]);

  // Network-aware gas calculation function for USDC
  const calculateGasFees = async () => {
    if (!amount || !resolvedAddress || isSending) {
      return;
    }

    setIsLoadingGas(true);

    try {
      if (selectedNetwork === 'ethereum') {
        if (!ethers.isAddress(resolvedAddress)) {
          return;
        }
        
        // Estimate gas for USDC transfer on Ethereum
        const gasEstimate = await estimateEthGas(resolvedAddress, "0.001");
        if (gasEstimate) {
          gasEstimate.gasLimit = gasEstimate.gasLimit ? gasEstimate.gasLimit * 1.5 : 65000;
          gasEstimate.totalFee = (parseFloat(gasEstimate.totalFee || "0") * 1.5).toString();
        }
        setGasData(gasEstimate);
      } else {
        // For TRON network, use minimal gas fees (TRX has very low fees)
        setGasData({
          gasPrice: "1",
          gasLimit: 10000,
          totalFee: "0.001", // Minimal TRX fee
          network: "tron"
        });
      }
    } catch (error) {
      console.error("Gas calculation failed:", error);
      setGasData(null);
    } finally {
      setIsLoadingGas(false);
    }
  };

  // Clear gas data when inputs change
  useEffect(() => {
    setGasData(null);
  }, [amount, resolvedAddress]);

  // Network-aware USDC send function
  const handleUSDCSend = async () => {
    try {
      const txHash = await sendUSDC(resolvedAddress, amount);

      console.log(`USDC transaction sent on ${selectedNetwork}:`, txHash);

      setTransaction({
        hash: txHash,
        status: "pending",
        network: selectedNetwork,
        amount,
        to: isDomainName ? recipientInput : resolvedAddress,
        gasUsed: "",
        gasFee: gasData?.totalFee || "",
      });

      // Network-specific confirmation timing
      const confirmationTime = selectedNetwork === 'tron' ? 3000 : 10000; // TRON is faster
      setTimeout(() => {
        setTransaction((prev) => ({
          ...prev!,
          status: "confirmed",
        }));
      }, confirmationTime);
    } catch (error) {
      console.error(`USDC send failed on ${selectedNetwork}:`, error);
      setTransaction({
        status: "failed",
        error: error instanceof Error ? error.message : `USDC transaction failed on ${selectedNetwork}`,
        network: selectedNetwork,
      });
    }
  };


  // Bridge send handler (bridging to TRON)
  const handleBridgeSend = async () => {
    try {
      // Bridge ETH to TRON
      const txHash = await lockETHTokens(amount, resolvedAddress);

      if (txHash) {
        setTransaction({
          hash: txHash,
          status: "pending",
          network: "ethereum",
          amount,
          to: isDomainName ? recipientInput : resolvedAddress,
          gasUsed: "",
          gasFee: gasData?.totalFee || "",
          isBridge: true,
        });

        // For bridge transactions, we'll mark as confirmed after a short delay
        // In reality, you'd want to listen for bridge completion events
        setTimeout(() => {
          setTransaction((prev) => ({
            ...prev!,
            status: "confirmed",
          }));
        }, 30000); // 30 seconds for demo purposes
      }
    } catch (error) {
      console.error("Bridge transaction failed:", error);
      setTransaction({
        status: "failed",
        error: error instanceof Error ? error.message : "Bridge transaction failed",
        isBridge: true,
      });
    }
  };

  const handleSend = async () => {
    if (!resolvedAddress || !amount || !gasData) return;

    setIsSending(true);

    try {
      // Send USDC directly
      await handleUSDCSend();

      // Reset inputs
      setRecipientInput("");
      setResolvedAddress("");
      setAmount("");
      setGasData(null);
      setIsDomainName(false);
      setDomainError("");
    } catch (err: any) {
      console.error("Send failed:", err);
      setTransaction({
        status: "failed",
        error: err?.message || "Transaction failed",
      });
    } finally {
      setIsSending(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="animate-spin text-yellow-400" size={20} />;
      case "confirmed":
        return <CheckCircle className="text-green-400" size={20} />;
      case "failed":
        return <XCircle className="text-red-400" size={20} />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "border-yellow-400/30 bg-yellow-400/10";
      case "confirmed":
        return "border-green-400/30 bg-green-400/10";
      case "failed":
        return "border-red-400/30 bg-red-400/10";
      default:
        return "border-neutral-800/50";
    }
  };

  const getExplorerUrl = (hash: string) => {
    return `https://sepolia.etherscan.io/tx/${hash}`;
  };

  // Validate amount based on current network
  const validateAmount = (value: string) => {
    if (!value) {
      setAmountError("");
      return;
    }
    
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue <= 0) {
      setAmountError("Invalid amount");
      return;
    }
    
    // Use network-specific balance
    const balance = parseFloat(usdcBalance || "0");
    if (numValue > balance) {
      setAmountError(`Insufficient USDC balance on ${selectedNetwork === 'tron' ? 'TRON' : 'Ethereum'}`);
      return;
    }
    
    setAmountError("");
  };

  // Handle amount changes with validation
  const handleAmountChange = (value: string) => {
    setAmount(value);
    validateAmount(value);
  };

  // Set max amount based on current network
  const setMaxAmount = () => {
    const balance = parseFloat(usdcBalance || "0");
    if (balance > 0) {
      handleAmountChange(balance.toString());
    }
  };

  // Copy address to clipboard
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Check if we're currently in a loading state that should disable the button
  const isInLoadingState = isSending || isLockingETH;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 p-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-neutral-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <Send size={18} className="text-primary" />
          <span className="text-sm font-medium">
            Send USDC {selectedNetwork === 'tron' ? 'on TRON' : 'on Ethereum'}
          </span>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="flex flex-1 flex-col overflow-y-auto p-4">
        {/* Send Form */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="card mb-4"
        >
          <div className="space-y-5">
            {/* Recipient Field */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white/90">Recipient</label>
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowQrScanner(true)}
                    className="bg-background-light rounded-lg p-2 text-white/70 hover:text-white hover:bg-neutral-800 transition-all duration-200"
                    title="Scan QR Code"
                  >
                    <QrCode size={16} />
                  </motion.button>
                </div>
              </div>
              
              <div className="relative">
                <input
                  type="text"
                  placeholder={`Enter ${selectedNetwork === 'tron' ? 'TRON address or' : ''} .fusion name or wallet address`}
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  className="input w-full pr-12"
                />
                {recipientInput && (
                  <button
                    onClick={() => setRecipientInput("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors"
                  >
                    <XCircle size={16} />
                  </button>
                )}
              </div>
              
              {/* Status indicators */}
              <AnimatePresence>
                {isResolvingDomain && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-sm text-blue-400"
                  >
                    <Clock className="animate-spin" size={14} />
                    <span>Resolving domain...</span>
                  </motion.div>
                )}

                {domainError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-sm text-red-400"
                  >
                    <AlertTriangle size={14} />
                    <span>{domainError}</span>
                  </motion.div>
                )}

                {resolvedAddress && !isResolvingDomain && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-background-light rounded-xl p-4 space-y-3 border border-neutral-700/50"
                  >
                    {isDomainName && (
                      <div className="flex items-center gap-2 text-sm text-green-400">
                        <CheckCircle size={14} />
                        <span>Domain resolved: {recipientInput}</span>
                      </div>
                    )}
                    <div className="space-y-2">
                      <span className="text-xs text-white/60">Sending to address:</span>
                      <div className="flex items-center gap-2 bg-black/20 rounded-lg p-3">
                        <span className="font-mono text-sm text-white flex-1 break-all">
                          {resolvedAddress}
                        </span>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => copyToClipboard(resolvedAddress)}
                          className="text-white/60 hover:text-white transition-colors"
                          title="Copy address"
                        >
                          <Copy size={14} />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Amount Field */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white/90">Amount</label>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={setMaxAmount}
                  className="text-xs text-primary hover:text-primary-hover transition-colors"
                >
                  Use Max
                </motion.button>
              </div>
              
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  placeholder="0.000000"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className={`input w-full text-2xl font-medium text-center pr-16 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${amountError ? 'border-red-400/50 focus:border-red-400' : ''}`}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 text-sm font-medium">
                  USDC
                </div>
              </div>
              
              {amountError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-sm text-red-400"
                >
                  <AlertTriangle size={14} />
                  <span>{amountError}</span>
                </motion.div>
              )}
              
              {amount && !amountError && (
                <div className="text-sm text-white/60 text-center">
                  ${parseFloat(amount).toFixed(2)} USD
                </div>
              )}
            </div>

          </div>

          {/* Calculate Gas Button */}
          {amount && resolvedAddress && !gasData && !isLoadingGas && !domainError && (
            <motion.button
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={calculateGasFees}
              disabled={isInLoadingState}
              className="w-full bg-background-light rounded-lg px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-neutral-800 transition-all duration-200 border border-neutral-700 hover:border-neutral-600 mt-2"
            >
              <div className="flex items-center justify-center gap-2">
                <Fuel size={14} className="text-orange-400" />
                <span>Calculate Gas Fees</span>
              </div>
            </motion.button>
          )}

          <AnimatePresence>
            {(gasData || isLoadingGas) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-background-light rounded-lg p-3 border border-neutral-700/50 mt-3"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Fuel size={14} className="text-orange-400" />
                  <span className="text-sm font-medium text-white/90">
                    Gas Fees
                  </span>
                </div>
                {isLoadingGas ? (
                  <div className="animate-pulse">
                    <div className="h-4 bg-white/10 rounded mb-2"></div>
                    <div className="h-3 bg-white/10 rounded w-3/4"></div>
                  </div>
                ) : gasData ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/70">Gas Price:</span>
                      <span className="text-white">
                        {`${gasData.gasPrice} Gwei`}
                      </span>
                    </div>
                    {gasData.gasLimit && (
                      <div className="flex justify-between">
                        <span className="text-white/70">Gas Limit:</span>
                        <span className="text-white">
                          {gasData.gasLimit?.toLocaleString?.() || ""}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2">
                      <span className="text-white/90 font-medium">
                        Total Fee:
                      </span>
                      <span className="text-white font-medium">
                        {parseFloat(gasData.totalFee).toFixed(6)} {selectedNetwork === 'tron' ? 'TRX' : 'ETH'}
                      </span>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-center mt-6">
            <motion.button
              onClick={handleSend}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={
                isInLoadingState || 
                !gasData || 
                !resolvedAddress || 
                !amount || 
                !!domainError ||
                isResolvingDomain
              }
              className="btn btn-primary disabled:opacity-50 px-8 py-2.5 text-sm font-medium w-32"
            >
              <div className="flex items-center justify-center gap-2">
                <Send size={14} />
                <span>
                  {isInLoadingState ? "Sending..." : "Send"}
                </span>
              </div>
            </motion.button>
          </div>
        </motion.div>

        {/* Transaction status */}
        <AnimatePresence>
          {transaction && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className={`rounded-xl border ${getStatusColor(
                transaction.status
              )} p-4`}
            >
              <div className="flex items-center gap-3 mb-2">
                {getStatusIcon(transaction.status)}
                <span className="font-medium">
                  {transaction.status === "pending" && 
                    (transaction.isBridge ? "Bridge Transaction Pending" : "Transaction Pending")}
                  {transaction.status === "confirmed" &&
                    (transaction.isBridge ? "Bridge Transaction Confirmed" : "Transaction Confirmed")}
                  {transaction.status === "failed" && 
                    (transaction.isBridge ? "Bridge Transaction Failed" : "Transaction Failed")}
                </span>
              </div>

              <div className="space-y-3 text-sm">
                {transaction.to && (
                  <div>
                    <span className="text-white/70">
                      {transaction.isBridge ? "Bridged to:" : "Sent to:"}
                    </span>
                    <div className="font-mono text-xs rounded px-2 py-1 mt-1 bg-white/5">
                      {transaction.to}
                    </div>
                  </div>
                )}

                {transaction.hash && (
                  <div>
                    <span className="text-white/70">Transaction Hash:</span>
                    <div
                      className="flex gap-1 cursor-pointer"
                      onClick={() => {
                        window.open(getExplorerUrl(transaction.hash!));
                      }}
                    >
                      <div className="font-mono text-s rounded px-2 py-1 mt-1 overflow-auto hover:underline custom-scrollbar">
                        {`${transaction.hash.slice(
                          0,
                          8
                        )}...${transaction.hash.slice(-8)}`}
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        className="bg-background-light rounded-full p-2 text-white/90 transition-colors hover:bg-neutral-800 mt-1"
                        title="View in explorer"
                      >
                        <ExternalLink size={13} />
                      </motion.button>
                    </div>
                  </div>
                )}

                {transaction.error && (
                  <div className="text-red-400">
                    <span className="text-white/70">Error:</span>{" "}
                    {transaction.error}
                  </div>
                )}
              </div>
            </motion.div>
          
        )}
      </AnimatePresence>
      </main>
    </div>
  );
}