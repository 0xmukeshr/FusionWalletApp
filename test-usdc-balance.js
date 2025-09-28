const { TronShastaFactory, SHASTA_TOKENS } = require('./src/utils/tronwallet.ts');

// Test script to check USDC balance
async function testUSDCBalance() {
  try {
    console.log('Testing USDC balance fetching...');
    console.log('USDC Contract Address:', SHASTA_TOKENS.USDC);
    
    // Get wallet data from localStorage (you'll need to provide your mnemonic)
    const wallet = TronShastaFactory.create();
    
    // Replace with your actual mnemonic and tron address
    const mnemonic = 'YOUR_MNEMONIC_HERE'; // You'll need to provide this
    const tronAddress = 'YOUR_TRON_ADDRESS_HERE'; // You'll need to provide this
    
    if (mnemonic === 'YOUR_MNEMONIC_HERE') {
      console.log('Please replace the mnemonic and tron address in the test script');
      return;
    }
    
    await wallet.importFromMnemonic(mnemonic, 0);
    
    console.log('Fetching USDC balance for address:', tronAddress);
    const balance = await wallet.getTokenBalance(SHASTA_TOKENS.USDC, tronAddress);
    
    console.log(`USDC Balance: ${balance} USDC`);
    
  } catch (error) {
    console.error('Error fetching USDC balance:', error.message);
  }
}

testUSDCBalance();

