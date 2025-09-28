import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  Filter,
  RefreshCw,
  Search,
  Calendar,
  Wallet,
  TrendingUp,
  TrendingDown,
  Eye
} from "lucide-react";

interface Transaction {
  id: string;
  hash: string;
  network: 'ethereum' | 'tron';
  type: 'send' | 'receive' | 'bridge';
  status: 'pending' | 'confirmed' | 'failed';
  amount: string;
  currency: string;
  to?: string;
  from?: string;
  timestamp: string;
  gasUsed?: string;
  gasFee?: string;
  blockNumber?: string;
  confirmations?: number;
  usdValue?: string;
}

type FilterType = 'all' | 'send' | 'receive' | 'bridge';
type NetworkFilter = 'all' | 'ethereum' | 'tron';
type TimeFilter = 'all' | '24h' | '7d' | '30d';

export default function HistoryPage() {
  const navigate = useNavigate();
  const { ethAddress, tronAddress, selectedNetwork } = useWallet();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Mock transaction data - in real app, this would come from API
  const mockTransactions: Transaction[] = [
    {
      id: '1',
      hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      network: 'ethereum',
      type: 'send',
      status: 'confirmed',
      amount: '100.00',
      currency: 'USDC',
      to: '0x742d35Cc6769c3b4F89234F46F2c3A4Ef21df2f1',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      gasUsed: '21000',
      gasFee: '0.002',
      blockNumber: '12345678',
      confirmations: 15,
      usdValue: '100.00'
    },
    {
      id: '2',
      hash: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
      network: 'tron',
      type: 'receive',
      status: 'confirmed',
      amount: '50.00',
      currency: 'USDC',
      from: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      gasUsed: '0',
      gasFee: '0.001',
      blockNumber: '65432109',
      confirmations: 25,
      usdValue: '50.00'
    },
    {
      id: '3',
      hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
      network: 'ethereum',
      type: 'bridge',
      status: 'pending',
      amount: '75.00',
      currency: 'USDC',
      to: 'TR9yD16TLMghaZxoTxN2TiiaZyUycoQqNg',
      timestamp: new Date(Date.now() - 900000).toISOString(),
      gasUsed: '65000',
      gasFee: '0.008',
      usdValue: '75.00'
    }
  ];

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      // Mock API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      setTransactions(mockTransactions);
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [ethAddress, tronAddress]);

  // Filter transactions based on current filters
  const filteredTransactions = transactions.filter(tx => {
    // Type filter
    if (filterType !== 'all' && tx.type !== filterType) return false;
    
    // Network filter
    if (networkFilter !== 'all' && tx.network !== networkFilter) return false;
    
    // Time filter
    if (timeFilter !== 'all') {
      const txTime = new Date(tx.timestamp).getTime();
      const now = Date.now();
      const timeRanges = {
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000
      };
      if (now - txTime > timeRanges[timeFilter]) return false;
    }
    
    // Search filter
    if (searchTerm && !(
      tx.hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.to?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.from?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.amount.includes(searchTerm)
    )) return false;
    
    return true;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-400 bg-yellow-400/10';
      case 'confirmed': return 'text-green-400 bg-green-400/10';
      case 'failed': return 'text-red-400 bg-red-400/10';
      default: return 'text-neutral-400 bg-neutral-400/10';
    }
  };

  const getTypeIcon = (type: string, txType: string) => {
    if (type === 'bridge') {
      return <ArrowUpRight size={16} className="text-blue-400" />;
    }
    return txType === 'receive' 
      ? <ArrowDownLeft size={16} className="text-green-400" />
      : <ArrowUpRight size={16} className="text-red-400" />;
  };

  const getNetworkColor = (network: string) => {
    return network === 'ethereum' ? 'text-blue-400' : 'text-purple-400';
  };

  const getExplorerUrl = (tx: Transaction) => {
    return tx.network === 'ethereum' 
      ? `https://sepolia.etherscan.io/tx/${tx.hash}`
      : `https://shasta.tronscan.org/#/transaction/${tx.hash}`;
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
          <span className="text-xs sm:text-sm md:text-base font-medium text-center truncate">Transaction History</span>
        </div>
        <button
          onClick={fetchTransactions}
          disabled={loading}
          className="p-1.5 sm:p-2 text-neutral-400 hover:text-white transition-colors disabled:opacity-50 flex-shrink-0"
        >
          <RefreshCw size={16} className={`sm:w-[18px] sm:h-[18px] ${loading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* Responsive Search and Filters */}
      <div className="border-b border-neutral-800 px-2 sm:px-3 md:px-4 py-3 sm:py-4 space-y-3 sm:space-y-4">
        {/* Search */}
        <div className="relative">
          <Search size={14} className="sm:w-4 sm:h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input w-full pl-9 sm:pl-10 text-sm sm:text-base"
          />
        </div>

        {/* Filter Toggle */}
        <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between gap-3 xs:gap-4">
          <div className="flex items-center gap-4">
            <span className="text-xs sm:text-sm text-white/70">
              {filteredTransactions.length} transactions
            </span>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-700 text-xs sm:text-sm hover:border-neutral-600 transition-colors w-fit"
          >
            <Filter size={12} className="sm:w-[14px] sm:h-[14px]" />
            Filters
          </button>
        </div>

        {/* Responsive Filter Options */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 p-3 sm:p-4 bg-background-light rounded-lg sm:rounded-xl border border-neutral-700"
            >
              {/* Type Filter */}
              <div className="space-y-2">
                <label className="text-xs sm:text-sm font-medium text-white/90">Type</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as FilterType)}
                  className="input w-full text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="send">Send</option>
                  <option value="receive">Receive</option>
                  <option value="bridge">Bridge</option>
                </select>
              </div>

              {/* Network Filter */}
              <div className="space-y-2">
                <label className="text-xs sm:text-sm font-medium text-white/90">Network</label>
                <select
                  value={networkFilter}
                  onChange={(e) => setNetworkFilter(e.target.value as NetworkFilter)}
                  className="input w-full text-sm"
                >
                  <option value="all">All Networks</option>
                  <option value="ethereum">Ethereum</option>
                  <option value="tron">TRON</option>
                </select>
              </div>

              {/* Time Filter */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                <label className="text-xs sm:text-sm font-medium text-white/90">Time</label>
                <select
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value as TimeFilter)}
                  className="input w-full text-sm"
                >
                  <option value="all">All Time</option>
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Responsive Transaction List */}
      <main className="flex-1 overflow-y-auto px-2 sm:px-3 md:px-4 py-3 sm:py-4">
        {loading ? (
          <div className="flex items-center justify-center py-8 sm:py-12">
            <div className="flex items-center gap-2 text-neutral-400">
              <div className="h-4 w-4 sm:h-5 sm:w-5 animate-spin rounded-full border-2 border-neutral-600 border-t-neutral-400"></div>
              <span className="text-sm sm:text-base">Loading transactions...</span>
            </div>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center px-4">
            <Clock size={40} className="sm:w-12 sm:h-12 mb-3 sm:mb-4 text-neutral-500" />
            <h3 className="text-base sm:text-lg font-medium text-white/90 mb-2">No transactions found</h3>
            <p className="text-neutral-400 text-sm sm:text-base max-w-md">
              {searchTerm || filterType !== 'all' || networkFilter !== 'all' || timeFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Your transactions will appear here'}
            </p>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {filteredTransactions.map((tx, index) => (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => navigate(`/dashboard/transaction/${tx.id}`)}
                className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4 hover:border-neutral-600 cursor-pointer transition-all duration-200 hover:bg-background-light/50"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    {/* Transaction Type Icon */}
                    <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full flex-shrink-0 ${
                      tx.type === 'bridge' ? 'bg-blue-400/10' : 
                      tx.type === 'receive' ? 'bg-green-400/10' : 'bg-red-400/10'
                    }`}>
                      {getTypeIcon(tx.type, tx.type)}
                    </div>

                    {/* Transaction Details */}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2">
                        <span className="font-medium text-white capitalize text-sm sm:text-base">
                          {tx.type === 'bridge' ? 'Bridge' : tx.type}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-1 rounded-full w-fit ${getNetworkColor(tx.network)}`}>
                            {tx.network.toUpperCase()}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full w-fit ${getStatusColor(tx.status)}`}>
                            {tx.status}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs sm:text-sm text-neutral-400">
                        {new Date(tx.timestamp).toLocaleDateString()} {new Date(tx.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                      <div className="text-xs text-neutral-500 font-mono truncate">
                        {tx.hash.slice(0, 8)}...{tx.hash.slice(-6)}
                      </div>
                    </div>
                  </div>

                  {/* Amount and Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
                    <div className="text-left sm:text-right">
                      <div className={`font-medium text-sm sm:text-base ${
                        tx.type === 'receive' ? 'text-green-400' : 'text-white'
                      }`}>
                        {tx.type === 'receive' ? '+' : '-'}{tx.amount} {tx.currency}
                      </div>
                      {tx.usdValue && (
                        <div className="text-xs sm:text-sm text-neutral-400">
                          ${tx.usdValue}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 sm:gap-2 flex-shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(getExplorerUrl(tx), '_blank');
                        }}
                        className="p-1.5 sm:p-2 text-neutral-400 hover:text-white transition-colors"
                        title="View in explorer"
                      >
                        <ExternalLink size={12} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/dashboard/transaction/${tx.id}`);
                        }}
                        className="p-1.5 sm:p-2 text-neutral-400 hover:text-white transition-colors"
                        title="View details"
                      >
                        <Eye size={12} className="sm:w-[14px] sm:h-[14px]" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

