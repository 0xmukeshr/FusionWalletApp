import { ethers } from 'ethers';
import { fileURLToPath } from 'url';
import path from 'path';
// USDC Contract Address on Sepolia Testnet
const USDC_CONTRACT_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238'; // USDC on Sepolia testnet

// Your target address
const TARGET_ADDRESS = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';

// USDC ABI (only the balanceOf function we need)
const USDC_ABI = [
  {
    "constant": true,
    "inputs": [
      {
        "name": "_owner",
        "type": "address"
      }
    ],
    "name": "balanceOf",
    "outputs": [
      {
        "name": "balance",
        "type": "uint256"
      }
    ],
    "payable": false,
    "stateMutability": "view",
    "type": "function"
  },
  {
    "constant": true,
    "inputs": [],
    "name": "decimals",
    "outputs": [
      {
        "name": "",
        "type": "uint8"
      }
    ],
    "payable": false,
    "stateMutability": "view",
    "type": "function"
  },
  {
    "constant": true,
    "inputs": [],
    "name": "symbol",
    "outputs": [
      {
        "name": "",
        "type": "string"
      }
    ],
    "payable": false,
    "stateMutability": "view",
    "type": "function"
  }
];

// Multiple Sepolia RPC endpoints for redundancy
const RPC_ENDPOINTS = [
  'https://ethereum-sepolia-rpc.publicnode.com',
  'https://rpc.ankr.com/eth_sepolia',
  'https://sepolia.gateway.fm',
  'https://ethereum-sepolia.blockpi.network/v1/rpc/public'
];

async function getUSDCBalance(targetAddress, rpcUrl) {
  try {
    console.log(`\n🔍 Fetching USDC balance for: ${targetAddress}`);
    console.log(`📡 Using RPC: ${rpcUrl}`);
    
    // Create provider
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    
    // Test connection
    const blockNumber = await provider.getBlockNumber();
    console.log(`✅ Connected! Latest block: ${blockNumber}`);
    
    // Create contract instance
    const usdcContract = new ethers.Contract(USDC_CONTRACT_ADDRESS, USDC_ABI, provider);
    
    // Get contract info
    const [balance, decimals, symbol] = await Promise.all([
      usdcContract.balanceOf(targetAddress),
      usdcContract.decimals(),
      usdcContract.symbol()
    ]);
    
    // Convert balance from wei to readable format
    const readableBalance = ethers.formatUnits(balance, decimals);
    
    console.log(`\n💰 Results:`);
    console.log(`   Token: ${symbol}`);
    console.log(`   Contract: ${USDC_CONTRACT_ADDRESS}`);
    console.log(`   Decimals: ${decimals}`);
    console.log(`   Raw Balance: ${balance.toString()}`);
    console.log(`   📊 USDC Balance: ${readableBalance} ${symbol}`);
    
    return {
      balance: readableBalance,
      rawBalance: balance.toString(),
      decimals: decimals,
      symbol: symbol,
      address: targetAddress,
      contract: USDC_CONTRACT_ADDRESS
    };
    
  } catch (error) {
    console.error(`❌ Error with RPC ${rpcUrl}:`, error.message);
    throw error;
  }
}

async function fetchUSDCBalanceWithRetry() {
  console.log('🚀 Starting Sepolia USDC Balance Fetch');
  console.log('=' .repeat(50));
  
  for (let i = 0; i < RPC_ENDPOINTS.length; i++) {
    try {
      const result = await getUSDCBalance(TARGET_ADDRESS, RPC_ENDPOINTS[i]);
      console.log(`\n🎉 Success! USDC Balance retrieved.`);
      return result;
    } catch (error) {
      console.log(`\n⚠️  Failed with RPC ${i + 1}/${RPC_ENDPOINTS.length}`);
      if (i === RPC_ENDPOINTS.length - 1) {
        console.error('❌ All RPC endpoints failed!');
        throw new Error('All RPC endpoints failed');
      } else {
        console.log('🔄 Trying next RPC endpoint...');
      }
    }
  }
}

// Additional utility function to check multiple addresses
async function checkMultipleAddresses(addresses) {
  console.log('\n🔍 Checking multiple addresses...');
  
  const provider = new ethers.JsonRpcProvider(RPC_ENDPOINTS[0]);
  const usdcContract = new ethers.Contract(USDC_CONTRACT_ADDRESS, USDC_ABI, provider);
  
  for (const address of addresses) {
    try {
      const balance = await usdcContract.balanceOf(address);
      const decimals = await usdcContract.decimals();
      const readableBalance = ethers.formatUnits(balance, decimals);
      
      console.log(`📊 ${address}: ${readableBalance} USDC`);
    } catch (error) {
      console.error(`❌ Error checking ${address}:`, error.message);
    }
  }
}

// Main execution
async function main() {
  try {
    await fetchUSDCBalanceWithRetry();
  } catch (error) {
    console.error('\n💥 Final error:', error.message);
    process.exit(1);
  }
}

// Run main function
main().catch(console.error);

// Export for use in other modules
export {
  getUSDCBalance,
  fetchUSDCBalanceWithRetry,
  checkMultipleAddresses,
  USDC_CONTRACT_ADDRESS,
  TARGET_ADDRESS
};

