import { ChevronDown, Wallet, Copy, CheckCircle } from "lucide-react";
import { useState } from "react";
import { useWallet } from "../context/WalletContext";
import { useNameService } from "../context/NameserviceContext";
import { NetworkType } from "../types";
import { motion, AnimatePresence } from "framer-motion";

export default function NetworkSelector() {
  const { selectedNetwork, switchNetwork, ethAddress, tronAddress } = useWallet();
  const { resolve } = useNameService();
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ensName, setEnsName] = useState<string | null>(null);

  const networks = [
    {
      id: "ethereum" as NetworkType,
      name: "Ethereum",
      shortName: "ETH",
      color: "text-primary",
      bgColor: "bg-primary/10",
      icon: (
        <svg viewBox="0 0 784.37 1277.39" className="h-5 w-5">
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
      ),
    },
    {
      id: "tron" as NetworkType,
      name: "Tron USDC",
      shortName: "USDC",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      icon: (
        <svg viewBox="0 0 148 148" className="h-5 w-5">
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
      ),
    },
  ];

  const currentNetwork = networks.find(n => n.id === selectedNetwork);

  const handleNetworkSwitch = (networkId: NetworkType) => {
    switchNetwork(networkId);
    setIsOpen(false);
  };

  // Get current address based on selected network
  const getCurrentAddress = () => {
    return selectedNetwork === 'ethereum' ? ethAddress : tronAddress;
  };

  // Get account display name (ENS or Account 1, Account 2, etc.)
  const getAccountDisplayName = (address: string | null) => {
    if (!address) return 'No Account';
    // If ENS name is available, use it
    if (ensName) return ensName;
    
    // Otherwise, return simple account name
    // For now, we'll use Account 1 as default, but this could be extended
    // to support multiple accounts with Account 1, Account 2, etc.
    return 'Account 1';
  };

  // Copy address to clipboard
  const copyToClipboard = async (address: string | null) => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const currentAddress = getCurrentAddress();

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg py-2 px-3 font-medium transition-all hover:bg-neutral-800/50"
      >
        {/* Address/ENS Display */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 ${currentNetwork?.color}`}>
            {currentNetwork?.icon}
            <span className="text-sm font-medium text-white/90">
              {getAccountDisplayName(currentAddress)}
            </span>
          </div>
          <div
            onClick={(e) => {
              e.stopPropagation();
              copyToClipboard(currentAddress);
            }}
            className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            title="Copy address"
          >
            {copied ? <CheckCircle size={12} className="text-green-400" /> : <Copy size={12} />}
          </div>
        </div>
        <ChevronDown 
          size={16} 
          className={`text-white/60 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-10" 
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute left-0 top-full z-20 mt-2 w-48 rounded-xl border border-neutral-800 bg-background-light backdrop-blur-lg shadow-lg"
            >
              <div className="p-2">
                {networks.map((network) => (
                  <button
                    key={network.id}
                    onClick={() => handleNetworkSwitch(network.id)}
                    className={`
                      flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors
                      ${selectedNetwork === network.id 
                        ? `${network.bgColor} ${network.color}` 
                        : 'text-white/70 hover:bg-neutral-800/50 hover:text-white'
                      }
                    `}
                  >
                    <div className={selectedNetwork === network.id ? network.color : 'text-white/50'}>
                      {network.icon}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-medium">{network.name}</span>
                      <span className="text-xs opacity-60">{network.shortName}</span>
                    </div>
                    {selectedNetwork === network.id && (
                      <div className="ml-auto h-2 w-2 rounded-full bg-current" />
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
