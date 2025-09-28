import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  Copy,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Hash,
  Calendar,
  Fuel,
  Activity,
  Info,
  ArrowUpDown,
  Network,
  DollarSign,
  Wallet
} from "lucide-react";

interface TransactionDetail {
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
  gasPrice?: string;
  blockNumber?: string;
  blockHash?: string;
  confirmations?: number;
  usdValue?: string;
  nonce?: number;
  data?: string;
  logs?: Array<{
    address: string;
    topics: string[];
    data: string;
  }>;
  receipt?: {
    contractAddress?: string;
    cumulativeGasUsed?: string;
    gasUsed: string;
    status: string;
  };
}

export default function TransactionDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { ethAddress, tronAddress } = useWallet();
  
  const [transaction, setTransaction] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  // Mock transaction data - in real app, this would come from API
  const mockTransactions: { [key: string]: TransactionDetail } = {
    '1': {
      id: '1',
      hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      network: 'ethereum',
      type: 'send',
      status: 'confirmed',
      amount: '100.00',
      currency: 'USDC',
      to: '0x742d35Cc6769c3b4F89234F46F2c3A4Ef21df2f1',
      from: ethAddress || '',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      gasUsed: '21000',
      gasFee: '0.002',
      gasPrice: '20',
      blockNumber: '12345678',
      blockHash: '0xabcd1234567890abcdef1234567890abcdef1234567890abcdef1234567890ef',
      confirmations: 15,
      usdValue: '100.00',
      nonce: 42,
      data: '0x',
      receipt: {
        gasUsed: '21000',
        cumulativeGasUsed: '150000',
        status: '1'
      }
    },
    '2': {
      id: '2',
      hash: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
      network: 'tron',
      type: 'receive',
      status: 'confirmed',
      amount: '50.00',
      currency: 'USDC',
      from: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
      to: tronAddress || '',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      gasUsed: '0',
      gasFee: '0.001',
      blockNumber: '65432109',
      confirmations: 25,
      usdValue: '50.00'
    },
    '3': {
      id: '3',
      hash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
      network: 'ethereum',
      type: 'bridge',
      status: 'pending',
      amount: '75.00',
      currency: 'USDC',
      to: 'TR9yD16TLMghaZxoTxN2TiiaZyUycoQqNg',
      from: ethAddress || '',
      timestamp: new Date(Date.now() - 900000).toISOString(),
      gasUsed: '65000',
      gasFee: '0.008',
      gasPrice: '25',
      blockNumber: '12345679',
      confirmations: 0,
      usdValue: '75.00',
      nonce: 43
    }
  };

  const fetchTransactionDetail = async () => {
    setLoading(true);
    try {
      // Mock API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      if (id && mockTransactions[id]) {
        setTransaction(mockTransactions[id]);
      } else {
        // Transaction not found
        setTransaction(null);
      }
    } catch (error) {
      console.error('Failed to fetch transaction detail:', error);
      setTransaction(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchTransactionDetail();
    }
  }, [id]);

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="animate-spin text-yellow-400" size={20} />;
      case 'confirmed':
        return <CheckCircle className="text-green-400" size={20} />;
      case 'failed':
        return <XCircle className="text-red-400" size={20} />;
      default:
        return <AlertTriangle className="text-neutral-400" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30';
      case 'confirmed': return 'text-green-400 bg-green-400/10 border-green-400/30';
      case 'failed': return 'text-red-400 bg-red-400/10 border-red-400/30';
      default: return 'text-neutral-400 bg-neutral-400/10 border-neutral-400/30';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'receive':
        return <ArrowDownLeft size={24} className="text-green-400" />;
      case 'send':
        return <ArrowUpRight size={24} className="text-red-400" />;
      case 'bridge':
        return <ArrowUpDown size={24} className="text-blue-400" />;
      default:
        return <Activity size={24} className="text-neutral-400" />;
    }
  };

  const getExplorerUrl = (tx: TransactionDetail) => {
    return tx.network === 'ethereum' 
      ? `https://sepolia.etherscan.io/tx/${tx.hash}`
      : `https://shasta.tronscan.org/#/transaction/${tx.hash}`;
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-10)}`;
  };

  if (loading) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-neutral-800 p-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-primary" />
            <span className="text-sm font-medium">Transaction Details</span>
          </div>
          <div className="w-8" /> {/* Spacer */}
        </header>
        
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-neutral-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-600 border-t-neutral-400"></div>
            Loading transaction details...
          </div>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-neutral-800 p-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-primary" />
            <span className="text-sm font-medium">Transaction Details</span>
          </div>
          <div className="w-8" /> {/* Spacer */}
        </header>
        
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <XCircle size={48} className="mb-4 text-neutral-500" />
          <h3 className="text-lg font-medium text-white/90 mb-2">Transaction Not Found</h3>
          <p className="text-neutral-400 text-sm mb-4">
            The transaction you're looking for doesn't exist or has been removed.
          </p>
          <button
            onClick={() => navigate('/dashboard/history')}
            className="btn btn-primary"
          >
            View All Transactions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Responsive Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 px-2 sm:px-3 md:px-4 py-2 sm:py-3">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 sm:gap-1.5 text-neutral-400 hover:text-white transition-colors min-w-0 flex-shrink-0"
        >
          <ArrowLeft size={16} className="sm:w-4 sm:h-4 md:w-5 md:h-5" />
          <span className="text-xs sm:text-sm font-medium hidden xs:block">Back</span>
        </button>
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1 justify-center">
          <Activity size={14} className="sm:w-4 sm:h-4 md:w-5 md:h-5 text-primary flex-shrink-0" />
          <span className="text-xs sm:text-sm md:text-base font-medium text-center truncate">Transaction Details</span>
        </div>
        <button
          onClick={() => window.open(getExplorerUrl(transaction), '_blank')}
          className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1 text-xs sm:text-sm text-neutral-400 hover:text-white transition-colors min-w-0 flex-shrink-0"
        >
          <ExternalLink size={12} className="sm:w-3 sm:h-3 md:w-4 md:h-4" />
          <span className="hidden sm:block">Explorer</span>
        </button>
      </header>

      {/* Responsive Transaction Details */}
      <main className="flex-1 overflow-y-auto px-2 sm:px-3 md:px-4 lg:px-6 py-2 sm:py-3 md:py-4">
        <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4">
          {/* Responsive Transaction Overview Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4 md:p-5"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
              {/* Transaction Icon */}
              <div className={`flex h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 items-center justify-center rounded-full flex-shrink-0 ${
                transaction.type === 'bridge' ? 'bg-blue-400/10' : 
                transaction.type === 'receive' ? 'bg-green-400/10' : 'bg-red-400/10'
              }`}>
                <div className="scale-75 sm:scale-100">
                  {getTypeIcon(transaction.type)}
                </div>
              </div>
              
              {/* Transaction Info */}
              <div className="flex-1 min-w-0 w-full sm:w-auto">
                {/* Title and Status Row */}
                <div className="flex flex-col xs:flex-row xs:items-center gap-2 xs:gap-3 mb-2 sm:mb-3">
                  <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-semibold text-white capitalize truncate">
                    {transaction.type === 'bridge' ? 'Bridge Transfer' : transaction.type}
                  </h1>
                  <span className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium border w-fit ${getStatusColor(transaction.status)}`}>
                    {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                  </span>
                </div>
                
                {/* Network and Account Row */}
                <div className="flex flex-col xs:flex-row xs:items-center gap-2 xs:gap-3 mb-2 sm:mb-3">
                  <div className="flex items-center gap-2">
                    {transaction.network === 'ethereum' ? (
                      <svg viewBox="0 0 784.37 1277.39" className="h-3 w-3 sm:h-4 sm:w-4 text-blue-400 flex-shrink-0">
                        <path fill="currentColor" d="M392.07 0l-8.57 29.11v844.63l8.57 8.55 392.06-231.75z" />
                        <path fill="currentColor" d="M392.07 0L0 650.54l392.07 231.75V472.33z" />
                        <path fill="currentColor" d="M392.07 956.52l-4.83 5.89v300.87l4.83 14.1 392.3-552.49z" />
                        <path fill="currentColor" d="M392.07 1277.38V956.52L0 724.89z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 32 32" className="h-3 w-3 sm:h-4 sm:w-4 text-red-500 flex-shrink-0">
                        <path fill="currentColor" d="M24.5 5.5l-18 7.5 6 5.5 12-13zm-18 7.5l4.5 11.5 6-5.5-4.5-11.5-6 5.5zm10.5 6l-6 5.5 13.5-18.5-7.5 13z" />
                      </svg>
                    )}
                    <span className="text-xs sm:text-sm text-neutral-400 truncate">
                      {transaction.network.charAt(0).toUpperCase() + transaction.network.slice(1)} • Account 1
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(
                      transaction.type === 'receive' ? (transaction.to || '') : (transaction.from || ''), 
                      'overview-address'
                    )}
                    className="p-1 sm:p-1.5 text-neutral-400 hover:text-white transition-colors w-fit flex-shrink-0"
                    title="Copy address"
                  >
                    {copied === 'overview-address' ? <CheckCircle size={12} className="text-green-400" /> : <Copy size={12} />}
                  </button>
                </div>
                
                {/* Amount and USD Value Row */}
                <div className="flex flex-col xs:flex-row xs:items-center gap-2 xs:gap-4">
                  <div className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold text-white break-all">
                    {transaction.type === 'receive' ? '+' : '-'}{transaction.amount} {transaction.currency}
                  </div>
                  {transaction.usdValue && (
                    <div className="flex items-center gap-1 text-neutral-400">
                      <DollarSign size={14} className="sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="text-sm sm:text-base">${transaction.usdValue} USD</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Combined Information Grid */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-3 sm:gap-4"
          >
            {/* Transaction Hash & Basic Info */}
            <div className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Hash size={16} className="sm:w-5 sm:h-5 text-neutral-400" />
                  <h2 className="text-sm sm:text-base font-medium text-white">Transaction Hash</h2>
                </div>
                <div className="flex items-center justify-between bg-background rounded-lg p-2 sm:p-3">
                  <span className="font-mono text-xs sm:text-sm text-white/90 break-all pr-2">
                    {formatHash(transaction.hash)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(transaction.hash, 'hash')}
                    className="p-1 sm:p-1.5 text-neutral-400 hover:text-white transition-colors flex-shrink-0"
                    title="Copy hash"
                  >
                    {copied === 'hash' ? <CheckCircle size={12} className="sm:w-4 sm:h-4 text-green-400" /> : <Copy size={12} className="sm:w-4 sm:h-4" />}
                  </button>
                </div>

                {/* Timestamp and Block */}
                <div className="space-y-2 pt-2 border-t border-neutral-800/50">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-neutral-400">Timestamp:</span>
                    <div className="flex items-center gap-1">
                      <Calendar size={12} className="text-neutral-400" />
                      <span className="text-xs text-white">
                        {new Date(transaction.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  {transaction.blockNumber && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-neutral-400">Block:</span>
                      <span className="text-xs text-white font-mono">
                        #{transaction.blockNumber}
                      </span>
                    </div>
                  )}
                  
                  {transaction.confirmations !== undefined && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-neutral-400">Confirmations:</span>
                      <span className="text-xs text-white">
                        {transaction.confirmations}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Addresses & Technical Info */}
            <div className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Info size={16} className="sm:w-5 sm:h-5 text-neutral-400" />
                  <h2 className="text-sm sm:text-base font-medium text-white">Address & Technical</h2>
                </div>
                
                <div className="space-y-2">
                  {/* From */}
                  {transaction.from && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-neutral-400">From:</span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs text-white">
                          {formatAddress(transaction.from)}
                        </span>
                        <button
                          onClick={() => copyToClipboard(transaction.from!, 'from')}
                          className="p-0.5 text-neutral-400 hover:text-white transition-colors"
                          title="Copy address"
                        >
                          {copied === 'from' ? <CheckCircle size={10} className="text-green-400" /> : <Copy size={10} />}
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* To */}
                  {transaction.to && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-neutral-400">To:</span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs text-white">
                          {formatAddress(transaction.to)}
                        </span>
                        <button
                          onClick={() => copyToClipboard(transaction.to!, 'to')}
                          className="p-0.5 text-neutral-400 hover:text-white transition-colors"
                          title="Copy address"
                        >
                          {copied === 'to' ? <CheckCircle size={10} className="text-green-400" /> : <Copy size={10} />}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Nonce (Ethereum only) */}
                  {transaction.nonce !== undefined && transaction.network === 'ethereum' && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-neutral-400">Nonce:</span>
                      <span className="text-xs text-white">
                        {transaction.nonce}
                      </span>
                    </div>
                  )}

                  {/* Block Hash */}
                  {transaction.blockHash && (
                    <div className="pt-2 border-t border-neutral-800/50">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-neutral-400">Block Hash:</span>
                      </div>
                      <div className="flex items-center justify-between bg-background rounded-lg p-2 sm:p-3">
                        <span className="font-mono text-xs sm:text-sm text-white/90 break-all pr-2">
                          {formatHash(transaction.blockHash)}
                        </span>
                        <button
                          onClick={() => copyToClipboard(transaction.blockHash!, 'blockHash')}
                          className="p-1 sm:p-1.5 text-neutral-400 hover:text-white transition-colors flex-shrink-0"
                          title="Copy block hash"
                        >
                          {copied === 'blockHash' ? <CheckCircle size={12} className="sm:w-4 sm:h-4 text-green-400" /> : <Copy size={12} className="sm:w-4 sm:h-4" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Gas Information (if available) */}
          {(transaction.gasFee || transaction.gasUsed) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-background-light rounded-lg sm:rounded-xl border border-neutral-800 p-3 sm:p-4"
            >
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2">
                  <Fuel size={16} className="sm:w-5 sm:h-5 text-orange-400" />
                  <h2 className="text-sm sm:text-base font-medium text-white">Gas Information</h2>
                </div>
                
                <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {transaction.gasUsed && (
                    <div className="text-center p-3 sm:p-4 bg-background rounded-lg sm:rounded-xl">
                      <div className="text-xs sm:text-sm text-neutral-400 mb-1 sm:mb-2">Gas Used</div>
                      <div className="text-sm sm:text-base md:text-lg text-white font-mono font-semibold">
                        {parseInt(transaction.gasUsed).toLocaleString()}
                      </div>
                    </div>
                  )}
                  
                  {transaction.gasPrice && transaction.network === 'ethereum' && (
                    <div className="text-center p-3 sm:p-4 bg-background rounded-lg sm:rounded-xl">
                      <div className="text-xs sm:text-sm text-neutral-400 mb-1 sm:mb-2">Gas Price</div>
                      <div className="text-sm sm:text-base md:text-lg text-white font-semibold">
                        {transaction.gasPrice} <span className="text-xs sm:text-sm text-neutral-400">Gwei</span>
                      </div>
                    </div>
                  )}
                  
                  {transaction.gasFee && (
                    <div className="text-center p-3 sm:p-4 bg-background rounded-lg sm:rounded-xl xs:col-span-2 lg:col-span-1">
                      <div className="text-xs sm:text-sm text-neutral-400 mb-1 sm:mb-2">Transaction Fee</div>
                      <div className="text-sm sm:text-base md:text-lg text-white font-semibold">
                        {transaction.gasFee} <span className="text-xs sm:text-sm text-neutral-400">{transaction.network === 'ethereum' ? 'ETH' : 'TRX'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

