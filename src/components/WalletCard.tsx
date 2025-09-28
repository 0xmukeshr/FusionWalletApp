import { Copy, ExternalLink, Send, ArrowDownToLine, AlertTriangle, CheckCircle } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useWallet } from "../context/WalletContext";
import { useNameService } from "../context/NameserviceContext";
import { shortenAddress, formatBalance } from "../utils/tronwallet";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import QRCode from "react-qr-code";
import { NetworkType } from "../types";

export default function WalletCard() {
  const {
    selectedNetwork,
    ethAddress,
    tronAddress,
    usdcBalance, // This should contain USDC balance for both networks
    getBalance,
    getUSDCBalance,
  } = useWallet();

  // Network-specific data - both networks now use USDC
  const address = selectedNetwork === 'tron' ? tronAddress : ethAddress;
  const balance = usdcBalance; // Always use USDC balance
  const balanceInUSD = (parseFloat(usdcBalance || '0') * 1).toFixed(2); // USDC = $1
  const navigate = useNavigate();
  
  // Network configuration - updated to show USDC for both
  const networkConfig = {
    ethereum: {
      name: "Ethereum USDC",
      symbol: "USDC",
      gradient: "eth-gradient",
      receiveTitle: "Receive USDC (Ethereum)",
      icon: (
        <svg viewBox="0 0 784.37 1277.39" className="h-full w-full text-white">
          <path
            fill="currentColor"
            d="M392.07 0l-8.57 29.11v844.63l8.57 8.55 392.06-231.75z"
          />
          <path
            fill="currentColor"
            d="M392.07 0L0 650.54l392.07 231.75V472.33z"
          />
          <path
            fill="currentColor"
            d="M392.07 956.52l-4.83 5.89v300.87l4.83 14.1 392.3-552.49z"
          />
          <path
            fill="currentColor"
            d="M392.07 1277.38V956.52L0 724.89z"
          />
        </svg>
      )
    },
    tron: {
      name: "Tron USDC",
      symbol: "USDC",
      gradient: "tron-gradient",
      receiveTitle: "Receive USDC (Tron)",
      icon: (
        <svg viewBox="0 0 148 148" className="h-full w-full text-white">
          <path
            fill="currentColor"
            d="M31.007 31.007L118.03 24.73l-12.307-11.538L31.007 31.007z"
          />
          <path
            fill="currentColor"
            d="M106.453 13.192L22.245 24.73l8.762 6.277 75.446-17.815z"
          />
          <path
            fill="currentColor"
            d="M99.638 70.399L22.245 24.73l8.762 131.539L99.638 70.399z"
          />
          <path
            fill="currentColor"
            d="M105.723 13.192l-75.716 143.077L99.638 70.399l6.085-57.207z"
          />
          <path
            fill="currentColor"
            d="M30.277 156.269l75.446-143.077-13.092-10.769L30.277 156.269z"
          />
        </svg>
      )
    }
  };
  
  const currentNetworkConfig = networkConfig[selectedNetwork];
  
  const [showQR, setShowQR] = useState(false);
  const [copied, setCopied] = useState(false);
  const cacheRef = useRef(new Map());
  const CACHE_TTL_MS = 60 * 1000; // 1 minute

  useEffect(() => {
    const cacheKey = `${selectedNetwork}:${address}:usdc`;

    if (!address) return;

    const now = Date.now();
    const cached = cacheRef.current.get(cacheKey);

    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return;
    }

    // Only fetch USDC balance, not the native token balance
    getUSDCBalance(selectedNetwork);
    
    cacheRef.current.set(cacheKey, {
      data: null,
      timestamp: now,
    });
  }, [address, selectedNetwork, getUSDCBalance]);

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      {showQR ? (
        <div className="relative inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass-effect rounded-2xl p-6 text-white w-[90%] max-w-sm"
          >
            <h2 className="text-lg font-semibold mb-4 text-center">
              {currentNetworkConfig.receiveTitle}
            </h2>

            <div className="bg-white py-4 flex justify-center rounded-xl">
              <QRCode
                value={address || ""}
                size={182}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="Q"
              />
            </div>

            <div className="mt-4 text-center text-xs text-white/70 break-all">
              {address}
              <motion.button
                onClick={copyAddress}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="glass-effect m-3 rounded-full p-2 text-white/90 transition-colors hover:bg-white/20"
                title="Copy address"
              >
                {copied ? (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="text-success"
                  >
                    ✓
                  </motion.div>
                ) : (
                  <Copy size={14} />
                )}
              </motion.button>
            </div>

            <button
              onClick={() => setShowQR(false)}
              className={`mt-6 w-full rounded-md ${currentNetworkConfig.gradient} py-2 text-sm font-medium text-white transition-colors hover:bg-white/30`}
            >
              Close
            </button>
          </motion.div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 20,
          }}
          className={`relative overflow-hidden rounded-2xl border border-neutral-800/50 ${currentNetworkConfig.gradient} hover-scale`}
        >
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>

          <div className="relative p-6">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-white/90">
                  {currentNetworkConfig.name}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-white/20 p-1.5">
                  {currentNetworkConfig.icon}
                </div>
              </div>
            </div>

            <motion.div
              className="mb-2 flex items-baseline gap-2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <span className="text-3xl font-bold text-white">
                ${balanceInUSD}
              </span>
              <span className="text-lg text-white/70">USD</span>
            </motion.div>

            <motion.div
              className="mb-6 text-sm text-white/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              ≈ {formatBalance(balance)} {currentNetworkConfig.symbol}
            </motion.div>

            <div className="mb-6 flex items-center justify-between gap-3">
              <motion.button
                onClick={() => navigate("/dashboard/send")}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 rounded-xl bg-white/10 py-2 text-center text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <Send size={16} className="mb-1 mx-auto text-red" />
                Send
              </motion.button>
              <motion.button
                onClick={() => setShowQR(true)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 rounded-xl bg-white/10 py-2 text-center text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
              >
                <ArrowDownToLine size={16} className="mb-1 mx-auto" />
                Receive
              </motion.button>
            </div>

            <div className="flex items-center gap-2">
              <motion.div
                className="glass-effect rounded-xl px-3 py-2 text-sm"
                whileHover={{ scale: 1.02 }}
              >
                {shortenAddress(address)}
              </motion.div>
              <motion.button
                onClick={copyAddress}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="glass-effect rounded-full p-2 text-white/90 transition-colors hover:bg-white/20"
                title="Copy address"
              >
                {copied ? (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="text-success"
                  >
                    ✓
                  </motion.div>
                ) : (
                  <Copy size={16} />
                )}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="glass-effect rounded-full p-2 text-white/90 transition-colors hover:bg-white/20"
                title="View in explorer"
              >
                <ExternalLink size={16} />
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </>
  );
}