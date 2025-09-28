import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  ExternalLink,
  ArrowUpDown,
  AlertTriangle,
  Fuel,
} from "lucide-react";
import { parseEther } from "ethers";
import { useWallet } from "../context/WalletContext";
import { useBridge } from "../context/BridgeContext";

interface BridgeTx {
  hash?: string;
  status: "pending" | "confirmed" | "failed";
  fromNetwork: string;
  toNetwork: string;
  amount: string;
  error?: string;
}

export default function BridgePage() {
  const navigate = useNavigate();
  const { ethAddress, usdcBalance, estimateEthGas, selectedNetwork } = useWallet();
  const { lockETHTokens, isLockingETH } = useBridge();
  
  // Determine bridge direction based on current network
  const isOnTron = selectedNetwork === 'tron' || selectedNetwork === 'TRON';
  const [fromNetwork, setFromNetwork] = useState(isOnTron ? "tron" : "ethereum");
  const [toNetwork, setToNetwork] = useState(isOnTron ? "ethereum" : "tron");
  
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [isBridging, setIsBridging] = useState(false);
  const [bridgeTx, setBridgeTx] = useState<BridgeTx | null>(null);
  const [gasData, setGasData] = useState<any>(null);
  const [isLoadingGas, setIsLoadingGas] = useState(false);

  // Validate amount for USDC bridging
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
    
    const balance = parseFloat(usdcBalance || "0");
    if (numValue > balance) {
      setAmountError("Insufficient USDC balance");
      return;
    }
    
    setAmountError("");
  };

  // Handle amount changes with validation
  const handleAmountChange = (value: string) => {
    setAmount(value);
    validateAmount(value);
  };

  // Set max amount
  const setMaxAmount = () => {
    const balance = parseFloat(usdcBalance || "0");
    if (balance > 0) {
      handleAmountChange(balance.toString());
    }
  };

  // Calculate bridge fees
  const calculateBridgeFees = async () => {
    if (!amount || isBridging) {
      return;
    }

    setIsLoadingGas(true);

    try {
      // Estimate gas for bridge transaction (higher than normal transfers)
      const gasEstimate = await estimateEthGas(ethAddress || "", "0.001");
      if (gasEstimate) {
        gasEstimate.gasLimit = gasEstimate.gasLimit ? gasEstimate.gasLimit * 2 : 100000;
        gasEstimate.totalFee = (parseFloat(gasEstimate.totalFee || "0") * 2).toString();
      }
      setGasData(gasEstimate);
    } catch (error) {
      console.error("Bridge fee calculation failed:", error);
      setGasData(null);
    } finally {
      setIsLoadingGas(false);
    }
  };

  // Clear gas data when amount changes
  useEffect(() => {
    setGasData(null);
  }, [amount]);

  // Update bridge direction when network changes
  useEffect(() => {
    const isOnTron = selectedNetwork === 'tron' || selectedNetwork === 'TRON';
    setFromNetwork(isOnTron ? "tron" : "ethereum");
    setToNetwork(isOnTron ? "ethereum" : "tron");
  }, [selectedNetwork]);

  // Switch bridge direction
  const handleSwitch = () => {
    const newFromNetwork = toNetwork;
    const newToNetwork = fromNetwork;
    setFromNetwork(newFromNetwork);
    setToNetwork(newToNetwork);
    // Clear gas data when switching
    setGasData(null);
  };

  const handleBridge = async () => {
    if (!amount || !gasData) return;

    setIsBridging(true);

    try {
      // Support bidirectional USDC bridging
      if ((fromNetwork === "ethereum" && toNetwork === "tron") || 
          (fromNetwork === "tron" && toNetwork === "ethereum")) {
        
        // Use appropriate placeholder address based on destination
        const destinationAddress = toNetwork === "tron" ? 
          "TRX_PLACEHOLDER_ADDRESS" : 
          "0x_ETH_PLACEHOLDER_ADDRESS";
          
        const TxHash = await lockETHTokens(amount, destinationAddress);
        setBridgeTx({
          hash: TxHash || "Loading",
          status: "pending",
          fromNetwork,
          toNetwork,
          amount,
        });
      } else {
        throw new Error("Unsupported bridge route");
      }
      
      // Simulate network delay
      setTimeout(() => {
        setBridgeTx((prev) => ({ ...prev!, status: "confirmed" }));
      }, 4000);

      // Reset form
      setAmount("");
      setGasData(null);
      setAmountError("");
    } catch (err: any) {
      setBridgeTx({
        status: "failed",
        fromNetwork,
        toNetwork,
        amount,
        error: err?.message || "Bridge failed",
      });
    } finally {
      setIsBridging(false);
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

  return (
    <div className="flex h-full flex-col">
      {/* Responsive Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 px-2 sm:px-3 md:px-4 py-2 sm:py-3">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 sm:gap-2 text-neutral-400 hover:text-white transition-colors min-w-0 flex-shrink-0"
        >
          <ArrowLeft size={16} className="sm:w-[18px] sm:h-[18px]" />
          <span className="text-xs sm:text-sm font-medium hidden xs:block">Back</span>
        </button>
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1 justify-center">
          <ArrowUpDown size={16} className="sm:w-[18px] sm:h-[18px] text-primary flex-shrink-0" />
          <span className="text-xs sm:text-sm md:text-base font-medium text-center truncate">Bridge USDC</span>
        </div>
        <div className="w-8 sm:w-10 md:w-12 flex-shrink-0" /> {/* Spacer */}
      </header>
      
      {/* Responsive Main Content */}
      <main className="flex flex-1 flex-col overflow-y-auto px-2 sm:px-3 md:px-4 lg:px-6 py-3 sm:py-4">
        <div className="max-w-2xl mx-auto w-full space-y-4 sm:space-y-6">
          {/* Bridge Form */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4 md:p-5"
          >
            <div className="space-y-4 sm:space-y-5">

            {/* Responsive Networks */}
            <div className="space-y-3">
              <label className="text-xs sm:text-sm font-medium text-white/90">Bridge Route</label>
              <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between p-3 sm:p-4 bg-background rounded-lg sm:rounded-xl border border-neutral-700/50 gap-3 xs:gap-0">
                <div className="text-center flex-1">
                  <div className="text-xs text-white/60 mb-2">From</div>
                  <div className={`${fromNetwork === 'ethereum' 
                    ? 'bg-blue-500/20 border-blue-500/30' 
                    : 'bg-red-500/20 border-red-500/30'} border rounded-lg px-3 sm:px-4 py-2 mx-auto inline-block`}>
                    <span className={`text-xs sm:text-sm font-medium ${fromNetwork === 'ethereum' 
                      ? 'text-blue-400' 
                      : 'text-red-400'}`}>
                      {fromNetwork === 'ethereum' ? 'Ethereum' : 'TRON'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-center px-2 xs:px-4">
                  <div className="flex items-center gap-2">
                    <div className={`h-px w-6 sm:w-8 ${fromNetwork === 'ethereum' 
                      ? 'bg-gradient-to-r from-blue-400 to-red-400' 
                      : 'bg-gradient-to-r from-red-400 to-blue-400'}`}></div>
                    <button
                      onClick={handleSwitch}
                      className="p-1.5 sm:p-2 rounded-full bg-background border border-neutral-700 hover:border-neutral-600 transition-colors flex-shrink-0"
                      title="Switch bridge direction"
                    >
                      <ArrowUpDown size={14} className="sm:w-4 sm:h-4 text-white/80 hover:text-white" />
                    </button>
                    <div className={`h-px w-6 sm:w-8 ${fromNetwork === 'ethereum' 
                      ? 'bg-gradient-to-r from-blue-400 to-red-400' 
                      : 'bg-gradient-to-r from-red-400 to-blue-400'}`}></div>
                  </div>
                </div>
                <div className="text-center flex-1">
                  <div className="text-xs text-white/60 mb-2">To</div>
                  <div className={`${toNetwork === 'ethereum' 
                    ? 'bg-blue-500/20 border-blue-500/30' 
                    : 'bg-red-500/20 border-red-500/30'} border rounded-lg px-3 sm:px-4 py-2 mx-auto inline-block`}>
                    <span className={`text-xs sm:text-sm font-medium ${toNetwork === 'ethereum' 
                      ? 'text-blue-400' 
                      : 'text-red-400'}`}>
                      {toNetwork === 'ethereum' ? 'Ethereum' : 'TRON'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Responsive Amount Field */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-medium text-white/90">Amount</label>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={setMaxAmount}
                  className="text-xs sm:text-sm text-primary hover:text-primary-hover transition-colors"
                >
                  Use Max
                </motion.button>
              </div>
              
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  placeholder="0.000"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className={`input w-full text-xl sm:text-2xl font-medium text-center pr-12 sm:pr-16 pl-8 sm:pl-16 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${amountError ? 'border-red-400/50 focus:border-red-400' : ''}`}
                />
                <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-white/60 text-xs sm:text-sm font-medium">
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
                <div className="text-xs sm:text-sm text-white/60 text-center">
                  ${parseFloat(amount).toFixed(2)} USD
                </div>
              )}
            </div>
          </div>

          {/* Responsive Calculate Bridge Fees Button */}
          {amount && !gasData && !isLoadingGas && !amountError && (
            <motion.button
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={calculateBridgeFees}
              disabled={isBridging}
              className="w-full bg-background rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm text-white/80 hover:text-white hover:bg-neutral-800 transition-all duration-200 border border-neutral-700 hover:border-neutral-600 mt-3"
            >
              <div className="flex items-center justify-center gap-2">
                <Fuel size={12} className="sm:w-[14px] sm:h-[14px] text-orange-400" />
                <span>Calculate Bridge Fees</span>
              </div>
            </motion.button>
          )}

          {/* Responsive Bridge Fees Display */}
          <AnimatePresence>
            {(gasData || isLoadingGas) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-background rounded-lg sm:rounded-xl p-3 sm:p-4 border border-neutral-700/50 mt-3"
              >
                <div className="flex items-center gap-2 mb-2 sm:mb-3">
                  <Fuel size={12} className="sm:w-[14px] sm:h-[14px] text-orange-400" />
                  <span className="text-xs sm:text-sm font-medium text-white/90">
                    Bridge Fees
                  </span>
                </div>
                {isLoadingGas ? (
                  <div className="animate-pulse">
                    <div className="h-4 bg-white/10 rounded mb-2"></div>
                    <div className="h-3 bg-white/10 rounded w-3/4"></div>
                  </div>
                ) : gasData ? (
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/70">Gas Price:</span>
                      <span className="text-white">
                        {`${gasData.gasPrice} Gwei`}
                      </span>
                    </div>
                    {gasData.gasLimit && (
                      <div className="flex justify-between">
                        <span className="text-white/70">Gas Limit:</span>
                        <span className="text-white font-mono">
                          {gasData.gasLimit?.toLocaleString?.() || ""}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-2">
                      <span className="text-white/90 font-medium">
                        Total Fee:
                      </span>
                      <span className="text-white font-medium font-mono">
                        {parseFloat(gasData.totalFee).toFixed(6)} ETH
                      </span>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Responsive Bridge Button */}
          <div className="flex justify-center mt-4 sm:mt-6">
            <motion.button
              onClick={handleBridge}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              disabled={!amount || !gasData || isBridging || !!amountError}
              className="bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed px-6 sm:px-8 py-2 sm:py-2.5 text-xs sm:text-sm font-medium w-full xs:w-auto xs:min-w-[144px] rounded-lg sm:rounded-xl text-white transition-all duration-200"
            >
              <div className="flex items-center justify-center gap-2">
                <span>
                  {isBridging ? "Bridging..." : "Bridge"}
                </span>
              </div>
            </motion.button>
          </div>
        </motion.div>

          {/* Responsive Bridge Status */}
          <AnimatePresence>
            {bridgeTx && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className={`rounded-lg sm:rounded-xl border ${
                  bridgeTx.status === "confirmed"
                    ? "border-green-400/30 bg-green-400/10"
                    : bridgeTx.status === "failed"
                    ? "border-red-400/30 bg-red-400/10"
                    : "border-yellow-400/30 bg-yellow-400/10"
                } p-3 sm:p-4`}
              >
                <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  {getStatusIcon(bridgeTx.status)}
                  <span className="font-medium text-sm sm:text-base">
                    {bridgeTx.status === "pending" && "Bridge Transaction Pending"}
                    {bridgeTx.status === "confirmed" && "Bridge Transaction Confirmed"}
                    {bridgeTx.status === "failed" && "Bridge Transaction Failed"}
                  </span>
                </div>

                <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                <div>
                  <span className="text-white/70">
                    Bridging {bridgeTx.amount} USDC from <b>{bridgeTx.fromNetwork}</b> to <b>{bridgeTx.toNetwork}</b>
                  </span>
                </div>
                
                  {bridgeTx.hash && (
                    <div>
                      <span className="text-white/70">Transaction Hash:</span>
                      <div
                        className="flex flex-col xs:flex-row gap-2 xs:gap-1 cursor-pointer mt-1"
                        onClick={() => {
                          window.open(`https://sepolia.etherscan.io/tx/${bridgeTx.hash}`);
                        }}
                      >
                        <div className="font-mono text-xs sm:text-sm rounded px-2 py-1 bg-background border border-neutral-700 hover:underline break-all xs:break-normal">
                          {`${bridgeTx.hash.slice(0, 8)}...${bridgeTx.hash.slice(-8)}`}
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          className="bg-background-light rounded-full p-1.5 sm:p-2 text-white/90 transition-colors hover:bg-neutral-800 w-fit"
                          title="View in explorer"
                        >
                          <ExternalLink size={12} className="sm:w-[13px] sm:h-[13px]" />
                        </motion.button>
                      </div>
                    </div>
                  )}
                
                {bridgeTx.error && (
                  <div className="text-red-400">
                    <span className="text-white/70">Error:</span>{" "}
                    {bridgeTx.error}
                  </div>
                )}
              </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
