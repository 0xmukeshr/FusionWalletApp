import { useEffect, useState } from "react";
import { Clock, ArrowDownLeft, ArrowUpRight, ExternalLink, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useNavigate } from "react-router-dom";

interface Transaction {
  address: string;
  amount: string;
  id: string;
  status: string;
  timestamp: string;
  type: "send" | "receive";
  network: "ethereum" | "tron";
  currency: string;
  hash: string;
}

export default function TransactionList() {
  const { ethAddress, tronAddress, selectedNetwork } = useWallet();
  const navigate = useNavigate();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  // Get current address based on selected network
  const getCurrentAddress = () => {
    return selectedNetwork === 'ethereum' ? ethAddress : tronAddress;
  };

  // Get explorer URL based on network
  const getExplorerUrl = (txId: string, network: string) => {
    return network === 'ethereum'
      ? `https://sepolia.etherscan.io/tx/${txId}`
      : `https://shasta.tronscan.org/#/transaction/${txId}`;
  };

  // Get currency symbol based on transaction
  const getCurrencySymbol = (tx: Transaction) => {
    return tx.currency || 'USDC';
  };

  // Get API endpoint for both networks
  const getApiEndpoint = (address: string, network: string) => {
    // dev
    return `http://localhost:3000/api/transactions?address=${address}&network=${network}`;

    // Prod
    //  return `https://fluid-server.onrender.com/api/transactions?address=${address}&network=${network}`;
  };

  // Get network color
  const getNetworkColor = (network: string) => {
    return network === 'ethereum' ? 'text-blue-400' : 'text-purple-400';
  };

  // Mock transaction data for demonstration
  const getMockTransactions = () => {
    const mockTxs = [
      {
        id: '1',
        hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        network: 'ethereum',
        type: 'send',
        status: 'confirmed',
        amount: '100.00',
        currency: 'USDC',
        address: '0x742d35Cc6769c3b4F89234F46F2c3A4Ef21df2f1',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: '2',
        hash: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        network: 'tron',
        type: 'receive',
        status: 'confirmed',
        amount: '50.00',
        currency: 'USDC',
        address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
      },
    ];
    return mockTxs;
  };

  useEffect(() => {
    const fetchTransactions = async () => {
      const currentAddress = getCurrentAddress();
      
      if (!currentAddress) {
        setTransactions([]);
        return;
      }

      setLoading(true);

      try {
        // For now, use mock data. In production, you would fetch from both networks
        const mockTxs = getMockTransactions();
        setTransactions(mockTxs.slice(0, 5));
        
        // Uncomment below for real API calls
        // const ethRes = await fetch(getApiEndpoint(ethAddress || '', 'ethereum'));
        // const tronRes = await fetch(getApiEndpoint(tronAddress || '', 'tron'));
        // const ethData = await ethRes.json();
        // const tronData = await tronRes.json();
        // 
        // const allTransactions = [
        //   ...(ethData.success ? ethData.transactions : []),
        //   ...(tronData.success ? tronData.transactions : [])
        // ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        // 
        // setTransactions(allTransactions.slice(0, 5));
      } catch (error) {
        console.error("Failed to fetch transactions:", error);
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [ethAddress, tronAddress, selectedNetwork]);

  const currentAddress = getCurrentAddress();

  return (
    <div className="flex flex-col gap-3 sm:gap-4 overflow-hidden">
      <div className="flex items-center justify-between px-1 sm:px-0">
        <h2 className="text-base sm:text-lg font-semibold text-white">Recent Transactions</h2>
      </div>

      {!currentAddress ? (
        <div className="flex flex-col items-center justify-center rounded-lg sm:rounded-xl border border-dashed border-neutral-700 py-6 sm:py-8 px-4 text-center">
          <Clock size={20} className="sm:w-6 sm:h-6 mb-2 text-neutral-500" />
          <p className="text-sm sm:text-base text-neutral-400">
            No wallet connected for {selectedNetwork === 'ethereum' ? 'Ethereum' : 'TRON'}
          </p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-6 sm:py-8">
          <div className="flex items-center gap-2 text-neutral-400">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-600 border-t-neutral-400"></div>
            <span className="text-sm sm:text-base">Loading transactions...</span>
          </div>
        </div>
      ) : transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg sm:rounded-xl border border-dashed border-neutral-700 py-6 sm:py-8 px-4 text-center">
          <Clock size={20} className="sm:w-6 sm:h-6 mb-2 text-neutral-500" />
          <p className="text-sm sm:text-base text-neutral-400">
            No transactions yet
          </p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col gap-2 sm:gap-3"
        >
          {transactions.map((tx, index) => (
            <motion.div
              key={`${tx.network}-${tx.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between rounded-lg sm:rounded-xl border border-neutral-800 bg-background-light p-3 sm:p-4 overflow-hidden cursor-pointer hover:border-neutral-600 transition-colors"
              onClick={() => navigate(`/dashboard/transaction/${tx.id}`)}
            >
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div
                  className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full flex-shrink-0 ${
                    tx.type === "receive" ? "bg-success/10" : "bg-error/10"
                  }`}
                >
                  {tx.type === "receive" ? (
                    <ArrowDownLeft size={16} className="sm:w-5 sm:h-5 text-success" />
                  ) : (
                    <ArrowUpRight size={16} className="sm:w-5 sm:h-5 text-error" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2 mb-1">
                    <span className="font-medium text-white text-sm sm:text-base">
                      {tx.type === "receive" ? "Received" : "Sent"}
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded w-fit ${getNetworkColor(tx.network)}`}>
                      {tx.network.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                    <div
                      className="text-xs flex text-neutral-400 gap-1 hover:cursor-pointer group w-fit"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(getExplorerUrl(tx.hash, tx.network), '_blank');
                      }}
                    >
                      <span className="group-hover:underline font-mono">
                        {tx.hash
                          ? `${tx.hash.slice(0, 6)}...${tx.hash.slice(-4)}`
                          : ""}
                      </span>
                      <ExternalLink size={12} className="mt-[1px] flex-shrink-0" />
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/dashboard/transaction/${tx.id}`);
                      }}
                      className="text-neutral-400 hover:text-white transition-colors w-fit"
                      title="View details"
                    >
                      <Eye size={12} />
                    </button>
                  </div>
                  {tx.timestamp && (
                    <div className="text-xs text-neutral-500 mt-1">
                      {new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-right sm:text-right mt-3 sm:mt-0 w-full sm:w-auto">
                <div
                  className={`font-medium text-sm sm:text-base ${
                    tx.type === "receive" ? "text-success" : "text-error"
                  }`}
                >
                  {tx.type === "receive" ? "+" : "-"}
                  {tx.amount} {getCurrencySymbol(tx)}
                </div>
                <div className="text-xs text-neutral-500 capitalize mt-0.5">
                  {tx.status}
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}