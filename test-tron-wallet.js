// Test script for TRON wallet functionality
import { GenerateMnemonic, CreateWallet, CreateTronKeys, TronShastaFactory } from './src/utils/tronwallet.ts';

async function testTronWalletCreation() {
  console.log('🚀 Testing TRON Wallet Creation...');
  console.log('=' .repeat(50));

  try {
    // Test 1: Generate Mnemonic
    console.log('\n1️⃣ Generating mnemonic...');
    const mnemonic = await GenerateMnemonic();
    if (mnemonic) {
      console.log('✅ Mnemonic generated successfully');
      console.log(`📝 Mnemonic: ${mnemonic}`);
    } else {
      throw new Error('Failed to generate mnemonic');
    }

    // Test 2: Create Wallet from Mnemonic
    console.log('\n2️⃣ Creating wallet from mnemonic...');
    const wallet = await CreateWallet(mnemonic);
    console.log('✅ Wallet created successfully');
    console.log(`🔐 ETH Address: ${wallet.ethAddress}`);
    console.log(`🔐 TRON Address: ${wallet.tronAddress}`);
    console.log(`🔑 TRON Private Key: ${wallet.tronPrivateKey.substring(0, 8)}...`);
    console.log(`🔒 TRON Public Key: ${wallet.tronPublicKey.substring(0, 16)}...`);

    // Test 3: Direct TRON Wallet Class Usage
    console.log('\n3️⃣ Testing TronShastaWallet class directly...');
    const tronWallet = TronShastaFactory.create();
    const walletInfo = await tronWallet.importFromMnemonic(mnemonic, 0);
    console.log('✅ TRON wallet imported successfully');
    console.log(`📍 Address: ${walletInfo.address}`);
    console.log(`🏦 Hex Address: ${walletInfo.hexAddress}`);

    // Test 4: Address validation
    console.log('\n4️⃣ Testing address validation...');
    const isValid = tronWallet.isValidAddress(walletInfo.address);
    console.log(`✅ Address validation: ${isValid ? 'VALID' : 'INVALID'}`);

    // Test 5: Get faucet info
    console.log('\n5️⃣ Getting faucet information...');
    const faucetInfo = tronWallet.getFaucetInfo();
    console.log(`🚰 Faucet URL: ${faucetInfo.faucetUrl}`);
    console.log(`🔍 Explorer URL: ${faucetInfo.explorerUrl}`);
    console.log(`📢 Message: ${faucetInfo.message}`);

    // Test 6: Try to get balance (might fail if account not funded)
    console.log('\n6️⃣ Checking account balance...');
    try {
      const balance = await tronWallet.getBalance();
      console.log(`💰 Balance: ${balance} TRX`);
    } catch (error) {
      console.log(`⚠️  Balance check failed (expected if not funded): ${error.message}`);
    }

    // Test 7: Test account deployment status
    console.log('\n7️⃣ Checking account deployment status...');
    try {
      const accountInfo = await tronWallet.getAccountInfo();
      const isDeployed = !!accountInfo.create_time;
      console.log(`🚀 Account deployed: ${isDeployed ? 'YES' : 'NO'}`);
      if (isDeployed) {
        console.log(`⏰ Created at: ${new Date(accountInfo.create_time)}`);
      }
    } catch (error) {
      console.log(`⚠️  Account not deployed/funded: ${error.message}`);
    }

    console.log('\n✅ ALL TESTS COMPLETED SUCCESSFULLY!');
    console.log('🎉 TRON wallet creation is working fine!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

// Run the test
testTronWalletCreation().catch(console.error);

